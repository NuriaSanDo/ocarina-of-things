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
constexpr uint16_t frecuencias[] = {294, 349, 440, 494, 587};
constexpr uint8_t buzzer = 13;
constexpr char servicio[] = "faa21000-e189-4b88-a1b7-23a522dfe811";
constexpr char comando[]  = "faa21001-e189-4b88-a1b7-23a522dfe811";
constexpr char pulsador[] = "faa21002-e189-4b88-a1b7-23a522dfe811";

struct Paquete { uint8_t largo, datos[20]; };
QueueHandle_t cola;
BLECharacteristic* estadoBotones;
std::atomic<bool> conectado{false};
std::atomic<bool> reiniciar{false};
std::atomic<bool> anunciar{false};
bool lecturas[5] = {}, estables[5] = {};
uint32_t cambio[5] = {};
uint8_t mascara = 0;
uint8_t historial[8] = {}, totalHistorial = 0;
uint32_t ultimaPulsacion = 0;

constexpr uint8_t MAX_NOTAS = 64;
constexpr uint16_t DURACION_NOTA_MANUAL = 205;
constexpr Nota descubrimiento[] = {
  {0, 240}, {587, 200}, {698, 200}, {880, 200}, {1047, 250}, {1175, 500}, {0, 440}
};
Nota preparada[MAX_NOTAS], partituraWeb[MAX_NOTAS];
uint8_t preparadas = 0;
constexpr uint8_t PERMITIR_NOTAS = 1;
constexpr uint8_t PERMITIR_PARTITURAS = 2;
uint8_t permisosWeb = 0;
const Nota* reproduccion = nullptr;
uint8_t totalNotas = 0, indice = 0;
uint32_t siguienteNota = 0, apagarNota = 0;
bool apagarPendiente = false;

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

void detener() {
  reproduccion = nullptr;
  apagarPendiente = false;
  ledcWriteTone(buzzer, 0);
}

void iniciar(const Nota* notas, uint8_t cantidad, uint32_t ahora) {
  detener();
  reproduccion = notas;
  totalNotas = cantidad;
  indice = 0;
  siguienteNota = ahora;
}

void emitir(uint16_t hz, uint16_t duracion, uint32_t ahora) {
  ledcWriteTone(buzzer, hz);
  apagarNota = ahora + duracion;
  apagarPendiente = hz != 0;
}

void avanzar(uint32_t ahora) {
  if (apagarPendiente && int32_t(ahora - apagarNota) >= 0) {
    ledcWriteTone(buzzer, 0);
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

void ejecutar(const Paquete& paquete, uint32_t ahora) {
  const uint8_t* d = paquete.datos;
  switch (d[0]) {
    case 0:
      detener();
      preparadas = 0;
      break;
    case 1:
      if ((permisosWeb & PERMITIR_NOTAS) && paquete.largo == 2 && d[1] < 5 && !reproduccion) {
        emitir(frecuencias[d[1]], DURACION_NOTA_MANUAL, ahora);
      }
      break;
    case 2:
      preparadas = 0;
      break;
    case 3:
      if (!(permisosWeb & PERMITIR_PARTITURAS)) return;
      if ((paquete.largo - 1) % 4 != 0 || preparadas + (paquete.largo - 1) / 4 > MAX_NOTAS) {
        preparadas = 0;
        return;
      }
      for (uint8_t i = 1; i < paquete.largo; i += 4) {
        const Nota nota{numero(d + i), numero(d + i + 2)};
        if (nota.hz > 4000 || nota.ms < 20 || nota.ms > 5000) {
          preparadas = 0;
          return;
        }
        preparada[preparadas++] = nota;
      }
      break;
    case 4:
      if ((permisosWeb & PERMITIR_PARTITURAS) && paquete.largo == 2 && preparadas && preparadas == d[1]) {
        for (uint8_t i = 0; i < preparadas; ++i) partituraWeb[i] = preparada[i];
        iniciar(partituraWeb, preparadas, ahora);
      }
      preparadas = 0;
      break;
    case 5:
      if (paquete.largo != 2 || d[1] > (PERMITIR_NOTAS | PERMITIR_PARTITURAS)) return;
      detener();
      preparadas = 0;
      permisosWeb = d[1];
      break;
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
      iniciar(partituraWeb, cantidad, ahora + DURACION_NOTA_MANUAL);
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
}

void leerBotones(uint32_t ahora) {
  const uint8_t anterior = mascara;
  for (uint8_t i = 0; i < 5; ++i) {
    const bool entrada = digitalRead(pines[i]) == LOW;
    if (entrada != lecturas[i]) {
      lecturas[i] = entrada;
      cambio[i] = ahora;
    }
    if (entrada == estables[i] || ahora - cambio[i] < 25) continue;
    estables[i] = entrada;
    if (entrada) {
      mascara |= 1 << i;
      if (!conectado) tocarAutonomo(i, ahora);
    } else {
      mascara &= ~(1 << i);
    }
  }
  if (mascara != anterior) publicarBotones(mascara & ~anterior);
}

void setup() {
  Serial.begin(115200);
  for (uint8_t i = 0; i < 5; ++i) {
    pinMode(pines[i], INPUT_PULLUP);
    estables[i] = lecturas[i] = digitalRead(pines[i]) == LOW;
    if (estables[i]) mascara |= 1 << i;
  }
  cola = xQueueCreate(32, sizeof(Paquete));
  if (!cola || !ledcAttach(buzzer, 1000, 10)) {
    Serial.println("Error al iniciar el buzzer o la cola BLE.");
    while (true) delay(1000);
  }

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
    detener();
    preparadas = totalHistorial = 0;
    permisosWeb = 0;
  }
  if (anunciar.exchange(false)) {
    xQueueReset(cola);
    BLEDevice::startAdvertising();
  }
  Paquete paquete;
  while (conectado && xQueueReceive(cola, &paquete, 0) == pdTRUE) ejecutar(paquete, ahora);
  leerBotones(ahora);
  avanzar(ahora);
  delay(2);
}
