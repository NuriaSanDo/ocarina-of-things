#include <Arduino.h>
#include <atomic>
#include <cstring>
#include <BLEDevice.h>
#include <BLEServer.h>
#include <BLE2902.h>
#include "freertos/FreeRTOS.h"
#include "freertos/queue.h"
#include "partituras.h"

// L, R, X, Y, A. Pulsadores entre cada GPIO y GND.
constexpr uint8_t pines[] = {27, 26, 25, 33, 32};
constexpr uint8_t cantidadNotasOcarina = sizeof pines / sizeof pines[0];
const uint8_t pinesLED[cantidadNotasOcarina] = {14, 12, 15, 2, 0};
constexpr uint16_t frecuencias[cantidadNotasOcarina] = {294, 349, 440, 494, 587};
constexpr uint8_t buzzer = 13;
constexpr uint8_t canalBuzzer = 0;
// RGB de ánodo común: rojo, verde y azul. Común a 3,3 V.
constexpr uint8_t pinesRGB[] = {18, 19, 23};
// El buzzer cambia de frecuencia; el RGB usa canales de otros temporizadores.
constexpr uint8_t canalesRGB[] = {2, 3, 4};
// La paleta sigue el mismo orden que canciones[] en partituras.h.
struct ColorCancion {
  const char* id;
  uint8_t rgb[3];
};
constexpr ColorCancion coloresCancion[] = {
  {"zelda-lullaby", {255, 65, 158}},  // Nana de Zelda: rosa
  {"epona-song", {255, 84, 30}},  // Canción de Epona: coral
  {"sarias-song", {128, 255, 0}},  // Canción de Saria: verde lima
  {"sun-song", {255, 225, 0}},  // Canción del Sol: amarillo
  {"storms-song", {0, 255, 205}},  // Canción de las Tormentas: turquesa
  {"time-song", {62, 0, 255}},  // Canción del Tiempo: índigo
  {"minuet-forest", {0, 220, 25}},  // Minueto del Bosque: verde bosque
  {"bolero-fire", {255, 0, 0}},  // Bolero del Fuego: rojo
  {"serenade-water", {0, 0, 255}},  // Serenata del Agua: azul
  {"nocturne-shadow", {160, 0, 240}},  // Nocturno de las Sombras: violeta
  {"requiem-spirit", {255, 145, 0}},  // Réquiem del Espíritu: ámbar
  {"prelude-light", {255, 196, 65}},  // Preludio de la Luz: dorado
  {"healing-song", {185, 220, 255}},  // Canción de la Curación: blanco frío
};
constexpr uint8_t cantidadCanciones = sizeof canciones / sizeof canciones[0];
static_assert(sizeof coloresCancion / sizeof coloresCancion[0] == cantidadCanciones,
              "Cada cancion debe tener un color RGB.");
bool rgbDisponible = false;
constexpr char servicio[] = "faa21000-e189-4b88-a1b7-23a522dfe811";
constexpr char comando[]  = "faa21001-e189-4b88-a1b7-23a522dfe811";
constexpr char pulsador[] = "faa21002-e189-4b88-a1b7-23a522dfe811";

struct Paquete { uint8_t largo, datos[20]; };
QueueHandle_t cola;
BLECharacteristic* estadoBotones;
std::atomic<bool> conectado{false};
std::atomic<bool> reiniciar{false};
std::atomic<bool> anunciar{false};
bool usbActivo = false;
constexpr uint32_t esperaUSB = 5000;
uint32_t ultimaOrdenUSB = 0;
bool lecturas[cantidadNotasOcarina] = {}, estables[cantidadNotasOcarina] = {};
uint32_t cambio[cantidadNotasOcarina] = {};
uint8_t mascara = 0;
uint8_t historial[8] = {}, totalHistorial = 0;
uint32_t ultimaPulsacion = 0;

constexpr uint8_t MAX_NOTAS = 64;
constexpr uint16_t DURACION_NOTA_MANUAL = 205;
constexpr Nota descubrimiento[] = {
  {0, 240}, {587, 200}, {698, 200}, {880, 200}, {1047, 250}, {1175, 500}, {0, 440}
};
Nota preparada[MAX_NOTAS], partituraWeb[MAX_NOTAS];
constexpr uint8_t SIN_CANCION = cantidadCanciones;
uint8_t preparadas = 0;
uint8_t cancionPreparada = SIN_CANCION;
constexpr uint8_t PERMITIR_NOTAS = 1;
constexpr uint8_t PERMITIR_PARTITURAS = 2;
uint8_t permisosWeb = 0;
const Nota* reproduccion = nullptr;
uint8_t totalNotas = 0, indice = 0;
uint32_t siguienteNota = 0, apagarNota = 0;
bool apagarPendiente = false;
uint8_t ledNotaActiva = 0;
uint8_t ledsEncendidos = 0;

class Conexion : public BLEServerCallbacks {
  void onConnect(BLEServer*) override {
    reiniciar = true;
    conectado = true;
  }
  void onDisconnect(BLEServer*) override {
    conectado = false;
    reiniciar = true;
    anunciar = true;
  }
};

class Comandos : public BLECharacteristicCallbacks {
  void onWrite(BLECharacteristic* caracteristica) override {
    const auto valor = caracteristica->getValue();
    if (!conectado || !valor.length() || valor.length() > 20) return;
    Paquete paquete{};
    paquete.largo = valor.length();
    for (uint8_t i = 0; i < paquete.largo; ++i) paquete.datos[i] = valor[i];
    xQueueSend(cola, &paquete, 0);
  }
};

// LED activo en HIGH. Los pulsadores BLE también iluminan su nota
// cuando la web reproduce el audio en el navegador.
void actualizarLEDs() {
  uint8_t deseados = ledNotaActiva;
  if ((conectado || usbActivo) && (permisosWeb & PERMITIR_NOTAS) && !reproduccion) {
    deseados |= mascara;
  }
  const uint8_t cambios = ledsEncendidos ^ deseados;
  for (uint8_t i = 0; i < cantidadNotasOcarina; ++i) {
    const uint8_t bit = 1 << i;
    if (cambios & bit) digitalWrite(pinesLED[i], (deseados & bit) ? HIGH : LOW);
  }
  ledsEncendidos = deseados;
}

// En caso de coincidir dos octavas, se usa la nota base más aguda.
uint8_t ledDeFrecuencia(uint16_t hz) {
  if (!hz) return 0;
  for (uint8_t i = cantidadNotasOcarina; i > 0; --i) {
    const uint8_t nota = i - 1;
    for (uint32_t octava = frecuencias[nota]; octava <= hz + 2u; octava *= 2u) {
      if (octava + 2u >= hz) return 1 << nota;
    }
  }
  return 0;
}

void escribirRGB(uint8_t rojo, uint8_t verde, uint8_t azul) {
  if (!rgbDisponible) return;
  ledcWrite(pinesRGB[0], 255u - rojo);
  ledcWrite(pinesRGB[1], 255u - verde);
  ledcWrite(pinesRGB[2], 255u - azul);
}

bool coincidenNotas(const Nota* izquierda, const Nota* derecha, uint8_t cantidad) {
  for (uint8_t i = 0; i < cantidad; ++i) {
    if (izquierda[i].hz != derecha[i].hz || izquierda[i].ms != derecha[i].ms) return false;
  }
  return true;
}

void iluminarPartitura(const Nota* notas, uint8_t cantidad, uint8_t indiceCancion) {
  if (!rgbDisponible) return;
  if (indiceCancion < cantidadCanciones) {
    const auto& color = coloresCancion[indiceCancion].rgb;
    escribirRGB(color[0], color[1], color[2]);
    return;
  }
  constexpr uint8_t largoFanfarria = sizeof descubrimiento / sizeof descubrimiento[0];
  if (cantidad > largoFanfarria && coincidenNotas(notas, descubrimiento, largoFanfarria)) {
    notas += largoFanfarria;
    cantidad -= largoFanfarria;
  }
  // Compatibilidad con la web anterior y con la reproducción autónoma.
  for (uint8_t i = 0; i < cantidadCanciones; ++i) {
    const Cancion& cancion = canciones[i];
    if (cantidad != cancion.total || !coincidenNotas(notas, cancion.notas, cantidad)) continue;
    const auto& color = coloresCancion[i].rgb;
    escribirRGB(color[0], color[1], color[2]);
    return;
  }
}

void detener() {
  reproduccion = nullptr;
  apagarPendiente = false;
  ledcWriteTone(buzzer, 0);
  ledNotaActiva = 0;
  escribirRGB(0, 0, 0);
}

void iniciar(const Nota* notas, uint8_t cantidad, uint32_t ahora, uint8_t cancion) {
  detener();
  reproduccion = notas;
  totalNotas = cantidad;
  indice = 0;
  siguienteNota = ahora;
  iluminarPartitura(notas, cantidad, cancion);
}

void emitir(uint16_t hz, uint16_t duracion, uint32_t ahora) {
  ledcWriteTone(buzzer, hz);
  ledNotaActiva = ledDeFrecuencia(hz);
  apagarNota = ahora + duracion;
  apagarPendiente = hz != 0;
}

void avanzar(uint32_t ahora) {
  if (apagarPendiente && int32_t(ahora - apagarNota) >= 0) {
    ledcWriteTone(buzzer, 0);
    ledNotaActiva = 0;
    apagarPendiente = false;
  }
  if (!reproduccion || int32_t(ahora - siguienteNota) < 0) return;
  if (indice == totalNotas) {
    detener();
    return;
  }
  const Nota nota = reproduccion[indice++];
  const uint16_t duracion = nota.ms > 50 ? nota.ms - 25 : nota.ms;
  emitir(nota.hz, duracion, ahora);
  siguienteNota += nota.ms;
}

uint16_t numero(const uint8_t* valor) {
  return uint16_t(valor[0]) | (uint16_t(valor[1]) << 8);
}

void limpiarPartituraPreparada() {
  preparadas = 0;
  cancionPreparada = SIN_CANCION;
}

uint8_t buscarCancion(const uint8_t* id, size_t largo) {
  for (uint8_t i = 0; i < cantidadCanciones; ++i) {
    const char* conocido = coloresCancion[i].id;
    if (std::strlen(conocido) == largo && std::memcmp(conocido, id, largo) == 0) return i;
  }
  return SIN_CANCION;
}

void ejecutar(const Paquete& paquete, uint32_t ahora) {
  const uint8_t* d = paquete.datos;
  switch (d[0]) {
    case 0:
      detener();
      limpiarPartituraPreparada();
      break;
    case 1:
      if ((permisosWeb & PERMITIR_NOTAS) && paquete.largo == 2 && d[1] < cantidadNotasOcarina && !reproduccion) {
        emitir(frecuencias[d[1]], DURACION_NOTA_MANUAL, ahora);
      }
      break;
    case 2:
      limpiarPartituraPreparada();
      // La identificación pertenece a esta transferencia y se consume en el comando 4.
      if ((permisosWeb & PERMITIR_PARTITURAS) && paquete.largo > 1) {
        cancionPreparada = buscarCancion(d + 1, paquete.largo - 1);
      }
      break;
    case 3:
      if (!(permisosWeb & PERMITIR_PARTITURAS)) return;
      if ((paquete.largo - 1) % 4 != 0 || preparadas + (paquete.largo - 1) / 4 > MAX_NOTAS) {
        limpiarPartituraPreparada();
        return;
      }
      for (uint8_t i = 1; i < paquete.largo; i += 4) {
        const Nota nota{numero(d + i), numero(d + i + 2)};
        if (nota.hz > 4000 || nota.ms < 20 || nota.ms > 5000) {
          limpiarPartituraPreparada();
          return;
        }
        preparada[preparadas++] = nota;
      }
      break;
    case 4:
      if ((permisosWeb & PERMITIR_PARTITURAS) && paquete.largo == 2 && preparadas && preparadas == d[1]) {
        for (uint8_t i = 0; i < preparadas; ++i) partituraWeb[i] = preparada[i];
        iniciar(partituraWeb, preparadas, ahora, cancionPreparada);
      }
      limpiarPartituraPreparada();
      break;
    case 5:
      if (paquete.largo != 2 || d[1] > (PERMITIR_NOTAS | PERMITIR_PARTITURAS)) return;
      detener();
      limpiarPartituraPreparada();
      permisosWeb = d[1];
      break;
  }
}

void cerrarUSB() {
  if (!usbActivo) return;
  usbActivo = false;
  detener();
  limpiarPartituraPreparada();
  totalHistorial = permisosWeb = 0;
  Serial.println("OCA CLOSED");
}

int digitoHex(char c) {
  if (c >= '0' && c <= '9') return c - '0';
  if (c >= 'a' && c <= 'f') return c - 'a' + 10;
  if (c >= 'A' && c <= 'F') return c - 'A' + 10;
  return -1;
}

void recibirUSB(const char* linea, uint32_t ahora) {
  if (std::strcmp(linea, "OCA HELLO") == 0) {
    if (conectado) {
      Serial.println("OCA BUSY");
      return;
    }
    if (!usbActivo) {
      detener();
      limpiarPartituraPreparada();
      totalHistorial = permisosWeb = 0;
      usbActivo = true;
    }
    ultimaOrdenUSB = ahora;
    Serial.printf("OCA READY %u\n", unsigned(mascara));
    return;
  }

  if (!usbActivo || conectado) return;
  if (std::strcmp(linea, "OCA BYE") == 0) {
    cerrarUSB();
    return;
  }
  if (std::strcmp(linea, "OCA PING") == 0) {
    ultimaOrdenUSB = ahora;
    Serial.println("OCA PONG");
    return;
  }
  if (std::strncmp(linea, "OCA CMD ", 8) != 0) return;

  const char* hex = linea + 8;
  const size_t largo = std::strlen(hex);
  Paquete paquete{};
  if (!largo || largo % 2 || largo > 2 * sizeof paquete.datos) return;
  paquete.largo = uint8_t(largo / 2);
  for (uint8_t i = 0; i < paquete.largo; ++i) {
    const int alto = digitoHex(hex[2 * i]);
    const int bajo = digitoHex(hex[2 * i + 1]);
    if (alto < 0 || bajo < 0) return;
    paquete.datos[i] = uint8_t((alto << 4) | bajo);
  }
  ultimaOrdenUSB = ahora;
  ejecutar(paquete, ahora);
}

void leerUSB(uint32_t ahora) {
  static char linea[49];
  static size_t largo = 0;
  static bool descartar = false;

  if (usbActivo && (conectado || ahora - ultimaOrdenUSB >= esperaUSB)) cerrarUSB();

  // Acota el trabajo de una vuelta para seguir leyendo los pulsadores a tiempo.
  for (unsigned i = 0; i < 128 && Serial.available(); ++i) {
    const int byte = Serial.read();
    if (byte < 0) break;
    const char c = char(byte);
    if (c == '\r') continue;
    if (c == '\n') {
      if (!descartar && largo) {
        linea[largo] = '\0';
        recibirUSB(linea, ahora);
      }
      largo = 0;
      descartar = false;
    } else if (!descartar) {
      if (c >= 32 && c <= 126 && largo < sizeof linea - 1) linea[largo++] = c;
      else descartar = true;
    }
  }
}

void tocarAutonomo(uint8_t nota, uint32_t ahora) {
  if (reproduccion) return;
  if (ahora - ultimaPulsacion > 2200) totalHistorial = 0;
  ultimaPulsacion = ahora;
  if (totalHistorial == sizeof historial) {
    for (uint8_t i = 1; i < totalHistorial; ++i) historial[i - 1] = historial[i];
    --totalHistorial;
  }
  historial[totalHistorial++] = nota;
  for (const Cancion& cancion : canciones) {
    if (totalHistorial >= cancion.largo &&
        std::memcmp(historial + totalHistorial - cancion.largo, cancion.clave, cancion.largo) == 0) {
      totalHistorial = 0;
      uint8_t cantidad = 0;
      for (const Nota& nota : descubrimiento) partituraWeb[cantidad++] = nota;
      for (uint8_t i = 0; i < cancion.total; ++i) partituraWeb[cantidad++] = cancion.notas[i];
      iniciar(partituraWeb, cantidad, ahora + DURACION_NOTA_MANUAL, SIN_CANCION);
      emitir(frecuencias[nota], DURACION_NOTA_MANUAL, ahora);
      return;
    }
  }
  emitir(frecuencias[nota], DURACION_NOTA_MANUAL, ahora);
}

void publicarBotones(uint8_t pulsados) {
  uint8_t evento[] = {mascara, pulsados};
  estadoBotones->setValue(evento, sizeof evento);
  if (conectado) estadoBotones->notify();
  if (usbActivo) Serial.printf("OCA MASK %u\n", unsigned(mascara));
}

void leerBotones(uint32_t ahora) {
  const uint8_t anterior = mascara;
  for (uint8_t i = 0; i < cantidadNotasOcarina; ++i) {
    const bool entrada = digitalRead(pines[i]) == LOW;
    if (entrada != lecturas[i]) {
      lecturas[i] = entrada;
      cambio[i] = ahora;
    }
    if (entrada == estables[i] || ahora - cambio[i] < 25) continue;
    estables[i] = entrada;
    if (entrada) {
      mascara |= 1 << i;
      if (!conectado && !usbActivo) tocarAutonomo(i, ahora);
    } else {
      mascara &= ~(1 << i);
    }
  }
  if (mascara != anterior) publicarBotones(mascara & ~anterior);
}

void setup() {
  Serial.begin(115200);
  for (uint8_t i = 0; i < cantidadNotasOcarina; ++i) {
    pinMode(pinesLED[i], OUTPUT);
    digitalWrite(pinesLED[i], LOW);
    pinMode(pines[i], INPUT_PULLUP);
    estables[i] = lecturas[i] = digitalRead(pines[i]) == LOW;
    if (estables[i]) mascara |= 1 << i;
  }
  cola = xQueueCreate(32, sizeof(Paquete));
  if (!cola || !ledcAttachChannel(buzzer, 1000, 10, canalBuzzer)) {
    Serial.println("Error al iniciar el buzzer o la cola BLE.");
    while (true) delay(1000);
  }

  uint8_t canalesActivos = 0;
  for (uint8_t i = 0; i < sizeof pinesRGB; ++i) {
    const uint8_t pin = pinesRGB[i];
    pinMode(pin, OUTPUT);
    digitalWrite(pin, HIGH);
    if (ledcAttachChannel(pin, 2000, 8, canalesRGB[i])) {
      ledcWrite(pin, 255);
      ++canalesActivos;
    }
  }
  rgbDisponible = canalesActivos == sizeof pinesRGB;
  if (!rgbDisponible) Serial.println("Error al iniciar el LED RGB.");

  BLEDevice::init("Ocarina Web BLE");
  auto* servidor = BLEDevice::createServer();
  servidor->setCallbacks(new Conexion());
  auto* gatt = servidor->createService(servicio);
  gatt->createCharacteristic(comando, BLECharacteristic::PROPERTY_WRITE)
      ->setCallbacks(new Comandos());
  estadoBotones = gatt->createCharacteristic(
      pulsador, BLECharacteristic::PROPERTY_READ | BLECharacteristic::PROPERTY_NOTIFY);
  estadoBotones->addDescriptor(new BLE2902());
  publicarBotones(0);
  gatt->start();
  BLEDevice::getAdvertising()->addServiceUUID(servicio);
  BLEDevice::getAdvertising()->setScanResponse(true);
  BLEDevice::startAdvertising();
  Serial.println("Ocarina Web BLE lista.");
}

void loop() {
  const uint32_t ahora = millis();
  if (reiniciar.exchange(false)) {
    cerrarUSB();
    detener();
    limpiarPartituraPreparada();
    totalHistorial = 0;
    permisosWeb = 0;
  }
  if (anunciar.exchange(false)) {
    xQueueReset(cola);
    BLEDevice::startAdvertising();
  }
  Paquete paquete;
  while (conectado && xQueueReceive(cola, &paquete, 0) == pdTRUE) ejecutar(paquete, ahora);
  leerUSB(ahora);
  leerBotones(ahora);
  avanzar(ahora);
  actualizarLEDs();
  delay(2);
}
