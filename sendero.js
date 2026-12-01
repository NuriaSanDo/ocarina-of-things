/*
 * Ocarina of Things: Sendero de las melodías y datos musicales.
 *
 * Scripts clásicos (sin módulos ES) unidos en un solo archivo. Cada bloque se
 * registra en window.Ocarina; index.html carga este archivo antes de su script.
 */

// =====================================================================
// melodies.js
// =====================================================================
(() => {
  'use strict';
  const Ocarina = window.Ocarina || (window.Ocarina = {});

/*
 * Partituras de las melodías (fuente única para el modo Música y el Sendero).
 *
 * Notación: "NOTA:pulsos", separadas por espacios. Las barras "|" solo marcan
 * compases para leerlas mejor. Ejemplos:
 *   B4:2     Si 4 durante dos pulsos (blanca)
 *   F#4:.5   Fa sostenido 4 durante medio pulso (corchea)
 *   R:1      silencio de un pulso
 *   A5:2@4   nota con carril forzado (0 a 4) en el Sendero
 *
 * Las alturas están escritas en la octava de los botones de la ocarina:
 *   L = Re4 · R = Fa4 · X = La4 · Y = Si4 · A = Re5
 * El sintetizador las hace sonar una octava más arriba, como una ocarina real.
 * Las seis primeras notas de cada canción de ocarina son exactamente las que
 * toca Link; el resto es la respuesta de la melodía completa.
 */
const melodies = {
  // ---------------- The Legend of Zelda: Ocarina of Time ----------------
  'zelda-lullaby': {
    bpm: 100, meter: 3,
    score: 'B4:2 D5:1 | A4:3 | B4:2 D5:1 | A4:3 | B4:2 D5:1 | A5:2@4 G5:1@3 | D5:2 C5:.5 B4:.5 | A4:3',
  },
  'epona-song': {
    bpm: 180, meter: 3,
    score: 'D5:1 B4:1 A4:4 | D5:1 B4:1 A4:4 | D5:1 B4:1 A4:2 B4:2 | A4:6',
  },
  'sarias-song': {
    bpm: 120, meter: 4,
    score: 'F4:.5 A4:.5 B4:1 F4:.5 A4:.5 B4:1 | F4:.5 A4:.5 B4:.5 E5:.5 D5:1 B4:.5 C5:.5 | B4:.5 G4:.5 E4:2.5 D4:.5 | E4:.5 G4:.5 E4:3 | '
      + 'F4:.5 A4:.5 B4:1 F4:.5 A4:.5 B4:1 | F4:.5 A4:.5 B4:.5 E5:.5 D5:1 B4:.5 C5:.5 | E5:.5 B4:.5 G4:2.5 B4:.5 | G4:.5 D4:.5 E4:3',
  },
  'sun-song': {
    bpm: 100, meter: 3,
    score: 'A4:.5 F4:.5 D5:2 | A4:.5 F4:.5 D5:2 | A4:.25@0 B4:.25@1 C5:.25@2 D5:.25@3 E5:.25@4 F5:1.75@4',
  },
  'storms-song': {
    bpm: 170, meter: 3,
    score: 'D4:.5 F4:.5 D5:2 | D4:.5 F4:.5 D5:2 | E5:1.5@3 F5:.5@4 E5:.5@3 F5:.5@4 | E5:.5@3 C5:.5@2 A4:2 | '
      + 'A4:1 D4:1 F4:.5 G4:.5 | A4:3 | A4:1 D4:1 F4:.5 G4:.5 | E4:3@1',
  },
  'time-song': {
    bpm: 100, meter: 4,
    score: 'A4:1 D4:2 F4:1 | A4:1 D4:2 F4:1 | A4:.5 C5:.5 B4:1 G4:1 F4:.5 G4:.5 | A4:1 D4:1 C4:.5@0 E4:.5@1 D4:2',
  },
  'minuet-forest': {
    bpm: 200, meter: 3,
    score: 'D4:1 D5:1 B4:4 | A4:1 B4:1 A4:4 | D4:1 D5:1 B4:4 | A4:1 B4:1 A4:4 | '
      + 'E4:1 A4:1 G4:2 A4:2 | G4:1 F#4:1 E4:1 F#4:1 G4:1 A4:1 | B4:1 D5:5',
  },
  'bolero-fire': {
    bpm: 120, meter: 4,
    score: 'F4:.5 D4:.5 F4:.5 D4:.5 A4:.5 F4:.5 A4:.5 F4:.5 | F4:.5 D4:.5 F4:.5 D4:.5 A4:.5 F4:.5 A4:1.5',
  },
  'serenade-water': {
    bpm: 110, meter: 4,
    score: 'D4:1 F4:1 A4:2 | A4:1 B4:3 | D4:1 F4:1 A4:2 | A4:1 B4:3',
  },
  'nocturne-shadow': {
    bpm: 120, meter: 3,
    score: 'B4:1 A4:1 A4:1 | D4:1 B4:1 A4:1 | F4:3',
  },
  'requiem-spirit': {
    bpm: 110, meter: 4,
    score: 'D4:1 F4:.5 D4:.5 A4:1 F4:1 | D4:4',
  },
  'prelude-light': {
    bpm: 80, meter: 3,
    score: 'D5:.5 A4:1 D5:.5 A4:.5 B4:.5 | D5:3',
  },
  'healing-song': {
    bpm: 100, meter: 4,
    score: 'B4:1 A4:1 F4:2 | B4:1 A4:1 F4:2 | B4:1 A4:1 E4:.5 D4:.5 E4:2',
  },
};

const NOTE_INDEX = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** Convierte "F#4" en número MIDI (Re4 = 62). Devuelve null para silencios. */
function noteToMidi(name) {
  if (name === 'R') return null;
  const match = /^([A-G])([#b]?)(-?\d)$/.exec(name);
  if (!match) throw new Error(`Nota no válida: ${name}`);
  const [, letter, accidental, octave] = match;
  const shift = accidental === '#' ? 1 : accidental === 'b' ? -1 : 0;
  return 12 * (Number(octave) + 1) + NOTE_INDEX[letter] + shift;
}

const midiToHz = (midi) => 440 * 2 ** ((midi - 69) / 12);

/** Lee una partitura: [{ midi, beats, lane? }], con midi = null en los silencios. */
function parseScore(score) {
  return score.split(/\s+/).filter((token) => token && token !== '|').map((token) => {
    const match = /^([A-G][#b]?-?\d|R):(\d*\.?\d+)(?:@([0-4]))?$/.exec(token);
    if (!match) throw new Error(`Figura no válida: ${token}`);
    return {
      midi: noteToMidi(match[1]),
      beats: Number(match[2]),
      lane: match[3] === undefined ? undefined : Number(match[3]),
    };
  });
}

/**
 * Versión para reproducir (modo Música y buzzer de la placa):
 * frecuencias en Hz (0 = silencio) y duraciones en ms.
 */
function playbackOf(id) {
  const { bpm, score } = melodies[id];
  const beatMs = 60_000 / bpm;
  const events = parseScore(score);
  return {
    notes: events.map((event) => (event.midi === null ? 0 : Math.round(midiToHz(event.midi)))),
    durations: events.map((event) => Math.round(event.beats * beatMs)),
  };
}

  Ocarina.melodies = { melodies, noteToMidi, midiToHz, parseScore, playbackOf };
})();

// =====================================================================
// ocarina-songs.js
// =====================================================================
(() => {
  'use strict';
  const Ocarina = window.Ocarina || (window.Ocarina = {});

const { playbackOf } = Ocarina.melodies;
/*
 * Canciones del modo Música.
 * `keys` es la secuencia de botones que reconoce la ocarina (0 = L … 4 = A).
 * Las notas y duraciones salen de la partitura compartida (data/melodies.js),
 * así el modo Música y el Sendero de las melodías suenan igual.
 * El orden importa: el índice 12 (Canción de la Curación) desbloquea el desafío.
 */
const songs = [
  ['zelda-lullaby', 'Nana de Zelda', [3, 4, 2, 3, 4, 2]],
  ['epona-song', 'Canción de Epona', [4, 3, 2, 4, 3, 2]],
  ['sarias-song', 'Canción de Saria', [1, 2, 3, 1, 2, 3]],
  ['sun-song', 'Canción del Sol', [2, 1, 4, 2, 1, 4]],
  ['storms-song', 'Canción de las Tormentas', [0, 1, 4, 0, 1, 4]],
  ['time-song', 'Canción del Tiempo', [2, 0, 1, 2, 0, 1]],
  ['minuet-forest', 'Minueto del Bosque', [0, 4, 3, 2, 3, 2]],
  ['bolero-fire', 'Bolero del Fuego', [1, 0, 1, 0, 2, 1, 2, 1]],
  ['serenade-water', 'Serenata del Agua', [0, 1, 2, 2, 3]],
  ['nocturne-shadow', 'Nocturno de las Sombras', [3, 2, 2, 0, 3, 2, 1]],
  ['requiem-spirit', 'Réquiem del Espíritu', [0, 1, 0, 2, 1, 0]],
  ['prelude-light', 'Preludio de la Luz', [4, 2, 4, 2, 3, 4]],
  ['healing-song', 'Canción de la Curación', [3, 2, 1, 3, 2, 1]],
];

const catalog = songs.map(([id, name, keys]) => ({ id, name, keys, ...playbackOf(id) }));

  Ocarina.ocarinaSongs = { catalog };
})();

// =====================================================================
// song-library.js
// =====================================================================
(() => {
  'use strict';
  const Ocarina = window.Ocarina || (window.Ocarina = {});

const { melodies, midiToHz, parseScore } = Ocarina.melodies;
/*
 * Biblioteca del Sendero de las melodías.
 *
 * Son las 13 canciones de ocarina del modo Música (las mismas que reconoce
 * la placa). Cada canción se genera a partir de su partitura real (data/melodies.js):
 * cada gema conserva la altura y el ritmo de la melodía original, y al
 * acertarla suena esa nota. Los carriles siguen los botones de la ocarina
 * (L = Re, R = Fa, X = La, Y = Si, A = Re agudo); las notas que no existen en
 * la ocarina van al carril más cercano respetando si la melodía sube o baja.
 */
const catalog = [
  ['zelda-lullaby', 'Nana de Zelda', 'Castillo de Hyrule', 'oot', '#f1d68b'],
  ['epona-song', 'Canción de Epona', 'Rancho Lon Lon', 'oot', '#d8b979'],
  ['sarias-song', 'Canción de Saria', 'Bosque Kokiri', 'oot', '#a9d58e'],
  ['sun-song', 'Canción del Sol', 'Cementerio Kakariko', 'oot', '#f2cb70'],
  ['storms-song', 'Canción de las Tormentas', 'Molino de Kakariko', 'oot', '#a5cbe0'],
  ['time-song', 'Canción del Tiempo', 'Templo del Tiempo', 'oot', '#d5b0e6'],
  ['minuet-forest', 'Minueto del Bosque', 'Templo del Bosque', 'oot', '#9bcc83'],
  ['bolero-fire', 'Bolero del Fuego', 'Templo del Fuego', 'oot', '#ee9a72'],
  ['serenade-water', 'Serenata del Agua', 'Templo del Agua', 'oot', '#91c8e5'],
  ['nocturne-shadow', 'Nocturno de las Sombras', 'Templo de las Sombras', 'oot', '#c2a2df'],
  ['requiem-spirit', 'Réquiem del Espíritu', 'Templo del Espíritu', 'oot', '#e4a675'],
  ['prelude-light', 'Preludio de la Luz', 'Templo del Tiempo', 'oot', '#f0dc94'],
  ['healing-song', 'Canción de la Curación', 'Ciudad Reloj', 'mm', '#8ed1c5'],
];

const gameNames = { oot: 'Ocarina of Time', mm: "Majora's Mask" };

/** Botones de la ocarina: nombre que lleva cada carril en la placa. */
const laneNames = ['L', 'R', 'X', 'Y', 'A'];
const laneColors = ['#e5a575', '#a9d58e', '#91c8e5', '#d5b0e6', '#f1d68b'];
/** Altura (MIDI) de cada botón: Re4, Fa4, La4, Si4 y Re5. */
const LANE_MIDI = [62, 65, 69, 71, 74];
/** Frecuencias (Hz) de cada carril, las mismas que usa el resto de la app. */
const laneFrequencies = [294, 349, 440, 494, 587];
/** Nivel propio de cada melodía (1 a 3 estrellas). */
const difficultyNames = ['', 'Fácil', 'Media', 'Experta'];

/**
 * Modos de dificultad elegibles.
 * - minGapMs: separación mínima entre gemas; las notas más rápidas que eso
 *   no se tocan, pero siguen sonando suaves en el acompañamiento.
 * - holdBeats: duración mínima (en pulsos) para que una nota larga sea estela.
 * - targetMs: duración aproximada de la partida (la melodía se repite).
 */
const difficultyModes = {
  easy: {
    id: 'easy', label: 'Aprendiz', detail: 'solo las notas principales',
    minGapMs: 440, holdBeats: 2, targetMs: 30_000, travelMs: 2600, offbeats: false,
  },
  normal: {
    id: 'normal', label: 'Viajero', detail: 'casi toda la melodía',
    minGapMs: 240, holdBeats: 1.5, targetMs: 40_000, travelMs: 2200, offbeats: false,
  },
  hard: {
    id: 'hard', label: 'Héroe', detail: 'la melodía completa',
    minGapMs: 120, holdBeats: 1.5, targetMs: 50_000, travelMs: 1800, offbeats: true,
  },
};

/**
 * Asigna un carril a cada nota. Las notas de la ocarina van a su botón; las
 * demás, al botón más cercano (tras llevarlas a la octava de la ocarina),
 * desempatando y separando según la dirección de la melodía.
 */
function assignLanes(events) {
  let previous = null;
  return events.map((event) => {
    if (event.midi === null) return { ...event, lane: null };
    let lane = event.lane;
    if (lane === undefined) {
      lane = LANE_MIDI.indexOf(event.midi);
      if (lane < 0) {
        let midi = event.midi;
        while (midi > 77) midi -= 12;
        while (midi < 60) midi += 12;
        const up = previous ? event.midi > previous.midi : true;
        const distances = LANE_MIDI.map((value) => Math.abs(value - midi));
        const best = Math.min(...distances);
        const candidates = distances.flatMap((value, index) => (value === best ? [index] : []));
        lane = up ? candidates[candidates.length - 1] : candidates[0];
        // Una nota distinta en el mismo carril que la anterior se separa un carril.
        if (previous && lane === previous.lane && event.midi !== previous.midi) {
          const step = up ? 1 : -1;
          lane = lane + step >= 0 && lane + step < LANE_MIDI.length ? lane + step : lane - step;
        }
      }
    }
    const result = { ...event, lane };
    previous = result;
    return result;
  });
}

/** Melodía lista para jugar: notas con carril, pulso de inicio y altura. */
function prepare(id) {
  const melody = melodies[id];
  const events = assignLanes(parseScore(melody.score));
  let beat = 0;
  const notes = [];
  for (const event of events) {
    if (event.midi !== null) notes.push({ lane: event.lane, midi: event.midi, beat, beats: event.beats });
    beat += event.beats;
  }
  // La frase dura compases completos, para que al repetirse no se descuadre.
  const phraseBeats = Math.ceil(beat / melody.meter) * melody.meter;
  return { notes, phraseBeats };
}

const songs = catalog.map(([id, title, region, game, color]) => {
  const { bpm, meter } = melodies[id];
  const { notes, phraseBeats } = prepare(id);
  const beatMs = 60_000 / bpm;
  // Nivel base según cuántas notas por segundo tiene la melodía completa.
  const density = notes.length / (phraseBeats * beatMs / 1000);
  const difficulty = density < 1.6 ? 1 : density < 2.6 ? 2 : 3;
  return {
    id, title, region, game, color, bpm, meter, difficulty,
    motif: notes.slice(0, 8).map((note) => note.lane),
  };
});

/**
 * Convierte la melodía en una pista completa a la dificultad elegida.
 * Devuelve las gemas (`at`, `hold` en ms desde la primera nota, `freq` en Hz)
 * y las notas que no se tocan (`fills`), que el acompañamiento hace sonar
 * suaves para que la melodía se oiga siempre entera.
 */
function buildChart(song, difficultyId) {
  const mode = difficultyModes[difficultyId] || difficultyModes.normal;
  const { notes: phrase, phraseBeats } = prepare(song.id);
  const beatMs = 60_000 / song.bpm;
  const phraseMs = phraseBeats * beatMs;
  const repetitions = Math.max(2, Math.min(8, Math.round(mode.targetMs / phraseMs)));

  const all = [];
  for (let loop = 0; loop < repetitions; loop += 1) {
    for (const note of phrase) {
      all.push({ ...note, at: (loop * phraseBeats + note.beat) * beatMs });
    }
  }

  // Selección de gemas: se respeta la separación mínima de la dificultad.
  const notes = [];
  const fills = [];
  let lastAt = -Infinity;
  for (const note of all) {
    const freq = midiToHz(note.midi);
    if (note.at - lastAt >= mode.minGapMs - 1) {
      notes.push({ id: notes.length, lane: note.lane, at: note.at, freq, hold: 0, sounding: note.beats * beatMs });
      lastAt = note.at;
    } else {
      fills.push({ at: note.at, freq, dur: note.beats * beatMs });
    }
  }

  // Las notas largas se convierten en estelas: se mantienen hasta que acaba
  // la nota (con medio pulso de respiro antes de la siguiente gema).
  notes.forEach((note, index) => {
    const next = notes[index + 1];
    const room = (next ? next.at : note.at + note.sounding) - note.at;
    const length = Math.min(note.sounding, room);
    if (length >= mode.holdBeats * beatMs - 1) {
      const hold = length - beatMs * 0.5;
      if (hold >= 380) note.hold = hold;
    }
    delete note.sounding;
  });

  const last = notes.reduce((end, note) => Math.max(end, note.at + note.hold), 0);
  return {
    notes,
    fills,
    beatMs,
    meter: song.meter,
    travelMs: mode.travelMs,
    length: Math.max(last + beatMs * 1.5, repetitions * phraseMs),
    stats: {
      notes: notes.length,
      holds: notes.filter((note) => note.hold > 0).length,
      durationMs: last + beatMs,
    },
  };
}

  Ocarina.songLibrary = { gameNames, laneNames, laneColors, laneFrequencies, difficultyNames, difficultyModes, songs, buildChart };
})();

// =====================================================================
// rhythm-scenes.js
// =====================================================================
(() => {
  'use strict';
  const Ocarina = window.Ocarina || (window.Ocarina = {});

/*
 * Escenarios del Sendero de las melodías: cada canción tiene su ambiente,
 * inspirado en el lugar de Ocarina of Time donde se aprende o se usa.
 *
 *   - palette: colores del cielo, el terreno y el sendero (fondo estático).
 *   - sky:     elementos detrás de las montañas (castillo, sol, volcán…).
 *   - ground:  elementos delante de las montañas (valla, Epona, niebla…).
 *   - ambient: partículas sobre el sendero y bajo las gemas (lluvia, brasas…).
 *   - overlay: velos sobre todo el escenario (relámpagos, calor…), muy suaves.
 *   - tunic:   túnica del héroe (goron = roja, zora = azul).
 *
 * Las partículas son discretas y quedan por debajo de las gemas, para que
 * nunca estorben la lectura. Con «reducir movimiento» solo se dibuja el
 * decorado, sin partículas ni animaciones.
 */
const TAU = Math.PI * 2;
const rand = (min, max) => min + Math.random() * (max - min);
const clamp01 = (value) => Math.max(0, Math.min(1, value));

function alpha(hex, value) {
  return `${hex}${Math.round(clamp01(value) * 255).toString(16).padStart(2, '0')}`;
}

const BASE_PALETTE = {
  skyTop: '#0d1a1c', skyHorizon: '#22392f', groundTop: '#18291f', ground: '#0e1813',
  glow: '#f1d68b', glowAlpha: 0.25, ridgeFar: '#1a2c28', ridgeNear: '#223a30',
  mist: '#9fb08a', road: '#16231d', ridges: 'mountains', stars: 1,
};

const scenes = {
  'zelda-lullaby': {
    label: 'Castillo de Hyrule bajo las estrellas',
    palette: {
      skyTop: '#0b1126', skyHorizon: '#2b2d52', groundTop: '#1a2232', ground: '#0c111a',
      ridgeFar: '#1a2038', ridgeNear: '#222a40', mist: '#b3b8e0', road: '#151a2a', glow: '#f1d68b',
    },
    sky: ['moon', 'castle'], ambient: ['sparkles'],
    burst: ['#f6dd8e', '#fff6d8'],
  },
  'epona-song': {
    label: 'Atardecer en el Rancho Lon Lon, con Epona al galope',
    palette: {
      skyTop: '#2a2140', skyHorizon: '#e08a55', groundTop: '#3c3a22', ground: '#141a10',
      ridgeFar: '#5a3a3e', ridgeNear: '#3e3a28', mist: '#ffc58a', road: '#1d2016',
      glow: '#ffb46a', glowAlpha: 0.4, ridges: 'hills', stars: 0.25,
    },
    sky: ['sunset', 'birds'], ground: ['epona', 'fence'], ambient: ['dust'],
    burst: ['#ffd9a0', '#f3ead6'],
  },
  'sarias-song': {
    label: 'Bosque Kokiri, entre hadas',
    palette: {
      skyTop: '#0b1d17', skyHorizon: '#24492f', groundTop: '#1c3a22', ground: '#0c1a10',
      ridgeFar: '#173322', ridgeNear: '#1d3f26', mist: '#b9e6a0', road: '#14261a',
      glow: '#b9f08c', ridges: 'hills', stars: 0.5,
    },
    sky: ['forestShafts', 'kokiriTrees'], ambient: ['fairies', 'fireflies'],
    burst: ['#d8ffc0', '#a9d58e'],
  },
  'sun-song': {
    label: 'La noche se convierte en día',
    palette: {
      skyTop: '#0a1224', skyHorizon: '#2a2a44', groundTop: '#1c2222', ground: '#0d1212',
      ridgeFar: '#171c2c', ridgeNear: '#1e2630', mist: '#ffd9a0', road: '#161c1e', glow: '#ffcf70',
    },
    sky: ['sunrise', 'dayClouds'], ground: ['daylight'], ambient: ['sunMotes'],
    burst: ['#ffe39a', '#fff6d8'],
    starFade: true,
  },
  'storms-song': {
    label: 'Tormenta sobre el molino de Kakariko',
    palette: {
      skyTop: '#0e151c', skyHorizon: '#3c4c58', groundTop: '#1a2424', ground: '#0b1112',
      ridgeFar: '#18222a', ridgeNear: '#1e2a2e', mist: '#a5bccb', road: '#141c1e',
      glow: '#a5cbe0', glowAlpha: 0.15, stars: 0,
    },
    sky: ['stormClouds', 'windmill'], ambient: ['rain', 'splashes'], overlay: ['lightning'],
    burst: ['#d6ecff', '#a5cbe0'],
  },
  'time-song': {
    label: 'Templo del Tiempo',
    palette: {
      skyTop: '#121227', skyHorizon: '#33304e', groundTop: '#24243a', ground: '#101020',
      ridgeFar: '#1d1c33', ridgeNear: '#25243c', mist: '#d5c9f0', road: '#1a1a2c',
      glow: '#d5b0e6', ridges: 'temple', stars: 0.35,
    },
    sky: ['clock', 'windowLight'], ambient: ['timeMotes'],
    burst: ['#e9dcff', '#9fd0ff'],
  },
  'minuet-forest': {
    label: 'Templo del Bosque y sus Poes',
    palette: {
      skyTop: '#07130e', skyHorizon: '#1a3324', groundTop: '#163020', ground: '#08140c',
      ridgeFar: '#10251a', ridgeNear: '#163222', mist: '#9cd28a', road: '#112016',
      glow: '#9bcc83', glowAlpha: 0.18, ridges: 'hills', stars: 0.3,
    },
    sky: ['forestTrunks', 'poes'], ground: ['forestFog'], ambient: ['leaves'],
    burst: ['#c8f0a8', '#9bcc83'],
  },
  'bolero-fire': {
    label: 'Montaña de la Muerte · túnica Goron',
    tunic: 'goron',
    palette: {
      skyTop: '#1a0a0a', skyHorizon: '#6a2216', groundTop: '#3a1a12', ground: '#160806',
      ridgeFar: '#2c120e', ridgeNear: '#3a1810', mist: '#ff8a4a', road: '#241310',
      glow: '#ff8a3a', glowAlpha: 0.38, stars: 0,
    },
    sky: ['volcano'], ground: ['lavaGlow'], ambient: ['smoke', 'embers'], overlay: ['flames', 'heat'],
    burst: ['#ffcf6a', '#ff7a3a', '#ffe9b0'],
  },
  'serenade-water': {
    label: 'Templo del Agua · túnica Zora',
    tunic: 'zora',
    palette: {
      skyTop: '#061a2e', skyHorizon: '#14456a', groundTop: '#12324a', ground: '#06121e',
      ridgeFar: '#0e2c46', ridgeNear: '#123a56', mist: '#8fd0ff', road: '#0c2234',
      glow: '#8fd8ff', glowAlpha: 0.3, ridges: 'hills', stars: 0,
    },
    sky: ['waterSurface', 'godRays', 'fish'], ground: ['seaweed'], ambient: ['bubbles'], overlay: ['caustics'],
    burst: ['#d6f2ff', '#91c8e5'],
  },
  'nocturne-shadow': {
    label: 'Templo de las Sombras y el ojo sheikah',
    palette: {
      skyTop: '#07060e', skyHorizon: '#221a34', groundTop: '#1a1428', ground: '#08060e',
      ridgeFar: '#16112a', ridgeNear: '#1c1630', mist: '#b08ad8', road: '#120e1e',
      glow: '#c2a2df', glowAlpha: 0.16, stars: 0.4,
    },
    sky: ['sheikahEye'], ground: ['shadowFog'], ambient: ['wisps'], overlay: ['gloom'],
    burst: ['#e6d2ff', '#a27ad0'],
  },
  'requiem-spirit': {
    label: 'Desierto del Coloso',
    palette: {
      skyTop: '#2a1a24', skyHorizon: '#d9884e', groundTop: '#6a4426', ground: '#22150c',
      ridgeFar: '#8a5232', ridgeNear: '#6e4428', mist: '#ffc890', road: '#2a1c12',
      glow: '#ffbe78', glowAlpha: 0.4, ridges: 'dunes', stars: 0.15,
    },
    sky: ['desertSun', 'colossus'], ground: ['duneRipples'], ambient: ['sand'], overlay: ['haze'],
    burst: ['#ffd9a8', '#e4a675'],
  },
  'prelude-light': {
    label: 'Cámara de los Sabios · luz',
    palette: {
      skyTop: '#1c1a10', skyHorizon: '#6a5a2a', groundTop: '#3a3420', ground: '#141208',
      ridgeFar: '#3a3220', ridgeNear: '#2e2a1a', mist: '#fff0b8', road: '#221f12',
      glow: '#fff0b0', glowAlpha: 0.5, ridges: 'temple', stars: 0.2,
    },
    sky: ['lightRays', 'lightSigil'], ambient: ['lightMotes'], overlay: ['bloom'],
    burst: ['#fff6d0', '#f0dc94'],
  },
  'healing-song': {
    label: 'Melodía que sana el alma',
    palette: {
      skyTop: '#0a1a1c', skyHorizon: '#1f4a48', groundTop: '#173634', ground: '#0a1616',
      ridgeFar: '#143230', ridgeNear: '#1a3c38', mist: '#a8ead8', road: '#122626',
      glow: '#8ed1c5', glowAlpha: 0.3, ridges: 'hills', stars: 0.6,
    },
    sky: ['aurora'], ground: ['healingGlow'], ambient: ['hearts', 'healMotes'],
    burst: ['#ff9aa8', '#c8fff0'],
  },
};

const DEFAULT_SCENE = { label: '', palette: {}, burst: null };

/** Escena completa (con la paleta base rellenada) para una canción. */
function sceneFor(id) {
  const scene = scenes[id] || DEFAULT_SCENE;
  return { ...scene, palette: { ...BASE_PALETTE, ...scene.palette } };
}

// -------------------------------------------------------------------
// Epona en pixel art: se dibuja en un lienzo diminuto y se amplía sin
// suavizado, con contorno oscuro, para que combine con el héroe.
// -------------------------------------------------------------------
const HORSE_W = 50;
const HORSE_H = 36;
const HORSE_POSES = [
  // [muslo, caña] en grados desde la vertical (+ = hacia delante) para
  // trasera lejana, trasera cercana, delantera lejana, delantera cercana.
  { bob: 0, legs: [[-30, -45], [-42, -62], [34, 18], [50, 70]], tail: -2 },
  { bob: 1, legs: [[-8, -22], [-18, -36], [12, -18], [24, -6]], tail: 0 },
  { bob: 0, legs: [[22, 6], [32, 18], [-14, -38], [-4, -24]], tail: 2 },
  { bob: -1, legs: [[6, -24], [14, -10], [-34, -58], [-22, -44]], tail: 1 },
];

function makeHorseFrames() {
  const C = {
    body: '#b4643a', shade: '#8c4826', far: '#7a3c1f', mane: '#f4ecd8',
    sock: '#f4ecd8', hoof: '#3a2a20', eye: '#1d140e', outline: '#1d140e', blaze: '#f4ecd8',
  };
  return HORSE_POSES.map((pose) => {
    const canvas = document.createElement('canvas');
    canvas.width = HORSE_W;
    canvas.height = HORSE_H;
    const g = canvas.getContext('2d');
    const oy = 4 + pose.bob;
    const poly = (points, color) => {
      g.fillStyle = color;
      g.beginPath();
      points.forEach(([x, y], i) => (i ? g.lineTo(x, y + oy) : g.moveTo(x, y + oy)));
      g.closePath();
      g.fill();
    };
    const ellipse = (x, y, rx, ry, color) => {
      g.fillStyle = color;
      g.beginPath();
      g.ellipse(x, y + oy, rx, ry, 0, 0, TAU);
      g.fill();
    };
    const leg = (hx, hy, [a1, a2], color) => {
      const r1 = a1 * Math.PI / 180;
      const r2 = a2 * Math.PI / 180;
      const kx = hx + Math.sin(r1) * 6;
      const ky = hy + Math.cos(r1) * 6;
      const fx = kx + Math.sin(r2) * 6.5;
      const fy = ky + Math.cos(r2) * 6.5;
      g.lineCap = 'round';
      g.strokeStyle = color;
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(hx, hy + oy);
      g.lineTo(kx, ky + oy);
      g.lineTo(fx, fy + oy);
      g.stroke();
      // Calcetín blanco y casco.
      g.strokeStyle = C.sock;
      g.lineWidth = 2.6;
      g.beginPath();
      g.moveTo(kx + (fx - kx) * 0.55, ky + (fy - ky) * 0.55 + oy);
      g.lineTo(fx, fy + oy);
      g.stroke();
      g.fillStyle = C.hoof;
      g.fillRect(Math.round(fx - 1.2), Math.round(fy + oy - 0.6), 2.6, 1.8);
    };
    const [rearFar, rearNear, frontFar, frontNear] = pose.legs;
    // Patas lejanas (más oscuras) detrás del cuerpo.
    leg(15, 17, rearFar, C.far);
    leg(30, 17, frontFar, C.far);
    // Cola blanca, ondeando hacia atrás.
    g.strokeStyle = C.mane;
    g.lineWidth = 3.2;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(11, 11 + oy);
    g.quadraticCurveTo(4, 9 + oy + pose.tail, 2, 16 + oy + pose.tail);
    g.stroke();
    // Cuerpo: grupa, tronco y pecho.
    ellipse(14, 13, 5.5, 5.5, C.body);
    ellipse(22, 14, 10, 5.5, C.body);
    ellipse(29, 14, 5, 5.2, C.body);
    ellipse(22, 17, 8, 2.2, C.shade); // vientre en sombra
    // Cuello y cabeza.
    poly([[27, 11], [31, 4], [35, 2], [37, 6], [33, 13], [30, 17]], C.body);
    poly([[34, 1], [38, 0], [41, 3], [47, 9], [46, 12], [42, 12], [37, 8], [34, 5]], C.body);
    poly([[35, 2], [36, -3], [38, 1]], C.body); // oreja
    poly([[40, 4], [41, 4], [46, 10], [45, 11]], C.blaze); // lucero en la frente
    // Crin blanca a lo largo del cuello y flequillo.
    poly([[30, 4], [34, 0], [36, 2], [32, 9], [28, 13], [26, 11]], C.mane);
    poly([[36, 1], [39, 1], [38, 4]], C.mane);
    // Patas cercanas.
    leg(14, 17, rearNear, C.body);
    leg(29, 17, frontNear, C.body);
    // Ojo.
    g.fillStyle = C.eye;
    g.fillRect(39, 4 + oy, 1, 1);

    // Píxeles nítidos: sin semitransparencias y con contorno.
    const image = g.getImageData(0, 0, HORSE_W, HORSE_H);
    const data = image.data;
    const solid = new Uint8Array(HORSE_W * HORSE_H);
    for (let i = 0; i < solid.length; i += 1) {
      solid[i] = data[i * 4 + 3] >= 120 ? 1 : 0;
      data[i * 4 + 3] = solid[i] ? 255 : 0;
    }
    const outline = [0x1d, 0x14, 0x0e];
    for (let y = 0; y < HORSE_H; y += 1) {
      for (let x = 0; x < HORSE_W; x += 1) {
        const i = y * HORSE_W + x;
        if (solid[i]) continue;
        const near = (x > 0 && solid[i - 1]) || (x < HORSE_W - 1 && solid[i + 1])
          || (y > 0 && solid[i - HORSE_W]) || (y < HORSE_H - 1 && solid[i + HORSE_W]);
        if (!near) continue;
        data.set([...outline, 255], i * 4);
      }
    }
    g.putImageData(image, 0, 0);
    return canvas;
  });
}

// -------------------------------------------------------------------
// Utilidades de dibujo
// -------------------------------------------------------------------
function cloud(ctx, x, y, size, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, size * 1.6, size * 0.55, 0, 0, TAU);
  ctx.ellipse(x - size * 0.7, y - size * 0.15, size * 0.7, size * 0.5, 0, 0, TAU);
  ctx.ellipse(x + size * 0.5, y - size * 0.3, size * 0.8, size * 0.6, 0, 0, TAU);
  ctx.fill();
}

function star4(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
}

/** Corazón en pixel art (7 × 6), como los corazones de vida. */
const HEART = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'];
function pixelHeart(ctx, x, y, px, color) {
  ctx.fillStyle = color;
  HEART.forEach((row, j) => {
    for (let i = 0; i < row.length; i += 1) {
      if (row[i] === 'X') ctx.fillRect(Math.round(x + (i - 3.5) * px), Math.round(y + (j - 3) * px), Math.ceil(px), Math.ceil(px));
    }
  });
}

function flame(ctx, x, baseY, width, height, t, colors) {
  const sway = Math.sin(t * 7 + x) * width * 0.25;
  const grad = ctx.createLinearGradient(0, baseY - height, 0, baseY);
  grad.addColorStop(0, alpha(colors[0], 0));
  grad.addColorStop(0.35, alpha(colors[0], 0.85));
  grad.addColorStop(1, alpha(colors[1], 0.95));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x - width / 2, baseY);
  ctx.quadraticCurveTo(x - width * 0.55, baseY - height * 0.45, x + sway, baseY - height);
  ctx.quadraticCurveTo(x + width * 0.55, baseY - height * 0.45, x + width / 2, baseY);
  ctx.closePath();
  ctx.fill();
}

/** Mezcla dos colores #rrggbb (k = 0 → a, k = 1 → b). */
function mixHex(a, b, k) {
  const c = (hex, i) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2].map((i) => Math.round(c(a, i) + (c(b, i) - c(a, i)) * clamp01(k)).toString(16).padStart(2, '0')).join('')}`;
}

// -------------------------------------------------------------------
// Decorado y efectos. Cada función recibe (fx, ctx, L, f): `fx` es el
// estado de la escena, `L` la geometría del escenario y `f` el fotograma
// ({ t: segundos, dt, beat: fase del pulso 0–1, progress: 0–1 }).
// `fx.kick()` vale 1 justo al acertar una gema y se apaga enseguida: así
// cada escenario reacciona a la música que toca el jugador.
// -------------------------------------------------------------------
const layers = {
  // Luna creciente con halo, a la izquierda del castillo.
  moon(fx, ctx, L, f) {
    const x = L.w * 0.16;
    const y = L.horizon * 0.34;
    const r = Math.max(9, L.horizon * 0.1);
    const halo = ctx.createRadialGradient(x, y, r * 0.8, x, y, r * 4);
    halo.addColorStop(0, '#e8ecff2e');
    halo.addColorStop(1, '#e8ecff00');
    ctx.fillStyle = halo;
    ctx.fillRect(x - r * 4, y - r * 4, r * 8, r * 8);
    // Creciente: disco claro menos un disco del color del cielo.
    ctx.fillStyle = '#f4f1dc';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
    ctx.fillStyle = mixHex(fx.palette.skyTop, fx.palette.skyHorizon, (y - r * 0.22) / L.horizon);
    ctx.beginPath();
    ctx.arc(x + r * 0.45, y - r * 0.22, r * 0.88, 0, TAU);
    ctx.fill();
    // Nube fina que cruza despacio por delante.
    const span = L.w * 0.5;
    const drift = fx.reduced ? span * 0.3 : (f.t * 6) % span;
    cloud(ctx, x - L.w * 0.2 + drift, y + r * 1.15, r * 0.9, '#2b2d5288');
  },

  // Castillo de Hyrule a la derecha, con ventanas encendidas.
  castle(fx, ctx, L, f) {
    const s = L.horizon / 190;
    const x0 = L.w * 0.78;
    const base = L.horizon - L.horizon * 0.12;
    ctx.fillStyle = '#121728';
    const towers = [[-46, 12, 46, 16], [-30, 16, 70, 22], [-10, 22, 56, 0], [10, 14, 98, 30], [26, 12, 76, 24], [42, 12, 50, 16]];
    for (const [dx, tw, th, roof] of towers) {
      const x = x0 + dx * s;
      ctx.fillRect(x - tw * s / 2, base - th * s, tw * s, th * s + 4);
      if (roof) {
        ctx.beginPath();
        ctx.moveTo(x - tw * s * 0.65, base - th * s);
        ctx.lineTo(x, base - (th + roof) * s);
        ctx.lineTo(x + tw * s * 0.65, base - th * s);
        ctx.fill();
      } else {
        for (let k = 0; k < 4; k += 1) ctx.fillRect(x - tw * s / 2 + k * tw * s / 3.4, base - (th + 4) * s, tw * s / 7, 4 * s);
      }
    }
    // Ventanas que titilan.
    const windows = [[-30, 50], [-30, 36], [10, 80], [10, 64], [10, 48], [26, 58], [-10, 38], [42, 36]];
    const kick = fx.kick();
    windows.forEach(([dx, dy], i) => {
      const flicker = fx.reduced ? 0.8 : 0.6 + 0.4 * Math.sin(f.t * 2.3 + i * 1.7);
      const wx = x0 + dx * s;
      const wy = base - dy * s + 2.5 * s;
      // Halo cálido alrededor de cada ventana; se aviva al acertar.
      const halo = ctx.createRadialGradient(wx, wy, 0, wx, wy, 9 * s);
      halo.addColorStop(0, alpha('#f6d27a', (0.22 + kick * 0.25) * flicker));
      halo.addColorStop(1, '#f6d27a00');
      ctx.fillStyle = halo;
      ctx.fillRect(wx - 9 * s, wy - 9 * s, 18 * s, 18 * s);
      ctx.fillStyle = alpha('#f6d27a', flicker);
      ctx.fillRect(wx - 1.5 * s, base - dy * s, 3 * s, 5 * s);
    });
    // Bandera.
    const fx0 = x0 + 10 * s;
    const fy0 = base - 128 * s;
    ctx.strokeStyle = '#121728';
    ctx.lineWidth = Math.max(1, s);
    ctx.beginPath();
    ctx.moveTo(fx0, fy0 + 6 * s);
    ctx.lineTo(fx0, fy0 - 8 * s);
    ctx.stroke();
    ctx.fillStyle = '#7a2a3a';
    const wave = fx.reduced ? 0 : Math.sin(f.t * 4) * 2 * s;
    ctx.beginPath();
    ctx.moveTo(fx0, fy0 - 8 * s);
    ctx.lineTo(fx0 + 12 * s, fy0 - 5 * s + wave);
    ctx.lineTo(fx0, fy0 - 2 * s);
    ctx.fill();
  },

  // Sol poniente sobre el rancho.
  sunset(fx, ctx, L) {
    const x = L.w * 0.2;
    const y = L.horizon - L.horizon * 0.16;
    const r = L.horizon * 0.2;
    const halo = ctx.createRadialGradient(x, y, r * 0.5, x, y, r * 4);
    halo.addColorStop(0, '#ffb46a66');
    halo.addColorStop(1, '#ffb46a00');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, L.w, L.horizon);
    ctx.fillStyle = '#ffd28a';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#ffe9b8';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.7, 0, TAU);
    ctx.fill();
    // Nubes alargadas cruzando el sol, con el borde inferior encendido.
    ctx.fillStyle = '#8a4a5a88';
    ctx.fillRect(x - r * 2.2, y - r * 0.3, r * 3.4, r * 0.16);
    ctx.fillRect(x - r * 1.2, y + r * 0.25, r * 3.2, r * 0.14);
    ctx.fillStyle = '#ffc08a55';
    ctx.fillRect(x - r * 2.2, y - r * 0.16, r * 3.4, r * 0.04);
    ctx.fillRect(x - r * 1.2, y + r * 0.37, r * 3.2, r * 0.04);
    // Franja de luz rasante sobre el horizonte.
    const band = ctx.createLinearGradient(0, L.horizon - r * 0.9, 0, L.horizon);
    band.addColorStop(0, '#ffb46a00');
    band.addColorStop(1, '#ffb46a30');
    ctx.fillStyle = band;
    ctx.fillRect(0, L.horizon - r * 0.9, L.w, r * 0.9);
  },

  // Bandada de pájaros que cruza el cielo del atardecer.
  birds(fx, ctx, L, f) {
    const t = fx.reduced ? 0 : f.t;
    const span = L.w * 1.4;
    const s = Math.max(1, L.horizon / 150);
    ctx.strokeStyle = '#2a1a24cc';
    ctx.lineWidth = Math.max(1.2, s * 1.1);
    ctx.lineCap = 'round';
    [[0, 0.3], [18, 0.36], [34, 0.26], [50, 0.33]].forEach(([dx, py], i) => {
      const x = ((t * L.w / 22 + dx * s + i * 7) % span) - L.w * 0.2;
      const y = L.horizon * py + Math.sin(t * 0.8 + i) * 3 * s;
      const flap = fx.reduced ? 0.4 : Math.sin(t * 7 + i * 1.3);
      const wing = 5 * s;
      ctx.beginPath();
      ctx.moveTo(x - wing, y - flap * 2.5 * s);
      ctx.quadraticCurveTo(x - wing * 0.4, y - 1.5 * s, x, y);
      ctx.quadraticCurveTo(x + wing * 0.4, y - 1.5 * s, x + wing, y - flap * 2.5 * s);
      ctx.stroke();
    });
  },

  // Epona galopa de un lado a otro del rancho, al ritmo de la canción.
  epona(fx, ctx, L, f) {
    if (!fx.horseFrames) fx.horseFrames = makeHorseFrames();
    const scale = Math.max(1, Math.round(L.horizon / 95));
    const width = HORSE_W * scale;
    const span = L.w + width * 2;
    const speed = L.w / 6.5; // px por segundo
    const lap = span / speed + 2.5; // con una pausa fuera de la pantalla
    const along = fx.reduced ? L.w * 0.3 + width : ((f.t + 1.2) % lap) * speed;
    if (along > span) return;
    const x = Math.round(along - width);
    const y = Math.round(L.horizon - HORSE_H * scale + 3 * scale);
    // Cuatro fotogramas por pulso (180 BPM ≈ un galope vivo); sin canción, por tiempo.
    const frame = fx.reduced ? 0 : Math.floor((f.beat ?? (f.t * 3) % 1) * 4) % 4;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    // Sombra en el suelo.
    ctx.fillStyle = '#00000040';
    ctx.beginPath();
    ctx.ellipse(x + width * 0.45, L.horizon + scale, width * 0.32, 2.5 * scale, 0, 0, TAU);
    ctx.fill();
    ctx.drawImage(fx.horseFrames[frame], x, y, width, HORSE_H * scale);
    ctx.restore();
    // Polvo que levantan los cascos.
    if (!fx.reduced && frame === 1 && fx.lastDust !== Math.floor(f.t * 3)) {
      fx.lastDust = Math.floor(f.t * 3);
      for (let i = 0; i < 3; i += 1) {
        fx.spawn({ kind: 'puff', x: x + width * rand(0.2, 0.5), y: L.horizon - scale, vx: rand(-30, -10), vy: rand(-12, -4), life: 0.7, size: rand(2, 4) * scale });
      }
    }
  },

  // Valla del corral, abierta donde nace el sendero.
  fence(fx, ctx, L) {
    const y = L.horizon + 3;
    const post = Math.max(10, L.horizon * 0.1);
    const gap = L.topW * 0.6;
    ctx.fillStyle = '#6a4630';
    for (let x = 6; x < L.w; x += post * 3.2) {
      if (Math.abs(x - L.center) < gap) continue;
      ctx.fillRect(x, y - post, Math.max(2, post * 0.22), post);
    }
    ctx.fillStyle = '#7c5434';
    for (const k of [0.3, 0.7]) {
      ctx.fillRect(0, y - post * k - 1, L.center - gap, Math.max(1.5, post * 0.12));
      ctx.fillRect(L.center + gap, y - post * k - 1, L.w, Math.max(1.5, post * 0.12));
    }
  },

  // Árboles redondeados del bosque Kokiri a ambos lados.
  kokiriTrees(fx, ctx, L) {
    const trees = [[0.03, 0.9], [0.1, 0.7], [0.18, 1], [0.27, 0.62], [0.73, 0.66], [0.82, 0.95], [0.9, 0.75], [0.97, 1]];
    for (const [px, k] of trees) {
      const x = L.w * px;
      const h = L.horizon * 0.62 * k;
      const r = h * 0.38;
      ctx.fillStyle = '#0f2418';
      ctx.fillRect(x - r * 0.12, L.horizon - h * 0.55, r * 0.24, h * 0.55);
      ctx.fillStyle = '#16341f';
      ctx.beginPath();
      ctx.arc(x, L.horizon - h + r, r, 0, TAU);
      ctx.arc(x - r * 0.7, L.horizon - h + r * 1.6, r * 0.75, 0, TAU);
      ctx.arc(x + r * 0.7, L.horizon - h + r * 1.6, r * 0.75, 0, TAU);
      ctx.fill();
      // Brillo en la parte alta de la copa, como luz que se cuela.
      ctx.fillStyle = '#2f5a3255';
      ctx.beginPath();
      ctx.arc(x - r * 0.15, L.horizon - h + r * 0.75, r * 0.55, 0, TAU);
      ctx.fill();
    }
  },

  // Haces de luz verdosa entre los árboles, que respiran despacio.
  forestShafts(fx, ctx, L, f) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    [[0.22, 0.18], [0.42, -0.1], [0.66, 0.12], [0.8, -0.14]].forEach(([px, lean], i) => {
      const pulse = fx.reduced ? 0.7 : 0.55 + 0.45 * Math.sin(f.t * 0.6 + i * 1.9);
      const x = L.w * px;
      const grad = ctx.createLinearGradient(0, 0, 0, L.horizon);
      grad.addColorStop(0, alpha('#c8f0a0', 0.1 * pulse + fx.kick() * 0.04));
      grad.addColorStop(1, '#c8f0a000');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(x - L.w * 0.02, 0);
      ctx.lineTo(x + L.w * 0.02, 0);
      ctx.lineTo(x + L.w * (lean + 0.05), L.horizon);
      ctx.lineTo(x + L.w * (lean - 0.05), L.horizon);
      ctx.fill();
    });
    ctx.restore();
  },

  // El sol sale durante la canción y el cielo pasa de noche a día.
  sunrise(fx, ctx, L, f) {
    const p = clamp01(f.progress * 1.15);
    const ease = p * p * (3 - 2 * p);
    // Cielo de día por encima del nocturno.
    const day = ctx.createLinearGradient(0, 0, 0, L.horizon);
    day.addColorStop(0, '#5f9fd6');
    day.addColorStop(0.7, '#f4c27a');
    day.addColorStop(1, '#ffdf9a');
    ctx.globalAlpha = ease * 0.9;
    ctx.fillStyle = day;
    ctx.fillRect(0, 0, L.w, L.horizon);
    ctx.globalAlpha = 1;
    // Sol: asoma por detrás de las montañas, tras el héroe.
    const r = L.horizon * 0.2;
    const x = L.center;
    const y = L.horizon + r * 0.9 - ease * L.horizon * 0.62;
    const halo = ctx.createRadialGradient(x, y, r * 0.6, x, y, r * 4.5);
    halo.addColorStop(0, alpha('#ffe39a', 0.25 + ease * 0.4));
    halo.addColorStop(1, '#ffe39a00');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, L.w, L.horizon + 2);
    // Rayos que giran despacio.
    if (ease > 0.05) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(fx.reduced ? 0 : f.t * 0.08);
      const beat = f.beat === undefined || fx.reduced ? 0 : (1 - f.beat) * 0.05;
      ctx.fillStyle = alpha('#fff2c0', ease * (0.12 + beat) + fx.kick() * 0.05);
      for (let i = 0; i < 12; i += 1) {
        ctx.rotate(TAU / 12);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(L.w, -L.w * 0.08);
        ctx.lineTo(L.w, L.w * 0.08);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.fillStyle = '#ffd97a';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.72, 0, TAU);
    ctx.fill();
  },

  // Nubes que pasan de azul noche a blanco dorado con el día.
  dayClouds(fx, ctx, L, f) {
    const p = clamp01(f.progress * 1.15);
    const drift = fx.reduced ? 0 : f.t * 5;
    const size = L.horizon * 0.1;
    const night = [42, 42, 68];
    const day = [255, 236, 200];
    const mix = night.map((c, i) => Math.round(c + (day[i] - c) * p));
    const color = `rgba(${mix.join(',')},${0.45 + p * 0.3})`;
    [[0.12, 0.22, 1], [0.7, 0.16, 1.3], [0.9, 0.34, 0.8], [0.34, 0.4, 0.7]].forEach(([px, py, k]) => {
      const x = ((L.w * px + drift * k) % (L.w + size * 4)) - size * 2;
      cloud(ctx, x, L.horizon * py, size * k, color);
    });
  },

  // Luz cálida sobre el campo a medida que amanece.
  daylight(fx, ctx, L, f) {
    const p = clamp01(f.progress * 1.15);
    const glow = ctx.createLinearGradient(0, L.horizon, 0, L.h);
    glow.addColorStop(0, alpha('#ffd98a', p * 0.28));
    glow.addColorStop(1, alpha('#ffd98a', p * 0.06));
    ctx.fillStyle = glow;
    ctx.fillRect(0, L.horizon, L.w, L.h - L.horizon);
  },

  // Molino de Kakariko: las aspas giran deprisa con la tormenta.
  windmill(fx, ctx, L, f) {
    const x = L.w * 0.18;
    const base = L.horizon - L.horizon * 0.05;
    const h = L.horizon * 0.62;
    ctx.fillStyle = '#0a0f12';
    ctx.beginPath();
    ctx.moveTo(x - h * 0.2, base);
    ctx.lineTo(x - h * 0.12, base - h);
    ctx.lineTo(x + h * 0.12, base - h);
    ctx.lineTo(x + h * 0.2, base);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - h * 0.17, base - h);
    ctx.lineTo(x, base - h * 1.18);
    ctx.lineTo(x + h * 0.17, base - h);
    ctx.fill();
    const hubY = base - h * 0.92;
    ctx.save();
    ctx.translate(x, hubY);
    ctx.rotate(fx.reduced ? 0.4 : f.t * 2.4);
    for (let i = 0; i < 4; i += 1) {
      ctx.rotate(TAU / 4);
      ctx.fillStyle = '#0a0f12';
      ctx.fillRect(-1.5, 0, 3, h * 0.66);
      ctx.fillStyle = '#16222a';
      ctx.fillRect(1.5, h * 0.12, h * 0.14, h * 0.52);
      ctx.strokeStyle = '#0a0f12';
      ctx.lineWidth = 1;
      for (let k = 1; k < 4; k += 1) {
        ctx.beginPath();
        ctx.moveTo(1.5, h * (0.12 + k * 0.13));
        ctx.lineTo(1.5 + h * 0.14, h * (0.12 + k * 0.13));
        ctx.stroke();
      }
    }
    ctx.restore();
    ctx.fillStyle = '#2a3a40';
    ctx.beginPath();
    ctx.arc(x, hubY, h * 0.05, 0, TAU);
    ctx.fill();
  },

  stormClouds(fx, ctx, L, f) {
    const drift = fx.reduced ? 0 : f.t * 16;
    const size = L.horizon * 0.15;
    const colors = ['#2e3b45d0', '#232e36e0', '#161e24f0'];
    for (let row = 2; row >= 0; row -= 1) {
      const y = L.horizon * (0.08 + row * 0.12);
      const step = size * 3.6;
      const shift = (drift * (1 + row * 0.35)) % step;
      let i = 0;
      for (let x = -step + shift; x < L.w + step; x += step) {
        const k = 0.8 + ((i * 37 + row * 11) % 7) / 12; // tamaños variados
        cloud(ctx, x + row * size * 1.3, y + ((i * 13) % 5) * 2, size * k, colors[row]);
        i += 1;
      }
    }
  },

  // Esfera de reloj tras el héroe: la Canción del Tiempo.
  clock(fx, ctx, L, f) {
    const x = L.center;
    const y = L.horizon * 0.5;
    const r = Math.min(L.horizon * 0.48, L.w * 0.22);
    ctx.save();
    ctx.strokeStyle = '#d5b0e655';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = '#d5b0e630';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.86, 0, TAU);
    ctx.stroke();
    for (let i = 0; i < 12; i += 1) {
      const a = i * TAU / 12;
      const long = i % 3 === 0;
      ctx.strokeStyle = long ? '#f1d68b80' : '#d5b0e660';
      ctx.lineWidth = long ? 3 : 1.5;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * r * (long ? 0.7 : 0.78), y + Math.sin(a) * r * (long ? 0.7 : 0.78));
      ctx.lineTo(x + Math.cos(a) * r * 0.86, y + Math.sin(a) * r * 0.86);
      ctx.stroke();
    }
    // Onda que se expande en cada pulso, como el tic del reloj.
    if (!fx.reduced && f.beat !== undefined) {
      ctx.strokeStyle = alpha('#f1d68b', (1 - f.beat) * 0.28 + fx.kick() * 0.2);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, y, r * (1 + f.beat * 0.18), 0, TAU);
      ctx.stroke();
    }
    // Las marcas de las horas se avivan al acertar.
    if (fx.kick() > 0) {
      ctx.strokeStyle = alpha('#f1d68b', fx.kick() * 0.35);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y, r * 0.86, 0, TAU);
      ctx.stroke();
    }
    // Las manecillas avanzan con la canción.
    const turn = fx.reduced ? 0.3 : f.t * 0.5;
    ctx.strokeStyle = '#f1d68b90';
    ctx.lineCap = 'round';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(turn / 12 - Math.PI / 2) * r * 0.45, y + Math.sin(turn / 12 - Math.PI / 2) * r * 0.45);
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(turn - Math.PI / 2) * r * 0.68, y + Math.sin(turn - Math.PI / 2) * r * 0.68);
    ctx.stroke();
    ctx.restore();
  },

  // Luz que entra por las vidrieras del templo.
  windowLight(fx, ctx, L, f) {
    const pulse = fx.reduced ? 0.8 : 0.75 + Math.sin(f.t * 0.8) * 0.25;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const [x0, lean] of [[0.12, 0.22], [0.88, -0.22]]) {
      const top = L.w * x0;
      const grad = ctx.createLinearGradient(0, 0, 0, L.target);
      grad.addColorStop(0, alpha('#e6d6ff', 0.16 * pulse));
      grad.addColorStop(1, '#e6d6ff00');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(top - L.w * 0.03, 0);
      ctx.lineTo(top + L.w * 0.03, 0);
      ctx.lineTo(top + L.w * (lean + 0.08), L.target);
      ctx.lineTo(top + L.w * (lean - 0.02), L.target);
      ctx.fill();
    }
    ctx.restore();
  },

  // Troncos retorcidos del Templo del Bosque, a los lados.
  forestTrunks(fx, ctx, L) {
    ctx.fillStyle = '#0a1a10';
    for (const [px, wide] of [[0.04, 0.05], [0.13, 0.03], [0.88, 0.035], [0.96, 0.055]]) {
      const x = L.w * px;
      const w = L.w * wide;
      ctx.beginPath();
      ctx.moveTo(x - w, L.horizon + 2);
      ctx.bezierCurveTo(x - w * 0.4, L.horizon * 0.6, x - w * 0.9, L.horizon * 0.3, x - w * 0.5, 0);
      ctx.lineTo(x + w * 0.5, 0);
      ctx.bezierCurveTo(x + w * 0.1, L.horizon * 0.3, x + w * 0.6, L.horizon * 0.6, x + w, L.horizon + 2);
      ctx.fill();
    }
  },

  // Los faroles de las cuatro hermanas Poe (Joelle, Beth, Amy y Meg).
  poes(fx, ctx, L, f) {
    const poes = [[0.24, '#ff6a5a'], [0.36, '#6aa8ff'], [0.64, '#8af07a'], [0.76, '#c08aff']];
    poes.forEach(([px, color], i) => {
      const x = L.w * px + (fx.reduced ? 0 : Math.sin(f.t * 0.7 + i * 2) * L.w * 0.02);
      const y = L.horizon * (0.42 + 0.1 * Math.sin(i * 1.3)) + (fx.reduced ? 0 : Math.sin(f.t * 1.6 + i) * 6);
      const flicker = fx.reduced ? 1 : 0.82 + 0.18 * Math.sin(f.t * 11 + i * 3) * Math.sin(f.t * 4.3 + i);
      const radius = 22 + fx.kick() * 8;
      const glow = ctx.createRadialGradient(x, y, 1, x, y, radius);
      glow.addColorStop(0, alpha(color, 0.75 * flicker));
      glow.addColorStop(1, alpha(color, 0));
      ctx.fillStyle = glow;
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
      // Asa del farol.
      ctx.strokeStyle = '#1a140c';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(x, y - 5, 2.5, Math.PI, TAU);
      ctx.stroke();
      ctx.fillStyle = '#1a140c';
      ctx.fillRect(x - 3, y - 4, 6, 8);
      ctx.fillStyle = alpha(color, 0.9);
      ctx.fillRect(x - 2, y - 3, 4, 6);
    });
  },

  // Niebla baja y verdosa entre los troncos del templo.
  forestFog(fx, ctx, L, f) {
    const t = fx.reduced ? 0 : f.t;
    for (let k = 0; k < 2; k += 1) {
      const y = L.horizon + 4 + k * 20;
      const shift = (t * (8 + k * 6)) % (L.w * 0.5);
      for (let x = -L.w * 0.5 + shift; x < L.w; x += L.w * 0.5) {
        const grad = ctx.createRadialGradient(x + L.w * 0.25, y, 4, x + L.w * 0.25, y, L.w * 0.25);
        grad.addColorStop(0, '#9cd28a1c');
        grad.addColorStop(1, '#9cd28a00');
        ctx.fillStyle = grad;
        ctx.fillRect(x, y - 30, L.w * 0.5, 60);
      }
    }
  },

  // Montaña de la Muerte con su anillo de humo y el cráter encendido.
  volcano(fx, ctx, L, f) {
    const x = L.w * 0.24;
    const base = L.horizon + 2;
    const h = L.horizon * 0.82;
    const half = h * 0.95;
    ctx.fillStyle = '#1f0c0a';
    ctx.beginPath();
    ctx.moveTo(x - half, base);
    ctx.lineTo(x - h * 0.12, base - h);
    ctx.lineTo(x + h * 0.12, base - h);
    ctx.lineTo(x + half, base);
    ctx.fill();
    // Resplandor del cráter.
    const pulse = fx.reduced ? 0.8 : 0.7 + Math.sin(f.t * 3) * 0.2 + (f.beat !== undefined ? (1 - f.beat) * 0.15 : 0) + fx.kick() * 0.3;
    // Posición del cráter, para que el humo salga de ahí.
    fx.crater = { x, y: base - h, h };
    const glow = ctx.createRadialGradient(x, base - h, 2, x, base - h, h * 0.45);
    glow.addColorStop(0, alpha('#ff8a3a', 0.7 * pulse));
    glow.addColorStop(1, '#ff8a3a00');
    ctx.fillStyle = glow;
    ctx.fillRect(x - h * 0.5, base - h * 1.5, h, h);
    // Ríos de lava.
    ctx.strokeStyle = alpha('#ff7a2a', 0.6 * pulse);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - h * 0.05, base - h);
    ctx.quadraticCurveTo(x - h * 0.2, base - h * 0.6, x - h * 0.35, base - h * 0.2);
    ctx.moveTo(x + h * 0.06, base - h);
    ctx.quadraticCurveTo(x + h * 0.12, base - h * 0.55, x + h * 0.3, base - h * 0.3);
    ctx.stroke();
    // Anillo de humo que corona la cima.
    const ringY = base - h * 0.97;
    const spin = fx.reduced ? 0 : f.t * 0.5;
    // Primero la mitad de atrás del anillo y luego la de delante.
    const puffs = Array.from({ length: 16 }, (_, i) => spin + i * TAU / 16)
      .sort((a, b) => Math.sin(a) - Math.sin(b));
    for (const a of puffs) {
      const front = Math.sin(a);
      const px = x + Math.cos(a) * h * 0.3;
      const py = ringY + front * h * 0.07;
      ctx.fillStyle = front > 0 ? '#7a5a54d8' : '#4a3432c0';
      ctx.beginPath();
      ctx.ellipse(px, py, h * 0.1, h * 0.055, 0, 0, TAU);
      ctx.fill();
    }
  },

  lavaGlow(fx, ctx, L, f) {
    const pulse = fx.reduced ? 1 : 0.85 + Math.sin(f.t * 2.2) * 0.15;
    const glow = ctx.createLinearGradient(0, L.horizon - 30, 0, L.horizon + 40);
    glow.addColorStop(0, '#ff6a2a00');
    glow.addColorStop(0.5, alpha('#ff6a2a', 0.22 * pulse));
    glow.addColorStop(1, '#ff6a2a00');
    ctx.fillStyle = glow;
    ctx.fillRect(0, L.horizon - 30, L.w, 70);
  },

  // Superficie del lago vista desde abajo.
  waterSurface(fx, ctx, L, f) {
    const t = fx.reduced ? 0 : f.t;
    ctx.strokeStyle = '#bfe6ff40';
    ctx.lineWidth = 2;
    for (let k = 0; k < 3; k += 1) {
      ctx.beginPath();
      for (let x = 0; x <= L.w; x += 12) {
        const y = 10 + k * 12 + Math.sin(x / 40 + t * (1.2 + k * 0.3) + k) * 4;
        if (x) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      }
      ctx.stroke();
    }
  },

  godRays(fx, ctx, L, f) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 5; i += 1) {
      const sway = fx.reduced ? 0 : Math.sin(f.t * 0.5 + i * 1.7) * L.w * 0.03;
      const x = L.w * (0.1 + i * 0.2) + sway;
      const grad = ctx.createLinearGradient(0, 0, 0, L.horizon * 1.4);
      grad.addColorStop(0, '#bfe6ff26');
      grad.addColorStop(1, '#bfe6ff00');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(x - 12, 0);
      ctx.lineTo(x + 12, 0);
      ctx.lineTo(x + 50 + sway, L.horizon * 1.4);
      ctx.lineTo(x - 10 + sway, L.horizon * 1.4);
      ctx.fill();
    }
    ctx.restore();
  },

  // Pequeños bancos de peces que cruzan despacio al fondo.
  fish(fx, ctx, L, f) {
    const t = fx.reduced ? 0 : f.t;
    const s = Math.max(1, L.horizon / 140);
    [[0.42, 1, 22, 0], [0.6, -1, 30, 3], [0.3, 1, 36, 7]].forEach(([py, dir, speed, seed]) => {
      const span = L.w + 120 * s;
      const along = (t * speed * s + seed * 97) % span;
      const x0 = dir > 0 ? along - 60 * s : L.w - along + 60 * s;
      ctx.fillStyle = '#0a2238aa';
      for (let k = 0; k < 4; k += 1) {
        const x = x0 - dir * k * 11 * s + Math.sin(k * 2 + seed) * 3 * s;
        const y = L.horizon * py + Math.sin(t * 1.5 + k + seed) * 3 * s + (k % 2) * 5 * s;
        ctx.beginPath();
        ctx.ellipse(x, y, 4.5 * s, 1.8 * s, 0, 0, TAU);
        ctx.moveTo(x - dir * 4 * s, y);
        ctx.lineTo(x - dir * 7.5 * s, y - 2.2 * s);
        ctx.lineTo(x - dir * 7.5 * s, y + 2.2 * s);
        ctx.fill();
      }
    });
  },

  seaweed(fx, ctx, L, f) {
    const blades = [0.03, 0.07, 0.12, 0.17, 0.83, 0.88, 0.93, 0.97];
    blades.forEach((px, i) => {
      const x = L.w * px;
      const h = L.horizon * (0.3 + (i % 3) * 0.12);
      ctx.strokeStyle = i % 2 ? '#1f6a5a' : '#174f48';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, L.horizon + 4);
      for (let k = 1; k <= 6; k += 1) {
        const sway = fx.reduced ? 0 : Math.sin(f.t * 1.4 + i + k * 0.6) * k * 1.6;
        ctx.lineTo(x + sway, L.horizon + 4 - h * k / 6);
      }
      ctx.stroke();
    });
  },

  // Ojo sheikah enorme y tenue tras el héroe.
  sheikahEye(fx, ctx, L, f) {
    const x = L.center;
    const y = L.horizon * 0.5;
    const w = Math.min(L.w * 0.2, L.horizon * 0.78);
    const h = w * 0.34;
    const beat = f.beat === undefined || fx.reduced ? 0 : (1 - f.beat) * 0.15;
    const pulse = (fx.reduced ? 1 : 0.8 + Math.sin(f.t * 1.2) * 0.2) + beat + fx.kick() * 0.5;
    ctx.save();
    // Resplandor violeta detrás del ojo.
    const aura = ctx.createRadialGradient(x, y, h * 0.3, x, y, w * 1.1);
    aura.addColorStop(0, alpha('#a27ad0', 0.12 * pulse));
    aura.addColorStop(1, '#a27ad000');
    ctx.fillStyle = aura;
    ctx.fillRect(x - w * 1.1, y - w * 1.1, w * 2.2, w * 2.2);
    ctx.strokeStyle = alpha('#c2a2df', 0.3 * pulse);
    ctx.fillStyle = alpha('#c2a2df', 0.14 * pulse);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - w, y);
    ctx.quadraticCurveTo(x, y - h * 1.6, x + w, y);
    ctx.quadraticCurveTo(x, y + h * 1.6, x - w, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, h * 0.62, 0, TAU);
    ctx.fill();
    ctx.stroke();
    // Pestañas (tres triángulos) y lágrima.
    for (const dx of [-0.45, 0, 0.45]) {
      ctx.beginPath();
      ctx.moveTo(x + dx * w - w * 0.07, y - h * (dx ? 0.62 : 0.8));
      ctx.lineTo(x + dx * w * 1.2, y - h * 1.3);
      ctx.lineTo(x + dx * w + w * 0.07, y - h * (dx ? 0.62 : 0.8));
      ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(x - w * 0.06, y + h * 0.8);
    ctx.lineTo(x, y + h * 1.7);
    ctx.lineTo(x + w * 0.06, y + h * 0.8);
    ctx.fill();
    ctx.restore();
  },

  shadowFog(fx, ctx, L, f) {
    const t = fx.reduced ? 0 : f.t;
    for (let k = 0; k < 3; k += 1) {
      const y = L.horizon + 6 + k * 16;
      const shift = (t * (14 + k * 8)) % (L.w * 0.5);
      for (let x = -L.w * 0.5 + shift; x < L.w; x += L.w * 0.5) {
        const grad = ctx.createRadialGradient(x + L.w * 0.25, y, 4, x + L.w * 0.25, y, L.w * 0.25);
        grad.addColorStop(0, '#6a4a9a30');
        grad.addColorStop(1, '#6a4a9a00');
        ctx.fillStyle = grad;
        ctx.fillRect(x, y - 30, L.w * 0.5, 60);
      }
    }
  },

  // Sol grande y pálido tras el Coloso, velado por la arena.
  desertSun(fx, ctx, L) {
    const x = L.w * 0.7;
    const y = L.horizon * 0.42;
    const r = L.horizon * 0.22;
    const halo = ctx.createRadialGradient(x, y, r * 0.6, x, y, r * 3.2);
    halo.addColorStop(0, '#ffd9a055');
    halo.addColorStop(1, '#ffd9a000');
    ctx.fillStyle = halo;
    ctx.fillRect(x - r * 3.2, y - r * 3.2, r * 6.4, r * 6.4);
    ctx.fillStyle = '#ffe3b4b0';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  },

  // Ondas de arena sobre el terreno, que brillan con la luz rasante.
  duneRipples(fx, ctx, L, f) {
    const t = fx.reduced ? 0 : f.t;
    ctx.strokeStyle = '#ffd9a81a';
    ctx.lineWidth = 1;
    for (let k = 0; k < 6; k += 1) {
      const y = L.horizon + 8 + k * k * 6;
      ctx.beginPath();
      for (let x = 0; x <= L.w; x += 18) {
        const yy = y + Math.sin(x / (60 + k * 14) + k + t * 0.15) * (2 + k);
        if (x) ctx.lineTo(x, yy);
        else ctx.moveTo(x, yy);
      }
      ctx.stroke();
    }
  },

  // Coloso del Desierto: la gran estatua al fondo, a la derecha.
  colossus(fx, ctx, L) {
    const x = L.w * 0.78;
    const base = L.horizon + 2;
    const s = L.horizon / 180;
    ctx.fillStyle = '#5a3020';
    // Pedestal y cuerpo sentado.
    ctx.fillRect(x - 46 * s, base - 22 * s, 92 * s, 22 * s);
    ctx.beginPath();
    ctx.moveTo(x - 36 * s, base - 22 * s);
    ctx.lineTo(x - 26 * s, base - 92 * s);
    ctx.lineTo(x + 26 * s, base - 92 * s);
    ctx.lineTo(x + 36 * s, base - 22 * s);
    ctx.fill();
    // Brazos y manos abiertas.
    ctx.fillRect(x - 54 * s, base - 64 * s, 30 * s, 10 * s);
    ctx.fillRect(x + 24 * s, base - 64 * s, 30 * s, 10 * s);
    ctx.fillRect(x - 58 * s, base - 72 * s, 10 * s, 18 * s);
    ctx.fillRect(x + 48 * s, base - 72 * s, 10 * s, 18 * s);
    // Cabeza con cuernos de serpiente.
    ctx.beginPath();
    ctx.arc(x, base - 104 * s, 14 * s, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 12 * s, base - 112 * s);
    ctx.quadraticCurveTo(x - 30 * s, base - 128 * s, x - 18 * s, base - 140 * s);
    ctx.lineTo(x - 6 * s, base - 116 * s);
    ctx.moveTo(x + 12 * s, base - 112 * s);
    ctx.quadraticCurveTo(x + 30 * s, base - 128 * s, x + 18 * s, base - 140 * s);
    ctx.lineTo(x + 6 * s, base - 116 * s);
    ctx.fill();
    // Luz del sol en el costado de la estatua.
    ctx.fillStyle = '#c47a4a55';
    ctx.fillRect(x + 22 * s, base - 88 * s, 5 * s, 66 * s);
    ctx.fillRect(x + 48 * s, base - 72 * s, 4 * s, 18 * s);
  },

  // Rayos de luz que giran alrededor del punto de fuga.
  lightRays(fx, ctx, L, f) {
    ctx.save();
    ctx.translate(L.center, L.horizon * 0.62);
    ctx.rotate(fx.reduced ? 0 : f.t * 0.12);
    ctx.globalCompositeOperation = 'lighter';
    const reach = Math.max(L.w, L.h);
    for (let i = 0; i < 16; i += 1) {
      ctx.rotate(TAU / 16);
      ctx.fillStyle = i % 2 ? '#fff6d01a' : '#f0dc9412';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(reach, -reach * 0.07);
      ctx.lineTo(reach, reach * 0.07);
      ctx.fill();
    }
    ctx.restore();
  },

  // Medallón de la Luz: anillo con seis destellos que gira y late al acertar.
  lightSigil(fx, ctx, L, f) {
    const x = L.center;
    const y = L.horizon * 0.62;
    const r = Math.min(L.horizon * 0.42, L.w * 0.2);
    const kick = fx.kick();
    const beat = f.beat === undefined || fx.reduced ? 0 : (1 - f.beat) * 0.12;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = alpha('#fff0b0', 0.16 + beat + kick * 0.25);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.stroke();
    ctx.translate(x, y);
    ctx.rotate(fx.reduced ? 0 : -f.t * 0.2);
    ctx.fillStyle = alpha('#fff6d0', 0.2 + beat + kick * 0.3);
    for (let i = 0; i < 6; i += 1) {
      ctx.rotate(TAU / 6);
      star4(ctx, r, 0, 4 + kick * 3);
    }
    ctx.restore();
  },

  // Cintas de luz suaves, como una aurora.
  aurora(fx, ctx, L, f) {
    const t = fx.reduced ? 0 : f.t;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    [['#8ed1c5', 0.25], ['#c8a8f0', 0.4], ['#a8f0c8', 0.12]].forEach(([color, k], band) => {
      const grad = ctx.createLinearGradient(0, 0, 0, L.horizon);
      grad.addColorStop(0, alpha(color, 0));
      grad.addColorStop(0.5, alpha(color, 0.16));
      grad.addColorStop(1, alpha(color, 0));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, L.horizon * k);
      for (let x = 0; x <= L.w; x += 20) ctx.lineTo(x, L.horizon * k + Math.sin(x / 90 + t * 0.6 + band * 2) * 14);
      for (let x = L.w; x >= 0; x -= 20) ctx.lineTo(x, L.horizon * (k + 0.28) + Math.sin(x / 70 + t * 0.5 + band) * 10);
      ctx.fill();
    });
    ctx.restore();
  },

  // Luz suave que sube del suelo, como un hechizo de curación.
  healingGlow(fx, ctx, L, f) {
    const pulse = fx.reduced ? 0.7 : 0.6 + Math.sin(f.t * 1.1) * 0.25 + fx.kick() * 0.4;
    const grad = ctx.createLinearGradient(0, L.h, 0, L.horizon);
    grad.addColorStop(0, alpha('#a8ead8', 0.1 * pulse));
    grad.addColorStop(1, '#a8ead800');
    ctx.fillStyle = grad;
    ctx.fillRect(0, L.horizon, L.w, L.h - L.horizon);
  },

  // ---------------- Velos sobre todo el escenario ----------------

  lightning(fx, ctx, L, f) {
    if (fx.reduced) return;
    if (!fx.nextBolt) fx.nextBolt = f.t + rand(1.5, 4);
    if (f.t >= fx.nextBolt) {
      fx.nextBolt = f.t + rand(3, 7);
      fx.boltAt = f.t;
      const x = rand(0.3, 0.95) * L.w;
      const points = [[x, 0]];
      let px = x;
      for (let y = 0; y < L.horizon * 0.85; y += rand(10, 22)) {
        px += rand(-14, 14);
        points.push([px, y]);
      }
      fx.bolt = points;
      // Una rama corta que sale de la mitad del rayo.
      const fork = points[Math.floor(points.length / 2)];
      fx.branch = [fork, [fork[0] + rand(14, 26) * (Math.random() < 0.5 ? -1 : 1), fork[1] + rand(18, 30)]];
    }
    const age = f.t - (fx.boltAt ?? -9);
    if (age > 0.6) return;
    const flash = age < 0.08 ? 0.3 : age < 0.14 ? 0.08 : age < 0.2 ? 0.22 : Math.max(0, 0.2 - age * 0.35);
    ctx.fillStyle = alpha('#dbe8ff', flash);
    ctx.fillRect(0, 0, L.w, L.h);
    if (age < 0.25) {
      ctx.strokeStyle = '#f4f8ff';
      ctx.lineWidth = 2;
      ctx.shadowColor = '#bcd6ff';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      fx.bolt.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
      ctx.lineWidth = 1;
      ctx.beginPath();
      fx.branch.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
      ctx.shadowBlur = 0;
    }
  },

  // Llamas en las esquinas inferiores, fuera del sendero.
  flames(fx, ctx, L, f) {
    const t = fx.reduced ? 0 : f.t;
    const edge = Math.max(0, (L.w - L.bottomW) / 2);
    const size = Math.max(26, L.h * 0.07);
    for (const side of [-1, 1]) {
      for (let k = 0; k < 4; k += 1) {
        const x = side < 0 ? edge * 0.3 + k * size * 0.55 : L.w - edge * 0.3 - k * size * 0.55;
        const hgt = size * (1.4 - k * 0.22) * (0.85 + Math.sin(t * 9 + k * 2 + side) * 0.15 + fx.kick() * 0.25);
        flame(ctx, x, L.h + 4, size * 0.7, hgt, t + k, ['#ffcf6a', '#ff5a2a']);
      }
    }
  },

  heat(fx, ctx, L, f) {
    const beat = f.beat === undefined ? 0 : 1 - f.beat;
    const grad = ctx.createLinearGradient(0, L.h, 0, L.h * 0.5);
    grad.addColorStop(0, alpha('#ff5a2a', 0.1 + beat * 0.06));
    grad.addColorStop(1, '#ff5a2a00');
    ctx.fillStyle = grad;
    ctx.fillRect(0, L.h * 0.5, L.w, L.h * 0.5);
  },

  caustics(fx, ctx, L, f) {
    const t = fx.reduced ? 0 : f.t;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = '#9fe0ff0f';
    ctx.lineWidth = 6;
    for (let k = 0; k < 4; k += 1) {
      ctx.beginPath();
      for (let x = 0; x <= L.w; x += 16) {
        const y = L.h * (0.2 + k * 0.2) + Math.sin(x / 70 + t * 1.1 + k * 1.7) * 10;
        if (x) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      }
      ctx.stroke();
    }
    ctx.restore();
  },

  gloom(fx, ctx, L, f) {
    const beat = f.beat === undefined ? 0 : f.beat;
    const grad = ctx.createRadialGradient(L.center, L.h * 0.6, L.h * 0.25, L.center, L.h * 0.6, Math.max(L.w, L.h) * 0.75);
    grad.addColorStop(0, '#05030a00');
    grad.addColorStop(1, alpha('#05030a', 0.5 + beat * 0.08));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, L.w, L.h);
  },

  haze(fx, ctx, L, f) {
    const grad = ctx.createLinearGradient(0, 0, 0, L.h);
    grad.addColorStop(0, '#ffb06a10');
    grad.addColorStop(1, '#ffb06a00');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, L.w, L.h);
  },

  bloom(fx, ctx, L, f) {
    const beat = f.beat === undefined ? 0 : 1 - f.beat;
    const glow = ctx.createRadialGradient(L.center, L.horizon * 0.6, 4, L.center, L.horizon * 0.6, L.w * 0.5);
    glow.addColorStop(0, alpha('#fff6d0', 0.1 + beat * 0.08));
    glow.addColorStop(1, '#fff6d000');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, L.w, L.h);
  },
};

// -------------------------------------------------------------------
// Partículas de ambiente: cuántas nacen por segundo y cómo son.
// -------------------------------------------------------------------
const emitters = {
  sparkles: { rate: 2.2, make: (L) => ({ kind: 'sparkle', x: rand(0, L.w), y: rand(0, L.horizon * 1.1), vx: rand(-4, 4), vy: rand(-6, 2), life: rand(2.5, 4.5), size: rand(2, 4.5), color: '#f6dd8e' }) },
  dust: { rate: 1.2, make: (L) => ({ kind: 'mote', x: rand(0, L.w), y: rand(L.horizon, L.h), vx: rand(6, 16), vy: rand(-4, 2), life: rand(3, 5), size: rand(1, 2.2), color: '#ffd9a0' }) },
  fairies: { rate: 0.45, max: 5, make: (L) => ({ kind: 'fairy', x: rand(0.05, 0.95) * L.w, y: rand(L.horizon * 0.5, L.h * 0.75), vx: rand(-18, 18), vy: rand(-8, 8), life: rand(5, 8), size: rand(3, 4.5), color: Math.random() < 0.7 ? '#d8ffc0' : '#bfe6ff', phase: rand(0, TAU) }) },
  fireflies: { rate: 2, make: (L) => ({ kind: 'mote', x: rand(0, L.w), y: rand(L.horizon * 0.6, L.h), vx: rand(-6, 6), vy: rand(-10, -2), life: rand(2, 4), size: rand(1.2, 2.2), color: '#c8f08a', blink: true, phase: rand(0, TAU) }) },
  sunMotes: { rate: 1.5, make: (L) => ({ kind: 'mote', x: rand(0, L.w), y: rand(L.horizon, L.h), vx: rand(-4, 4), vy: rand(-14, -4), life: rand(3, 5), size: rand(1, 2), color: '#ffe39a' }) },
  splashes: { rate: 14, max: 30, make: (L) => ({ kind: 'splash', x: rand(0, L.w), y: rand(L.horizon + 10, L.h), vx: 0, vy: 0, life: 0.35, size: rand(2, 4.5), color: '#c6dcf0' }) },
  rain: { rate: 70, max: 160, make: (L) => ({ kind: 'drop', x: rand(-0.1, 1.1) * L.w, y: rand(-40, L.h * 0.4), vx: -120, vy: rand(700, 900), life: 1.2, size: rand(10, 18), color: '#a9c4e0' }) },
  timeMotes: { rate: 2, make: (L) => ({ kind: 'mote', x: rand(0, L.w), y: rand(L.horizon * 0.8, L.h), vx: rand(-3, 3), vy: rand(-18, -8), life: rand(3, 6), size: rand(1.2, 2.4), color: Math.random() < 0.5 ? '#c9d8ff' : '#e9dcff' }) },
  leaves: { rate: 1.6, max: 18, make: (L) => ({ kind: 'leaf', x: rand(-0.05, 1) * L.w, y: -10, vx: rand(10, 30), vy: rand(28, 48), life: rand(6, 9), size: rand(4, 7), color: Math.random() < 0.5 ? '#5f9a3e' : '#8cbf5a', phase: rand(0, TAU) }) },
  smoke: { rate: 1.6, max: 12, make: (L, fx) => {
    const c = fx.crater || { x: L.w * 0.24, y: L.horizon * 0.18, h: L.horizon * 0.82 };
    return { kind: 'smoke', x: c.x + rand(-0.06, 0.06) * c.h, y: c.y - c.h * 0.05, vx: rand(4, 12), vy: rand(-14, -8), life: rand(4, 6), size: c.h * rand(0.05, 0.08), color: '#5a4440' };
  } },
  embers: { rate: 9, max: 60, make: (L) => ({ kind: 'ember', x: rand(0, L.w), y: L.h + 6, vx: rand(-14, 14), vy: rand(-90, -40), life: rand(2, 4), size: rand(1.2, 3), color: Math.random() < 0.6 ? '#ffb347' : '#ff6a3a', phase: rand(0, TAU) }) },
  bubbles: { rate: 4, max: 40, make: (L) => ({ kind: 'bubble', x: rand(0, L.w), y: L.h + 6, vx: 0, vy: rand(-60, -30), life: rand(4, 7), size: rand(2, 5.5), color: '#d6f2ff', phase: rand(0, TAU) }) },
  wisps: { rate: 0.9, max: 10, make: (L) => ({ kind: 'wisp', x: rand(0.03, 0.97) * L.w, y: rand(L.horizon, L.h), vx: rand(-6, 6), vy: rand(-16, -8), life: rand(3, 5), size: rand(4, 7), color: '#a27ad0', phase: rand(0, TAU) }) },
  sand: { rate: 22, max: 90, make: (L) => ({ kind: 'streak', x: -20, y: rand(L.horizon * 0.6, L.h), vx: rand(220, 380), vy: rand(-6, 10), life: rand(2.5, 4), size: rand(6, 14), color: '#ffd9a8' }) },
  lightMotes: { rate: 4, make: (L) => ({ kind: 'sparkle', x: rand(0, L.w), y: rand(L.horizon, L.h), vx: rand(-4, 4), vy: rand(-30, -12), life: rand(2.5, 4), size: rand(1.5, 3.5), color: '#fff6d0' }) },
  hearts: { rate: 0.7, max: 8, make: (L) => ({ kind: 'heart', x: Math.random() < 0.5 ? rand(0.02, 0.22) * L.w : rand(0.78, 0.98) * L.w, y: L.h + 10, vx: rand(-4, 4), vy: rand(-36, -22), life: rand(4, 6), size: rand(1.6, 2.4), color: '#ff6a7a', phase: rand(0, TAU) }) },
  healMotes: { rate: 2, make: (L) => ({ kind: 'mote', x: rand(0, L.w), y: rand(L.horizon, L.h), vx: rand(-3, 3), vy: rand(-20, -10), life: rand(3, 5), size: rand(1.2, 2.4), color: '#c8fff0' }) },
};

function drawParticle(ctx, p, t) {
  const age = (t - p.born) / p.life;
  const fade = Math.min(1, age * 5, (1 - age) * 3);
  if (fade <= 0) return;
  switch (p.kind) {
    case 'sparkle': {
      ctx.fillStyle = alpha(p.color, fade * (0.55 + 0.45 * Math.sin(t * 6 + p.x)));
      star4(ctx, p.x, p.y, p.size);
      break;
    }
    case 'mote': {
      const blink = p.blink ? 0.5 + 0.5 * Math.sin(t * 5 + p.phase) : 1;
      ctx.fillStyle = alpha(p.color, fade * 0.7 * blink);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, TAU);
      ctx.fill();
      break;
    }
    case 'puff': {
      ctx.fillStyle = alpha('#d8b88a', fade * 0.4);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (1 + age), 0, TAU);
      ctx.fill();
      break;
    }
    case 'fairy': {
      // Estela de polvo de hada.
      for (let k = 1; k <= 3; k += 1) {
        ctx.fillStyle = alpha(p.color, fade * 0.18 / k);
        ctx.beginPath();
        ctx.arc(p.x - p.vx * 0.06 * k, p.y - p.vy * 0.06 * k, p.size * (0.7 - k * 0.12), 0, TAU);
        ctx.fill();
      }
      const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * 4);
      glow.addColorStop(0, alpha(p.color, 0.8 * fade));
      glow.addColorStop(1, alpha(p.color, 0));
      ctx.fillStyle = glow;
      ctx.fillRect(p.x - p.size * 4, p.y - p.size * 4, p.size * 8, p.size * 8);
      // Alas que aletean.
      const flap = Math.abs(Math.sin(t * 22 + p.phase));
      ctx.fillStyle = alpha('#ffffff', 0.55 * fade);
      ctx.beginPath();
      ctx.ellipse(p.x - p.size, p.y - p.size * 0.4, p.size * 0.9, p.size * 0.5 * flap + 0.3, -0.5, 0, TAU);
      ctx.ellipse(p.x + p.size, p.y - p.size * 0.4, p.size * 0.9, p.size * 0.5 * flap + 0.3, 0.5, 0, TAU);
      ctx.fill();
      ctx.fillStyle = alpha('#ffffff', fade);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * 0.5, 0, TAU);
      ctx.fill();
      break;
    }
    case 'drop': {
      ctx.strokeStyle = alpha(p.color, 0.42);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + p.vx * 0.02, p.y - p.size);
      ctx.stroke();
      break;
    }
    case 'leaf': {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(t * 2 + p.phase);
      ctx.fillStyle = alpha(p.color, fade * 0.8);
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.45 * Math.abs(Math.cos(t * 3 + p.phase)) + 0.6, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
      break;
    }
    case 'ember': {
      ctx.fillStyle = alpha(p.color, fade * (0.6 + 0.4 * Math.sin(t * 12 + p.phase)));
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      break;
    }
    case 'bubble': {
      ctx.strokeStyle = alpha(p.color, fade * 0.55);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, TAU);
      ctx.stroke();
      ctx.fillStyle = alpha('#ffffff', fade * 0.5);
      ctx.fillRect(p.x - p.size * 0.45, p.y - p.size * 0.5, Math.max(1, p.size * 0.3), Math.max(1, p.size * 0.3));
      break;
    }
    case 'wisp': {
      const flick = 0.8 + 0.2 * Math.sin(t * 14 + p.phase);
      flame(ctx, p.x, p.y, p.size * 1.6, p.size * 3.6 * flick, t + p.phase, ['#d8b8ff', '#6a3aa0']);
      ctx.globalAlpha = 1;
      break;
    }
    case 'streak': {
      ctx.strokeStyle = alpha(p.color, fade * 0.3);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.size, p.y - p.vy * 0.03);
      ctx.stroke();
      break;
    }
    case 'heart': {
      const halo = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * 7);
      halo.addColorStop(0, alpha('#ff9aa8', fade * 0.25));
      halo.addColorStop(1, '#ff9aa800');
      ctx.fillStyle = halo;
      ctx.fillRect(p.x - p.size * 7, p.y - p.size * 7, p.size * 14, p.size * 14);
      ctx.globalAlpha = fade * 0.75;
      pixelHeart(ctx, p.x, p.y, p.size, p.color);
      ctx.globalAlpha = 1;
      break;
    }
    case 'splash': {
      // Salpicadura: un arco que se abre y se desvanece.
      ctx.strokeStyle = alpha(p.color, (1 - age) * 0.45);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.size * (0.6 + age * 1.6), p.size * (0.25 + age * 0.5), 0, Math.PI, TAU);
      ctx.stroke();
      break;
    }
    case 'smoke': {
      ctx.fillStyle = alpha(p.color, fade * 0.35);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (1 + age * 1.8), 0, TAU);
      ctx.fill();
      break;
    }
    case 'burst': {
      // Chispa con un pequeño halo, más legible sobre fondos claros.
      ctx.fillStyle = alpha(p.color, fade * 0.25);
      ctx.fillRect(p.x - p.size, p.y - p.size, p.size * 2, p.size * 2);
      ctx.fillStyle = alpha(p.color, fade);
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      break;
    }
    default:
  }
}

// -------------------------------------------------------------------
// Estado de la escena activa
// -------------------------------------------------------------------
class SceneFx {
  constructor({ reducedMotion = false } = {}) {
    this.reduced = reducedMotion;
    this.set(null);
  }

  /** Cambia de escena (o vuelve a la de serie con `null`). */
  set(songId) {
    this.id = songId;
    this.scene = sceneFor(songId);
    this.particles = [];
    this.debt = {};
    this.lastT = null;
    // Estado propio de los efectos (relámpagos, Epona…). Se conservan los
    // fotogramas del caballo, que solo se generan una vez.
    const horseFrames = this.horseFrames;
    for (const key of Object.keys(this)) {
      if (!['reduced', 'id', 'scene', 'particles', 'debt', 'lastT'].includes(key)) delete this[key];
    }
    this.horseFrames = horseFrames;
  }

  get palette() {
    return this.scene.palette;
  }

  /** Impulso del último acierto: 1 justo al acertar y se apaga en 0,4 s. */
  kick() {
    if (this.reduced || this.lastHit === undefined) return 0;
    return Math.max(0, 1 - ((this.t ?? 0) - this.lastHit) / 0.4);
  }

  spawn(particle) {
    this.particles.push({ born: this.t ?? 0, ...particle });
  }

  /** Avanza las partículas. `now` en ms de performance.now(). */
  step(L, view) {
    const t = view.now / 1000;
    const dt = this.lastT === null ? 0 : Math.min(0.05, Math.max(0, t - this.lastT));
    this.lastT = t;
    this.t = t;
    let beat;
    if (view.beatMs) beat = ((((view.songTime - view.gridOriginMs) / view.beatMs) % 1) + 1) % 1;
    this.frame = { t, dt, beat, progress: view.progress ?? 0 };
    if (this.reduced) {
      this.particles = this.particles.filter((p) => p.kind === 'burst' && t - p.born < p.life);
    } else {
      for (const name of this.scene.ambient || []) {
        const emitter = emitters[name];
        const count = this.particles.reduce((n, p) => n + (p.emitter === name), 0);
        this.debt[name] = (this.debt[name] || 0) + emitter.rate * dt;
        while (this.debt[name] >= 1) {
          this.debt[name] -= 1;
          if (count < (emitter.max ?? 30)) this.spawn({ ...emitter.make(L, this), emitter: name, born: t });
        }
      }
    }
    for (const p of this.particles) {
      p.x += p.vx * dt + (p.kind === 'fairy' || p.kind === 'wisp' || p.kind === 'leaf' ? Math.sin(t * 2 + p.phase) * 18 * dt : 0);
      p.y += p.vy * dt;
      if (p.kind === 'burst') p.vy += 160 * dt;
    }
    this.particles = this.particles.filter((p) => t - p.born < p.life && p.y < L.h + 40 && p.x > -60 && p.x < L.w + 60);
  }

  drawLayer(group, ctx, L) {
    const names = this.scene[group];
    if (!names) return;
    for (const name of names) {
      ctx.save();
      layers[name](this, ctx, L, this.frame);
      ctx.restore();
    }
  }

  drawAmbient(ctx) {
    const t = this.frame?.t ?? 0;
    ctx.save();
    for (const p of this.particles) if (p.kind !== 'burst' && p.kind !== 'puff') drawParticle(ctx, p, t);
    ctx.restore();
  }

  /** Polvo de Epona y chispas temáticas: se dibujan sobre el decorado. */
  drawGroundParticles(ctx) {
    const t = this.frame?.t ?? 0;
    for (const p of this.particles) if (p.kind === 'puff') drawParticle(ctx, p, t);
  }

  drawBursts(ctx) {
    const t = this.frame?.t ?? 0;
    for (const p of this.particles) if (p.kind === 'burst') drawParticle(ctx, p, t);
  }

  /** Chispas con los colores del escenario al acertar una gema. */
  burst(x, y, strength) {
    const colors = this.scene.burst;
    if (!colors) return;
    if (strength >= 0.6) this.lastHit = this.t ?? 0;
    const count = this.reduced ? 0 : Math.round(4 + strength * 6);
    for (let i = 0; i < count; i += 1) {
      const angle = -Math.PI / 2 + rand(-1, 1) * 0.9;
      const speed = rand(60, 150);
      this.particles.push({
        kind: 'burst', x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        size: rand(2, 3.5), color: colors[i % colors.length], born: this.t ?? 0, life: rand(0.5, 0.8),
      });
    }
  }
}

  Ocarina.rhythmScenes = { scenes, sceneFor, SceneFx };
})();

// =====================================================================
// keymap.js
// =====================================================================
(() => {
  'use strict';
  const Ocarina = window.Ocarina || (window.Ocarina = {});

/*
 * Distribución del teclado, compartida por todos los modos.
 *
 * Los cinco botones de la ocarina (L, R, X, Y, A = Re, Fa, La, Si, Re agudo)
 * se pueden tocar con varias distribuciones. Se usa `event.code`, que indica
 * la posición física de la tecla, así funciona igual con cualquier idioma de
 * teclado. La elección se guarda en el navegador y se avisa con el evento
 * `ocarina-keymap` para que cada pantalla actualice sus etiquetas.
 */
const layouts = [
  { id: 'asdfg', label: 'A S D F G', detail: 'una mano, fila central', codes: ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG'] },
  { id: 'dfjkl', label: 'D F · J K L', detail: 'dos manos', codes: ['KeyD', 'KeyF', 'KeyJ', 'KeyK', 'KeyL'] },
  { id: 'ocarina', label: 'L R X Y A', detail: 'como los botones de la placa', codes: ['KeyL', 'KeyR', 'KeyX', 'KeyY', 'KeyA'] },
  { id: 'n64', label: 'A ↓ → ← ↑', detail: 'como el mando de N64', codes: ['KeyA', 'ArrowDown', 'ArrowRight', 'ArrowLeft', 'ArrowUp'], keys: ['A', '↓', '→', '←', '↑'] },
];

const STORAGE_KEY = 'ocarina-keymap-v1';
const DEFAULT_ID = 'asdfg';

function readId() {
  try { return localStorage.getItem(STORAGE_KEY) || DEFAULT_ID; } catch { return DEFAULT_ID; }
}

let current = layouts.find((layout) => layout.id === readId()) || layouts[0];

function currentLayout() {
  return current;
}

function setLayout(id) {
  const next = layouts.find((layout) => layout.id === id);
  if (!next || next === current) return;
  current = next;
  try { localStorage.setItem(STORAGE_KEY, id); } catch { /* Solo durante esta sesión. */ }
  window.dispatchEvent(new CustomEvent('ocarina-keymap', { detail: { layout: current } }));
}

/** Carril (0 a 4) de una pulsación de teclado, o -1 si no es una tecla de nota. */
function laneForEvent(event) {
  return current.codes.indexOf(event.code);
}

/** Letra de la tecla de un carril en la distribución actual ("A", "S"…). */
function keyLabel(lane) {
  return current.keys?.[lane] ?? current.codes[lane]?.replace('Key', '') ?? '';
}

/**
 * Rellena un <select> con las distribuciones y lo mantiene sincronizado.
 * Con `compact` solo muestra las letras (para la barra superior).
 */
function bindLayoutSelect(select, { compact = false } = {}) {
  select.replaceChildren(...layouts.map((layout) => {
    const option = document.createElement('option');
    option.value = layout.id;
    option.textContent = compact ? layout.label : `${layout.label} · ${layout.detail}`;
    option.title = layout.detail;
    return option;
  }));
  select.value = current.id;
  select.addEventListener('change', () => setLayout(select.value));
  window.addEventListener('ocarina-keymap', () => { select.value = current.id; });
}

/**
 * Etiqueta de un carril para gemas, círculos y frases del Sendero: con un mando
 * conectado, su botón (LB, L1, △…); si no, la tecla de la distribución actual.
 * index.html publica el mando en Ocarina.gamepadState y avisa con 'ocarina-gamepad'.
 */
function laneLabel(lane) {
  const pad = window.Ocarina?.gamepadState;
  return (pad?.connected && pad.glyphs?.[lane]) || keyLabel(lane);
}

/** Dibuja una etiqueta en el lienzo ajustando el tamaño a su longitud (A, LB, B12…). */
function fillLabel(ctx, text, x, y, size, weight) {
  const shape = /^[✕○☐△]$/.test(text);
  const scale = shape ? 1.15 : text.length >= 3 ? 0.56 : text.length === 2 ? 0.74 : 1;
  ctx.font = `${weight} ${size * scale}px system-ui, sans-serif`;
  ctx.fillText(text, x, y);
}

  Ocarina.keymap = { layouts, currentLayout, setLayout, laneForEvent, keyLabel, laneLabel, fillLabel, bindLayoutSelect };
})();

// =====================================================================
// ocarina-voice.js
// =====================================================================
(() => {
  'use strict';
  const Ocarina = window.Ocarina || (window.Ocarina = {});

/*
 * Voz de ocarina sintetizada con Web Audio (sin muestras ni dependencias).
 *
 * Una ocarina es casi un seno puro; lo que la hace reconocible es:
 *   - un ataque suave con un pequeño "chiff" de aire al empezar,
 *   - una leve subida de afinación hasta la nota (el soplo se estabiliza),
 *   - el siseo del aire filtrado alrededor de la nota,
 *   - un vibrato que aparece poco a poco en las notas largas,
 *   - y la sala: una reverberación corta, como en un templo.
 *
 * Lo usan el modo Música, Pierre y el desafío (app.js) y el Sendero de las
 * melodías (js/rhythm-audio.js), así todo suena igual.
 */
const resources = new WeakMap();

function shared(ctx) {
  let found = resources.get(ctx);
  if (found) return found;
  // Fundamental con armónicos muy débiles (2.º, 3.º y 4.º).
  const wave = ctx.createPeriodicWave(
    new Float32Array([0, 0, 0, 0, 0]),
    new Float32Array([0, 1, 0.1, 0.045, 0.012]),
  );
  // Ruido para el aire (2 s en bucle).
  const length = Math.floor(ctx.sampleRate * 2);
  const noise = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
  found = { wave, noise };
  resources.set(ctx, found);
  return found;
}

/** Reverberación sencilla: respuesta al impulso generada con ruido que decae. */
function createReverb(ctx, seconds = 2.1) {
  const convolver = ctx.createConvolver();
  const rate = ctx.sampleRate;
  const length = Math.floor(rate * seconds);
  const impulse = ctx.createBuffer(2, length, rate);
  for (let channel = 0; channel < 2; channel += 1) {
    const data = impulse.getChannelData(channel);
    for (let i = 0; i < length; i += 1) {
      const fadeIn = Math.min(1, i / (rate * 0.015));
      data[i] = (Math.random() * 2 - 1) * fadeIn * (1 - i / length) ** 3.4;
    }
  }
  convolver.buffer = impulse;
  return convolver;
}

/**
 * Cadena de salida lista para usar: compresor suave + reverberación.
 * Devuelve el nodo de entrada al que conectar las voces.
 */
function createOcarinaOutput(ctx, { wet = 0.3 } = {}) {
  const input = ctx.createGain();
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -14;
  compressor.ratio.value = 3;
  const reverb = createReverb(ctx);
  const send = ctx.createGain();
  send.gain.value = wet;
  input.connect(compressor);
  input.connect(send).connect(reverb).connect(compressor);
  compressor.connect(ctx.destination);
  return input;
}

/**
 * Toca una nota de ocarina.
 * @param {AudioContext} ctx
 * @param {AudioNode} destination
 * @param {number} freq          frecuencia que debe sonar (Hz)
 * @param {object} options
 *   at        instante de inicio (s del AudioContext)
 *   duration  segundos que dura; null = sostenida hasta release()
 *   peak      volumen máximo (0–1)
 *   breath    cantidad de aire (0–1.5)
 * @returns {{ release(when?: number): void, end: number, source: OscillatorNode }}
 */
function playOcarina(ctx, destination, freq, {
  at = ctx.currentTime, duration = null, peak = 0.3, breath = 1, maxSeconds = 8,
} = {}) {
  const { wave, noise } = shared(ctx);
  const out = ctx.createGain();
  const color = ctx.createBiquadFilter();
  color.type = 'lowpass';
  color.frequency.value = Math.min(freq * 5, 9500);
  color.Q.value = 0.4;
  out.connect(color).connect(destination);

  // Cuerpo del sonido, con una ligera subida de afinación al atacar.
  const tone = ctx.createOscillator();
  tone.setPeriodicWave(wave);
  tone.frequency.setValueAtTime(freq * 0.975, at);
  tone.frequency.exponentialRampToValueAtTime(freq, at + 0.05);
  tone.connect(out);

  // Vibrato que entra despacio.
  const lfo = ctx.createOscillator();
  const depth = ctx.createGain();
  lfo.frequency.value = 5.1;
  depth.gain.setValueAtTime(0, at);
  depth.gain.setValueAtTime(0, at + 0.22);
  depth.gain.linearRampToValueAtTime(freq * 0.0055, at + 0.65);
  lfo.connect(depth).connect(tone.frequency);

  // Aire: siseo continuo alrededor de la nota y un golpe breve al empezar.
  const air = ctx.createBufferSource();
  air.buffer = noise;
  air.loop = true;
  const hiss = ctx.createBiquadFilter();
  hiss.type = 'bandpass';
  hiss.frequency.value = freq;
  hiss.Q.value = 3.5;
  const hissGain = ctx.createGain();
  hissGain.gain.value = 0.2 * breath;
  air.connect(hiss).connect(hissGain).connect(out);
  const chiff = ctx.createBiquadFilter();
  chiff.type = 'highpass';
  chiff.frequency.value = 2200;
  const chiffGain = ctx.createGain();
  chiffGain.gain.setValueAtTime(0.0001, at);
  chiffGain.gain.linearRampToValueAtTime(0.32 * breath, at + 0.004);
  chiffGain.gain.exponentialRampToValueAtTime(0.0001, at + 0.07);
  air.connect(chiff).connect(chiffGain).connect(out);

  // Envolvente: ataque suave y ligera bajada a un sostenido estable.
  const gain = out.gain;
  gain.setValueAtTime(0.0001, at);
  gain.linearRampToValueAtTime(peak, at + 0.035);
  gain.setTargetAtTime(peak * 0.78, at + 0.035, 0.14);

  const sources = [tone, lfo, air];
  let end = at + (duration ?? maxSeconds);
  if (duration !== null) gain.setTargetAtTime(0.0001, end, 0.05);
  for (const source of sources) {
    source.start(at);
    source.stop(end + 0.4);
  }
  tone.onended = () => out.disconnect();

  return {
    source: tone,
    get end() { return end; },
    /** Suelta la nota con un final breve (por defecto, ahora mismo). */
    release(when = ctx.currentTime) {
      const time = Math.max(when, at);
      if (time >= end) return;
      end = time;
      if (gain.cancelAndHoldAtTime) gain.cancelAndHoldAtTime(time);
      else gain.cancelScheduledValues(time);
      gain.setTargetAtTime(0.0001, time, 0.04);
      for (const source of sources) {
        try { source.stop(time + 0.35); } catch { /* Ya se detuvo. */ }
      }
    },
  };
}

  Ocarina.ocarinaVoice = { createReverb, createOcarinaOutput, playOcarina };
})();

// =====================================================================
// hero-sprite.js
// =====================================================================
(() => {
  'use strict';
  const Ocarina = window.Ocarina || (window.Ocarina = {});

/*
 * Héroe en pixel art (32 × 40) dibujado como SVG en línea: sin imágenes
 * remotas ni dependencias. Cada carácter del mapa es un píxel; el punto
 * es transparente. Para retocarlo, edita HERO_PIXELS manteniendo 32 columnas.
 *
 * Tiene dos fotogramas: reposo (ojos abiertos) y "tocando" (ojos cerrados),
 * que se alternan con la clase CSS `.performing` del contenedor.
 *
 * Túnicas: como en Ocarina of Time, la Goron es roja (resiste el calor) y la
 * Zora azul (permite respirar bajo el agua). Cambian a la vez la túnica y el
 * gorro, que son de la misma tela.
 */
const PALETTE = {
  K: '#17211a', // contorno
  G: '#4a9a3f', g: '#2f6b33', h: '#86c95e', // gorro y túnica
  Y: '#f0c95a', y: '#c39a35',               // pelo
  S: '#f4cf9c', s: '#d9a170', R: '#ec9c80', // piel, sombra y mejillas
  W: '#fffbe8', E: '#2b4f93',               // ojos
  O: '#5f8fd6', o: '#b8d6ff', Q: '#3a5c9c', // ocarina
  U: '#ece3c6', u: '#c4b892',               // camisa y mallas
  B: '#7a5230', b: '#edc47a',               // cinturón y hebilla
  T: '#8a5a34',                             // botas
};

/** Colores de la túnica y el gorro (G, g, h) según el traje. */
const TUNICS = {
  kokiri: { label: 'Túnica Kokiri' },
  goron: { label: 'Túnica Goron', G: '#c8402e', g: '#83221a', h: '#f07a5a' },
  zora: { label: 'Túnica Zora', G: '#3c70d0', g: '#22408c', h: '#80b2f2' },
};
const HERO_PIXELS = [
  '...................KK...........',
  '................KKKGGK..........',
  '............KKKKGGGGGK..........',
  '..........KKGGGGGGGGKK..........',
  '.........KGGhhGGGGGGGGK.........',
  '........KGGhhGGGGGGGGGGK........',
  '........KGhhGGGGGGGGGGGK........',
  '.......KGGhGGGGGGGGGGGGGK.......',
  '.......KGGGGGGGGGGGGGGGGK.......',
  '......KgGGGGGGGGGGGGGGGGgK......',
  '......KYYYYYYYYYYYYYYYYYYK......',
  '.K...KYYyYYYYyYYYYyYYYYyYYK...K.',
  '.KK..KYyyYYyyYYyyYYyyYYyyYK..KK.',
  '.KSK.KYySyYySyySSyySyYySyYK.KSK.',
  '..KSKKYySSySSSSSSSSSSySSyYKKSK..',
  '..KsSSSYSSSSSSSSSSSSSSSSYSSSsK..',
  '...KsSSYSSKKKSSSSSSKKKSSYSSsK...',
  '....KKSYSSWEESSSSSSEEWSSYSKK....',
  '.....KsYSSWEESSSSSSEEWSSYsK.....',
  '.....KsYSRRSSSSSSSSSSRRSYsK.....',
  '......KsSSSSSSSSSSSSSSSSsK......',
  '.......KKsSSSKKOOKKSSSsKK.......',
  '.....KKSKKKKKOOOOOOKKKKKSKK.....',
  '....KGKSSSSOOooOOOOOOSSSSKGK....',
  '....KGGKSSSSQQQQQQQQSSSSKGGK....',
  '...KGGGGKKKKKKKKKKKKKKKKGGGGK...',
  '...KgGGGGGGGKUUGGUUKGGGGGGGgK...',
  '....KgGGGGGGGKUGGUKGGGGGGGgK....',
  '.....KKgGGGGGGKGGKGGGGGGgKK.....',
  '......KgGGGGGGGGGGGGGGGGgK......',
  '......KBBBBBBBbbbbBBBBBBBK......',
  '......KGGGGGGGGGGGGGGGGGGK......',
  '.....KGGGGGGGGGGGGGGGGGGGGK.....',
  '.....KgGGGGgGGGGGGGGgGGGGgK.....',
  '....KggGGGgGGGGGGGGGGgGGGggK....',
  '....KKKKUUUUKK....KKUUUUKKKK....',
  '........KUUuK......KuUUK........',
  '........KTTTK......KTTTK........',
  '.......KTTTTK......KTTTTK.......',
  '.......KKKKKK......KKKKKK.......',
];

/** Ojos cerrados (fotograma "tocando"): filas 16–18, columnas 10–12 y 19–21. */
const CLOSED_EYES = ['SKS', 'KSK', 'SSS'];

/** Convierte filas de caracteres en un trazado SVG por color (rectángulos por tramos). */
function pathsFor(rows, originX = 0, originY = 0, tunic = null) {
  const byColor = new Map();
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const char = row[x];
      let end = x + 1;
      while (end < row.length && row[end] === char) end += 1;
      if (char !== '.') {
        const d = `M${originX + x} ${originY + y}h${end - x}v1h${x - end}z`;
        const color = (tunic && tunic[char]) || PALETTE[char];
        byColor.set(color, (byColor.get(color) || '') + d);
      }
      x = end;
    }
  });
  return [...byColor].map(([color, d]) => `<path fill="${color}" d="${d}"/>`).join('');
}

/** Crea el SVG del héroe. Es decorativo: el texto alternativo lo da el contenedor. */
function createHeroSvg(tunicId = 'kokiri') {
  const tunic = TUNICS[tunicId] && tunicId !== 'kokiri' ? TUNICS[tunicId] : null;
  const closedRows = CLOSED_EYES.map((pattern) => `${pattern}......${pattern}`);
  const template = document.createElement('template');
  template.innerHTML = `
    <svg class="pixel-hero" viewBox="0 0 32 40" width="32" height="40" aria-hidden="true" focusable="false" shape-rendering="crispEdges">
      <g class="hero-body">${pathsFor(HERO_PIXELS, 0, 0, tunic)}</g>
      <g class="hero-eyes-closed">${pathsFor(closedRows, 10, 16)}</g>
    </svg>`;
  return template.content.firstElementChild;
}

/** Sustituye el contenido de `container` por el héroe con la túnica indicada. */
function mountHero(container, tunicId = 'kokiri') {
  if (container.dataset.tunic === tunicId) return;
  container.dataset.tunic = tunicId;
  container.replaceChildren(createHeroSvg(tunicId));
}

  Ocarina.heroSprite = { TUNICS, createHeroSvg, mountHero };
})();

// =====================================================================
// rhythm-clock.js
// =====================================================================
(() => {
  'use strict';
  const Ocarina = window.Ocarina || (window.Ocarina = {});

/*
 * Reloj musical del Sendero de las melodías.
 *
 * Es la ÚNICA referencia de tiempo de la partida: el movimiento de las gemas,
 * la ventana de acierto, la cuenta atrás y la programación del acompañamiento
 * se calculan a partir de `songTime()`.
 *
 * El reloj avanza con una "base de tiempo" en segundos que le proporciona el
 * motor de audio: el instante del AudioContext que se está oyendo ahora mismo
 * (ya descontada la latencia de salida). Así, una gema llega a la línea dorada
 * justo cuando suena su compás, y el audio se programa en ese mismo eje.
 */
class SongClock {
  /** @param {(perfMs?: number) => number} timebase segundos "oídos" para un instante de performance.now(). */
  constructor(timebase) {
    this.timebase = timebase;
    this.reset();
  }

  reset() {
    this.anchorBase = 0;     // base de tiempo (s) en la que el reloj marca anchorSong
    this.anchorSong = 0;     // tiempo de canción (ms) en el ancla
    this.frozenSong = null;  // tiempo congelado durante la pausa
    this.waitAnchor = false; // tras reanudar, el reloj espera parado hasta el ancla
    this.started = false;
  }

  /** Arranca el reloj ya en marcha en `songMs` (puede ser negativo: preparación). */
  start(songMs) {
    this.anchorBase = this.timebase();
    this.anchorSong = songMs;
    this.frozenSong = null;
    this.waitAnchor = false;
    this.started = true;
  }

  /** Congela el tiempo de canción. */
  pause(perfMs) {
    if (!this.started || this.frozenSong !== null) return;
    this.frozenSong = this.songTime(perfMs);
  }

  /**
   * Reanuda tras `delaySec` segundos: hasta entonces el reloj sigue parado
   * (cuenta atrás de reanudación) y después continúa desde donde se pausó.
   */
  resumeAfter(delaySec) {
    if (this.frozenSong === null) return;
    this.anchorBase = this.timebase() + delaySec;
    this.anchorSong = this.frozenSong;
    this.frozenSong = null;
    this.waitAnchor = true;
  }

  get paused() {
    return this.frozenSong !== null;
  }

  /** Tiempo de canción (ms) en el instante `perfMs` de performance.now(). */
  songTime(perfMs = performance.now()) {
    if (!this.started) return 0;
    if (this.frozenSong !== null) return this.frozenSong;
    const base = this.timebase(perfMs);
    if (this.waitAnchor && base < this.anchorBase) return this.anchorSong;
    return this.anchorSong + (base - this.anchorBase) * 1000;
  }

  /** Milisegundos que faltan para que el reloj vuelva a avanzar tras reanudar. */
  msUntilRunning(perfMs = performance.now()) {
    if (!this.waitAnchor || this.frozenSong !== null) return 0;
    return Math.max(0, (this.anchorBase - this.timebase(perfMs)) * 1000);
  }

  /** Instante de la base de tiempo (s) en el que sonará `songMs`. Sirve para programar audio. */
  baseTimeFor(songMs) {
    return this.anchorBase + (songMs - this.anchorSong) / 1000;
  }
}

  Ocarina.rhythmClock = { SongClock };
})();

// =====================================================================
// rhythm-scoring.js
// =====================================================================
(() => {
  'use strict';
  const Ocarina = window.Ocarina || (window.Ocarina = {});

/*
 * Valoraciones, puntuación, récords y ajustes guardados del minijuego.
 * No sabe nada del dibujo ni del audio: solo aplica las reglas.
 */

/** Ventanas de acierto (ms de desfase máximo) de mayor a menor precisión. */
const GRADES = [
  { id: 'perfect', label: '¡Perfecto!', window: 50, points: 1000, weight: 1 },
  { id: 'great', label: '¡Muy bien!', window: 100, points: 650, weight: 0.65 },
  { id: 'good', label: 'A tiempo', window: 160, points: 300, weight: 0.3 },
];
const HIT_WINDOW_MS = GRADES.at(-1).window;
const HOLD_BONUS = 500;

/** Valoración para un desfase (positivo = tarde, negativo = pronto). */
function gradeFor(offsetMs) {
  const distance = Math.abs(offsetMs);
  return GRADES.find((grade) => distance <= grade.window) || null;
}

/** Margen al soltar una estela antes de tiempo sin romperla. */
function holdTolerance(holdMs) {
  return Math.max(110, holdMs * 0.15);
}

/** Lleva la cuenta de una partida. En práctica valora pero no puntúa. */
class Scorekeeper {
  constructor(practice) {
    this.practice = practice;
    this.score = 0;
    this.combo = 0;
    this.bestCombo = 0;
    this.judged = 0;
    this.accuracyPoints = 0;
    this.counts = { perfect: 0, great: 0, good: 0, miss: 0, holds: 0, brokenHolds: 0 };
  }

  hit(grade) {
    this.counts[grade.id] += 1;
    this.judged += 1;
    this.accuracyPoints += grade.weight;
    this.combo += 1;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    if (!this.practice) this.score += grade.points + Math.min(this.combo, 50) * 12;
  }

  miss() {
    this.counts.miss += 1;
    this.judged += 1;
    this.combo = 0;
  }

  holdComplete() {
    this.counts.holds += 1;
    if (!this.practice) this.score += HOLD_BONUS;
  }

  holdBroken() {
    this.counts.brokenHolds += 1;
    this.combo = 0;
  }

  /** Precisión en porcentaje (100 % antes de valorar ninguna nota). */
  get accuracy() {
    return this.judged ? Math.min(100, Math.round(this.accuracyPoints / this.judged * 100)) : 100;
  }
}

// ---------------------------------------------------------------
// Persistencia en el navegador. Se mantiene la clave de la v2 para
// conservar los récords ya guardados.
// ---------------------------------------------------------------
const RECORDS_KEY = 'ocarina-rhythm-records-v2';
const SETTINGS_KEY = 'ocarina-rhythm-settings-v2';

function readJson(key) {
  try {
    return JSON.parse(localStorage.getItem(key)) || {};
  } catch {
    return {};
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

const records = {
  get(songId, difficulty) {
    return readJson(RECORDS_KEY)[`${songId}:${difficulty}`] || 0;
  },
  /** Guarda la puntuación si supera el récord. Devuelve {record, isNew}. */
  save(songId, difficulty, score) {
    const all = readJson(RECORDS_KEY);
    const key = `${songId}:${difficulty}`;
    const previous = all[key] || 0;
    if (score > previous) {
      all[key] = score;
      writeJson(RECORDS_KEY, all);
    }
    return { record: Math.max(previous, score), isNew: score > previous && score > 0 };
  },
};

const DEFAULT_SETTINGS = {
  songId: null,
  difficulty: 'normal',
  practice: false,
  inputOffsetMs: 0,
  backingVolume: 70,
  noteOutput: 'browser',
};

const settings = {
  load() {
    return { ...DEFAULT_SETTINGS, ...readJson(SETTINGS_KEY) };
  },
  save(values) {
    writeJson(SETTINGS_KEY, { ...settings.load(), ...values });
  },
};

  Ocarina.rhythmScoring = { GRADES, HIT_WINDOW_MS, HOLD_BONUS, gradeFor, holdTolerance, Scorekeeper, records, settings };
})();

// =====================================================================
// rhythm-accompaniment.js
// =====================================================================
(() => {
  'use strict';
  const Ocarina = window.Ocarina || (window.Ocarina = {});

/*
 * Genera el acompañamiento de una partida como una lista de eventos en
 * tiempo de canción (ms). Nunca toca a la vez que una gema del jugador:
 * marca el pulso, sostiene la armonía y completa la melodía.
 *
 *   tick   → clics de la cuenta atrás (los tres últimos, acentuados)
 *   pad    → colchón suave (raíz y octava) al inicio de cada compás
 *   bass   → bajo en el primer tiempo (y el tercero en compases de 4)
 *   shaker → percusión ligera en el resto de tiempos
 *   fill   → notas de la melodía que esta dificultad no pide tocar
 *   guide  → la melodía de las gemas, muy suave, solo en modo práctica
 */
function buildBackingEvents(chart, { offsetMs, countInBeats, guide = false, offbeats = false }) {
  const beat = chart.beatMs;
  const meter = chart.meter || 4;
  const events = [];

  for (let index = 0; index < countInBeats; index += 1) {
    events.push({ at: index * beat, kind: 'tick', accent: index >= countInBeats - 3 });
  }

  // Melodía completa (gemas y notas de relleno) para deducir la armonía.
  const melody = [
    ...chart.notes.map((note) => ({ at: note.at, freq: note.freq })),
    ...chart.fills.map((fill) => ({ at: fill.at, freq: fill.freq })),
  ].sort((a, b) => a.at - b.at);
  const soundingAt = (time) => {
    let freq = melody[0].freq;
    for (const note of melody) {
      if (note.at > time + 1) break;
      freq = note.freq;
    }
    return freq;
  };
  // Lleva una frecuencia a una franja grave concreta.
  const fold = (freq, low) => {
    let value = freq;
    while (value >= low * 2) value /= 2;
    while (value < low) value *= 2;
    return value;
  };

  const totalBeats = Math.ceil(chart.length / beat);
  const fast = beat < 330; // tempos rápidos: menos golpes por compás
  for (let index = 0; index < totalBeats; index += 1) {
    const at = offsetMs + index * beat;
    const position = index % meter;
    const root = soundingAt(index * beat);
    if (position === 0) {
      const bars = Math.min(meter, totalBeats - index);
      events.push({ at, kind: 'pad', freq: fold(root, 130), dur: bars * beat / 1000 });
      events.push({ at, kind: 'bass', freq: fold(root, 65), dur: Math.min(beat * 1.6, 900) / 1000 });
    } else if (meter === 4 && position === 2 && !fast) {
      events.push({ at, kind: 'bass', freq: fold(root, 65), dur: beat * 0.8 / 1000 });
    } else if (!fast || position === meter - 1) {
      events.push({ at, kind: 'shaker', accent: true });
    }
    if (offbeats && !fast) events.push({ at: at + beat / 2, kind: 'shaker', accent: false });
  }

  for (const fill of chart.fills) {
    events.push({ at: offsetMs + fill.at, kind: 'fill', freq: fill.freq, dur: Math.max(0.12, fill.dur * 0.9 / 1000) });
  }

  if (guide) {
    for (const note of chart.notes) {
      events.push({
        at: offsetMs + note.at,
        kind: 'guide',
        freq: note.freq,
        dur: Math.max(note.hold, beat * 0.45) / 1000,
      });
    }
  }

  return events.sort((a, b) => a.at - b.at);
}

  Ocarina.rhythmAccompaniment = { buildBackingEvents };
})();

// =====================================================================
// rhythm-audio.js
// =====================================================================
(() => {
  'use strict';
  const Ocarina = window.Ocarina || (window.Ocarina = {});

const { laneFrequencies } = Ocarina.songLibrary;
const { createReverb, playOcarina } = Ocarina.ocarinaVoice;
/*
 * Audio del Sendero de las melodías (Web Audio, sin dependencias).
 *
 * Mezcla:
 *   acompañamiento ─► duck ─┐
 *   metrónomo ──────────────┼─► compresor ─► salida
 *   notas del jugador ──────┘
 *
 * - El acompañamiento es suave (bajo, colchón y percusión ligera) y NO toca
 *   las gemas del jugador, salvo la guía opcional del modo práctica. Sí
 *   toca, muy bajo, las notas que la dificultad elegida no pide tocar.
 * - La ocarina (jugador, guía y relleno) usa js/ocarina-voice.js y pasa por
 *   una reverberación corta, como en un templo.
 * - Cada nota del jugador "agacha" brevemente el acompañamiento (ducking)
 *   para que se distinga siempre.
 * - `heardTime()` es la base de tiempo del reloj musical (ver rhythm-clock.js).
 */
class RhythmAudio {
  constructor() {
    this.ctx = null;
    this.offset = null;          // diferencia estimada entre reloj de audio y performance.now()
    this.scheduled = new Set();  // voces del acompañamiento programadas
    this.playerVoices = new Map(); // carril → voz sostenida del jugador
    this.backingLevel = 0.7;
  }

  get available() {
    return Boolean(this.ctx);
  }

  /** Crea el contexto (debe llamarse tras un gesto del usuario) y espera a que suene. */
  async unlock() {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return false;
    if (!this.ctx) this.build(new Context({ latencyHint: 'interactive' }));
    if (this.ctx.state !== 'running') {
      try { await this.ctx.resume(); } catch { /* El navegador puede negarlo sin gesto. */ }
    }
    this.offset = null;
    return this.ctx.state === 'running';
  }

  build(ctx) {
    this.ctx = ctx;
    // Aviso al juego si el sistema suspende o interrumpe el audio.
    ctx.addEventListener('statechange', () => this.onStateChange?.(ctx.state));
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.ratio.value = 3;
    compressor.attack.value = 0.004;
    compressor.release.value = 0.18;
    compressor.connect(ctx.destination);

    this.backingBus = ctx.createGain();
    this.duckGain = ctx.createGain();
    this.clickBus = ctx.createGain();
    this.playerBus = ctx.createGain();
    this.backingBus.connect(this.duckGain).connect(compressor);
    this.clickBus.connect(compressor);
    this.playerBus.connect(compressor);
    this.clickBus.gain.value = 0.55;
    this.playerBus.gain.value = 0.9;
    this.setBackingLevel(this.backingLevel);

    // Reverberación compartida para la ocarina y el colchón.
    const reverb = createReverb(ctx);
    reverb.connect(compressor);
    const playerSend = ctx.createGain();
    const backingSend = ctx.createGain();
    playerSend.gain.value = 0.3;
    backingSend.gain.value = 0.2;
    this.playerBus.connect(playerSend).connect(reverb);
    this.duckGain.connect(backingSend).connect(reverb);

    // Ruido blanco reutilizable para la percusión ligera.
    const length = Math.floor(ctx.sampleRate * 0.25);
    this.noise = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
  }

  /** Volumen del acompañamiento entre 0 y 1. */
  setBackingLevel(level) {
    this.backingLevel = level;
    if (this.backingBus) this.backingBus.gain.value = level * 0.85;
  }

  /**
   * Segundos del AudioContext que se están OYENDO en el instante `perfMs`.
   * Usa getOutputTimestamp(), que ya descuenta la latencia de salida, y
   * suaviza la estimación para evitar saltos de un fotograma a otro.
   */
  heardTime(perfMs = performance.now()) {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return perfMs / 1000;
    let estimate;
    const stamp = ctx.getOutputTimestamp?.();
    if (stamp && stamp.performanceTime > 0 && stamp.contextTime > 0) {
      estimate = stamp.contextTime - stamp.performanceTime / 1000;
    } else {
      const latency = ctx.outputLatency || ctx.baseLatency || 0;
      estimate = ctx.currentTime - latency - performance.now() / 1000;
    }
    if (this.offset === null || Math.abs(estimate - this.offset) > 0.03) this.offset = estimate;
    else this.offset += (estimate - this.offset) * 0.04;
    return perfMs / 1000 + this.offset;
  }

  /** Margen mínimo (s) entre "lo que se oye" y lo que todavía se puede programar. */
  scheduleMargin() {
    if (!this.ctx) return 0;
    return Math.max(0.02, this.ctx.currentTime - this.heardTime()) + 0.06;
  }

  // ---------------------------------------------------------------
  // Acompañamiento: cada evento se programa en un instante exacto.
  // ---------------------------------------------------------------

  /** Programa un evento ({kind, freq, dur, accent}) en el instante `when` del AudioContext. */
  schedule(event, when) {
    if (!this.ctx) return;
    if (when < this.ctx.currentTime - 0.005) return; // demasiado tarde: mejor no sonar fuera de tiempo
    const at = Math.max(when, this.ctx.currentTime);
    const voices = {
      tick: () => this.tick(at, event.accent),
      shaker: () => this.shaker(at, event.accent),
      bass: () => this.bass(at, event.freq, event.dur),
      pad: () => this.pad(at, event.freq, event.dur),
      guide: () => this.melodyVoice(at, event.freq, event.dur, 0.085),
      fill: () => this.melodyVoice(at, event.freq, event.dur, 0.11),
    };
    const nodes = voices[event.kind]?.();
    if (!nodes) return;
    const voice = { nodes };
    this.scheduled.add(voice);
    nodes[0].onended = () => this.scheduled.delete(voice);
  }

  /** Detiene en seco todo el acompañamiento programado (pausa, salida, repetición). */
  cutScheduled() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    for (const voice of this.scheduled) {
      for (const node of voice.nodes) {
        try { node.stop(now + 0.03); } catch { /* Ya se detuvo. */ }
      }
    }
    this.scheduled.clear();
  }

  envelope(gain, at, peak, attack, release) {
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.linearRampToValueAtTime(peak, at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + attack + release);
  }

  /** Clic de metrónomo para la cuenta atrás. */
  playTick(when, accent = false) {
    if (!this.ctx) return;
    this.tick(Math.max(when, this.ctx.currentTime), accent);
  }

  tick(at, accent) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.value = accent ? 1760 : 1180;
    this.envelope(gain, at, accent ? 0.16 : 0.09, 0.002, 0.05);
    osc.connect(gain).connect(this.clickBus);
    osc.start(at);
    osc.stop(at + 0.08);
    return [osc, gain];
  }

  shaker(at, accent) {
    const source = this.ctx.createBufferSource();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    source.buffer = this.noise;
    filter.type = 'highpass';
    filter.frequency.value = 6500;
    this.envelope(gain, at, accent ? 0.07 : 0.035, 0.003, 0.06);
    source.connect(filter).connect(gain).connect(this.backingBus);
    source.start(at);
    source.stop(at + 0.1);
    return [source, filter, gain];
  }

  bass(at, freq, dur) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    this.envelope(gain, at, 0.2, 0.012, Math.max(0.15, dur));
    osc.connect(gain).connect(this.backingBus);
    osc.start(at);
    osc.stop(at + dur + 0.05);
    return [osc, gain];
  }

  pad(at, freq, dur) {
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    filter.type = 'lowpass';
    filter.frequency.value = 700;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.linearRampToValueAtTime(0.05, at + Math.min(0.35, dur * 0.3));
    gain.gain.setValueAtTime(0.05, at + dur * 0.7);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    filter.connect(gain).connect(this.backingBus);
    // Raíz y octava: colchón que siempre encaja con la melodía.
    const oscillators = [freq, freq * 2].map((hz, index) => {
      const osc = this.ctx.createOscillator();
      osc.type = index ? 'sine' : 'triangle';
      osc.frequency.value = hz;
      osc.connect(filter);
      osc.start(at);
      osc.stop(at + dur + 0.05);
      return osc;
    });
    return [...oscillators, filter, gain];
  }

  /**
   * Melodía del acompañamiento (guía o relleno): ocarina suave, una octava
   * arriba. Devuelve un "nodo" con stop() y onended para el programador.
   */
  melodyVoice(at, freq, dur, peak) {
    const voice = playOcarina(this.ctx, this.backingBus, freq * 2, {
      at, duration: Math.max(0.12, dur), peak, breath: 0.6,
    });
    return [{
      stop: (when) => voice.release(when),
      set onended(callback) { voice.source.addEventListener('ended', callback); },
    }];
  }

  // ---------------------------------------------------------------
  // Notas del jugador: suenan al instante y por encima de la mezcla.
  // ---------------------------------------------------------------

  /**
   * Toca la nota de un carril. `freq` es la altura real de la gema (si no se
   * indica, la del botón). Si `sustain` es true, suena hasta stopPlayerNote().
   */
  startPlayerNote(lane, sustain = false, freq = laneFrequencies[lane]) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    this.stopPlayerNote(lane);
    // Una ocarina suena una octava por encima de los botones (Re5 a Re6).
    const voice = playOcarina(this.ctx, this.playerBus, freq * 2, {
      duration: sustain ? null : 0.32,
      peak: 0.34,
      maxSeconds: 6, // límite de seguridad de una nota sostenida
    });
    this.playerVoices.set(lane, voice);
    voice.source.addEventListener('ended', () => {
      if (this.playerVoices.get(lane) === voice) this.playerVoices.delete(lane);
    });
    this.duck();
  }

  /** Suelta la nota sostenida de un carril con un final breve. */
  stopPlayerNote(lane) {
    const voice = this.playerVoices.get(lane);
    if (!voice || !this.ctx) return;
    this.playerVoices.delete(lane);
    voice.release(this.ctx.currentTime);
  }

  stopAllPlayerNotes() {
    for (const lane of [...this.playerVoices.keys()]) this.stopPlayerNote(lane);
  }

  /** Baja el acompañamiento un instante para que destaque la nota del jugador. */
  duck() {
    const at = this.ctx.currentTime;
    const gain = this.duckGain.gain;
    gain.cancelScheduledValues(at);
    gain.setTargetAtTime(0.45, at, 0.01);
    gain.setTargetAtTime(1, at + 0.12, 0.12);
  }
}

/*
 * Programador del acompañamiento con "lookahead": cada 25 ms revisa qué
 * eventos caen en los próximos 160 ms del reloj musical y los programa en
 * el instante exacto del AudioContext. Funciona igual tras pausar, reanudar
 * o repetir, porque siempre parte del tiempo de canción actual.
 */
class BackingScheduler {
  constructor(audio, clock, events) {
    this.audio = audio;
    this.clock = clock;
    this.events = events; // ordenados por `at` (ms de canción)
    this.cursor = 0;
    this.timer = 0;
  }

  /** Empieza a programar desde el tiempo de canción `fromMs`. */
  start(fromMs) {
    this.stop();
    if (!this.audio.available) return;
    this.cursor = this.events.findIndex((event) => event.at >= fromMs - 1);
    if (this.cursor < 0) this.cursor = this.events.length;
    this.pump();
    this.timer = window.setInterval(() => this.pump(), 25);
  }

  pump() {
    if (this.clock.paused) return;
    const horizon = Math.max(this.clock.songTime(), this.clock.anchorSong) + 160;
    while (this.cursor < this.events.length && this.events[this.cursor].at <= horizon) {
      const event = this.events[this.cursor];
      this.audio.schedule(event, this.clock.baseTimeFor(event.at));
      this.cursor += 1;
    }
  }

  stop() {
    window.clearInterval(this.timer);
    this.timer = 0;
  }
}

  Ocarina.rhythmAudio = { RhythmAudio, BackingScheduler };
})();

// =====================================================================
// rhythm-input.js
// =====================================================================
(() => {
  'use strict';
  const Ocarina = window.Ocarina || (window.Ocarina = {});

const { laneColors, laneNames } = Ocarina.songLibrary;
const { keyLabel, laneForEvent } = Ocarina.keymap;
/*
 * Entradas del minijuego: teclado (A S D F G por defecto, ver keymap.js), botones táctiles,
 * el mando (evento 'ocarina-gamepad-note' de index.html) y los botones de la ESP32
 * recibidos por USB o Bluetooth LE.
 *
 * Todas las fuentes se traducen a dos llamadas:
 *   onPress(lane, timeStamp, { source, expectRelease })
 *   onRelease(lane, timeStamp)
 * `timeStamp` está en la escala de performance.now(), para que el juego
 * lo convierta al tiempo de canción del reloj musical.
 */
class RhythmInput {
  constructor({ container, isActive, onPress, onRelease }) {
    this.container = container;
    this.isActive = isActive;
    this.onPress = onPress;
    this.onRelease = onRelease;
    this.down = new Array(laneNames.length).fill(null); // fuente que mantiene cada carril
    this.boardMask = 0;
    this.buttons = [];
  }

  attach() {
    this.createButtons();
    window.addEventListener('keydown', (event) => this.keyDown(event));
    window.addEventListener('keyup', (event) => this.keyUp(event));
    window.addEventListener('blur', () => this.releaseAll());
    window.addEventListener('ocarina-keymap', () => {
      this.releaseAll();
      this.labelButtons();
    });
    // Máscara de botones de la placa: un bit por carril (pulsado = 1).
    window.addEventListener('ocarina-buttons', (event) => this.boardButtons(event.detail.mask, event.detail.initial));
    // Símbolos del mando conectado (LB, L1, L…) bajo cada carril.
    window.addEventListener('ocarina-gamepad', () => this.labelButtons());
    // Mando: cada botón asignado pulsa y suelta su carril.
    window.addEventListener('ocarina-gamepad-note', (event) => {
      const { note, pressed } = event.detail;
      const now = performance.now();
      if (!pressed) this.release(note, now, 'gamepad');
      else if (this.isActive()) this.press(note, now, 'gamepad', true);
    });
  }

  createButtons() {
    this.buttons = laneNames.map((name, lane) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'lane-button';
      button.dataset.gameLane = String(lane);
      button.style.setProperty('--lane-color', laneColors[lane]);
      button.innerHTML = '<span class="lane-orb" aria-hidden="true"></span><span class="lane-keys"><kbd></kbd><span class="pad-glyph" aria-hidden="true"></span></span>';
      button.dataset.ocarina = name;

      button.addEventListener('pointerdown', (event) => {
        event.preventDefault();
        button.setPointerCapture?.(event.pointerId);
        this.press(lane, event.timeStamp, 'pointer', true);
      });
      const up = (event) => this.release(lane, event.timeStamp, 'pointer');
      button.addEventListener('pointerup', up);
      button.addEventListener('pointercancel', up);
      button.addEventListener('lostpointercapture', up);
      // Activación sin puntero (lector de pantalla, Intro sobre el botón):
      // no habrá "soltar", así que las estelas se completan solas.
      button.addEventListener('click', (event) => {
        if (event.detail === 0) this.press(lane, event.timeStamp, 'assistive', false);
      });
      button.addEventListener('contextmenu', (event) => event.preventDefault());
      return button;
    });
    this.container.replaceChildren(...this.buttons);
    this.labelButtons();
  }

  /** Cada botón muestra la tecla que le corresponde en la distribución actual. */
  labelButtons() {
    const pad = Ocarina.gamepadState?.connected ? Ocarina.gamepadState.glyphs : null;
    this.buttons.forEach((button, lane) => {
      button.querySelector('kbd').textContent = keyLabel(lane);
      const glyph = button.querySelector('.pad-glyph');
      glyph.textContent = pad?.[lane] || '';
      glyph.classList.toggle('shape', /^[✕○☐△]$/.test(glyph.textContent));
      button.setAttribute('aria-label', `Nota ${laneNames[lane]} (tecla ${keyLabel(lane)})`);
    });
  }

  keyDown(event) {
    if (!this.isActive() || event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.target instanceof Element && event.target.closest('input, select, textarea, [contenteditable]')) return;
    const lane = laneForEvent(event);
    if (lane < 0) return;
    event.preventDefault();
    if (event.repeat) return;
    this.press(lane, event.timeStamp, 'keyboard', true);
  }

  keyUp(event) {
    const lane = laneForEvent(event);
    if (lane >= 0) this.release(lane, event.timeStamp, 'keyboard');
  }

  boardButtons(mask, initial = false) {
    const previous = this.boardMask;
    this.boardMask = mask;
    // El estado inicial (al conectar) no cuenta como pulsación.
    if (!this.isActive() || initial) return;
    const now = performance.now();
    for (let lane = 0; lane < laneNames.length; lane += 1) {
      const bit = 1 << lane;
      if (mask & bit && !(previous & bit)) this.press(lane, now, 'board', true);
      if (!(mask & bit) && previous & bit) this.release(lane, now, 'board');
    }
  }

  press(lane, timeStamp, source, expectRelease) {
    if (this.down[lane]) return; // ya pulsado por otra fuente
    if (expectRelease) {
      this.down[lane] = source;
      this.buttons[lane]?.classList.add('pressed');
    }
    this.onPress(lane, timeStamp, { source, expectRelease });
  }

  release(lane, timeStamp, source) {
    if (this.down[lane] !== source) return;
    this.down[lane] = null;
    this.buttons[lane]?.classList.remove('pressed');
    this.onRelease(lane, timeStamp);
  }

  releaseAll() {
    const now = performance.now();
    this.down.forEach((source, lane) => {
      if (source) this.release(lane, now, source);
    });
  }

  /** Carriles mantenidos ahora mismo (para el dibujo). */
  get lanesDown() {
    return this.down.map(Boolean);
  }
}

  Ocarina.rhythmInput = { RhythmInput };
})();

// =====================================================================
// rhythm-library.js
// =====================================================================
(() => {
  'use strict';
  const Ocarina = window.Ocarina || (window.Ocarina = {});

const { buildChart, difficultyModes, difficultyNames, gameNames, laneColors, songs } = Ocarina.songLibrary;
const { bindLayoutSelect, keyLabel, laneLabel } = Ocarina.keymap;
const { records, settings } = Ocarina.rhythmScoring;
const { sceneFor } = Ocarina.rhythmScenes;
/*
 * Pantalla de selección del Sendero de las melodías: filtro, dificultad,
 * modo práctica, ajustes y la ficha de la melodía elegida con el botón
 * "Comenzar viaje". Solo gestiona la interfaz; el juego recibe la elección.
 */
const $ = (id) => document.getElementById(id);

function formatDuration(ms) {
  const seconds = Math.round(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

class RhythmLibrary {
  constructor({ onStart, onSettingsChange }) {
    this.onStart = onStart;
    this.onSettingsChange = onSettingsChange;
    this.ui = {
      list: $('rhythm-song-list'),
      search: $('rhythm-search'),
      practice: $('rhythm-practice'),
      start: $('rhythm-start'),
      offset: $('rhythm-offset'),
      offsetValue: $('rhythm-offset-value'),
      volume: $('rhythm-volume'),
      volumeValue: $('rhythm-volume-value'),
      output: $('rhythm-note-output'),
      briefing: $('rhythm-briefing'),
    };
    this.prefs = settings.load();
    this.song = songs.find((song) => song.id === this.prefs.songId) || songs[0];
  }

  attach() {
    const { ui } = this;
    this.difficultyInputs = [...document.querySelectorAll('input[name="rhythm-difficulty"]')];
    for (const input of this.difficultyInputs) {
      input.checked = input.value === this.prefs.difficulty;
      input.addEventListener('change', () => this.update({ difficulty: input.value }));
    }
    ui.practice.checked = this.prefs.practice;
    ui.practice.addEventListener('change', () => this.update({ practice: ui.practice.checked }));
    ui.search.addEventListener('input', () => this.renderList());

    ui.offset.value = String(this.prefs.inputOffsetMs);
    ui.volume.value = String(this.prefs.backingVolume);
    ui.output.value = this.prefs.noteOutput;
    ui.offset.addEventListener('input', () => this.update({ inputOffsetMs: Number(ui.offset.value) }));
    ui.volume.addEventListener('input', () => this.update({ backingVolume: Number(ui.volume.value) }));
    ui.output.addEventListener('change', () => this.update({ noteOutput: ui.output.value }));
    ui.start.addEventListener('click', () => this.onStart(this.selection()));
    bindLayoutSelect($('rhythm-keymap'));
    window.addEventListener('ocarina-keymap', () => this.renderBriefing());
    // Al conectar o cambiar de mando, la frase muestra sus botones.
    window.addEventListener('ocarina-gamepad', () => this.renderBriefing());

    this.render();
  }

  /** Guarda una preferencia y repinta lo que dependa de ella. */
  update(values) {
    this.prefs = { ...this.prefs, ...values };
    settings.save(values);
    this.onSettingsChange?.(this.prefs);
    this.render();
  }

  selection() {
    return {
      song: this.song,
      difficulty: this.prefs.difficulty,
      practice: this.prefs.practice,
    };
  }

  select(song) {
    this.song = song;
    this.update({ songId: song.id });
    // Al repintar la lista se recrean las tarjetas: devolvemos el foco a la elegida.
    this.ui.list.querySelector(`[data-song-id="${song.id}"]`)?.focus();
  }

  render() {
    this.renderList();
    this.renderBriefing();
    this.renderSettings();
  }

  renderList() {
    const query = this.ui.search.value.trim().toLocaleLowerCase('es');
    const filtered = songs.filter((song) =>
      `${song.title} ${song.region} ${gameNames[song.game]}`.toLocaleLowerCase('es').includes(query));

    const cards = filtered.map((song) => {
      const selected = song.id === this.song.id;
      const record = records.get(song.id, this.prefs.difficulty);
      const card = element('button', `rhythm-card${selected ? ' selected' : ''}`);
      card.type = 'button';
      card.dataset.songId = song.id;
      card.style.setProperty('--song-color', song.color);
      card.setAttribute('aria-pressed', String(selected));
      const sigil = element('span', 'song-sigil', selected ? '✔' : '✦');
      sigil.setAttribute('aria-hidden', 'true');
      const meta = element('span', 'rhythm-card-meta');
      const stars = element('span', '', `${'✦'.repeat(song.difficulty)}${'·'.repeat(3 - song.difficulty)}`);
      stars.setAttribute('aria-label', `Nivel ${difficultyNames[song.difficulty]}`);
      meta.append(stars, element('span', '', `${song.bpm} BPM`));
      card.append(
        sigil,
        element('span', 'rhythm-card-title', song.title),
        element('span', 'rhythm-card-region', song.region),
        meta,
        element('span', 'rhythm-card-record', record ? `Récord ${record.toLocaleString('es-ES')}` : 'Sin récord todavía'),
      );
      card.addEventListener('click', () => this.select(song));
      return card;
    });

    if (!filtered.length) cards.push(element('p', 'rhythm-empty', 'No encontramos melodías con ese nombre.'));
    this.ui.list.replaceChildren(...cards);
  }

  /** Ficha de la melodía elegida: todo lo que hay que saber antes de empezar. */
  renderBriefing() {
    const { song } = this;
    const mode = difficultyModes[this.prefs.difficulty] || difficultyModes.normal;
    const chart = buildChart(song, mode.id);
    const record = records.get(song.id, mode.id);
    const box = this.ui.briefing;
    box.style.setProperty('--song-color', song.color);

    $('briefing-title').textContent = song.title;
    $('briefing-region').textContent = `${song.region} · ${gameNames[song.game]}`;
    $('briefing-mode').textContent = `${mode.label} · ${mode.detail}`;
    $('briefing-practice').textContent = this.prefs.practice ? 'Práctica: sin puntuación, con melodía guía' : 'Con puntuación y récord';
    $('briefing-practice').classList.toggle('is-practice', this.prefs.practice);
    $('briefing-scene').textContent = `Escenario: ${sceneFor(song.id).label}`;

    const stats = [
      ['Tempo', `${song.bpm} BPM`],
      ['Duración', formatDuration(chart.stats.durationMs)],
      ['Gemas', String(chart.stats.notes)],
      ['Estelas', String(chart.stats.holds)],
      ['Nivel base', `${'✦'.repeat(song.difficulty)}${'·'.repeat(3 - song.difficulty)} ${difficultyNames[song.difficulty]}`],
      ['Récord', this.prefs.practice ? '— (práctica)' : record ? record.toLocaleString('es-ES') : 'Sin récord'],
    ];
    $('briefing-stats').replaceChildren(...stats.flatMap(([term, value]) => {
      const wrapper = element('div');
      wrapper.append(element('dt', '', term), element('dd', '', value));
      return wrapper;
    }));

    $('briefing-motif').replaceChildren(...song.motif.map((lane) => {
      const chip = element('span', 'motif-chip', laneLabel(lane));
      if (/^[✕○☐△]$/.test(chip.textContent)) chip.classList.add('shape');
      chip.style.setProperty('--lane-color', laneColors[lane]);
      return chip;
    }));
    $('briefing-keys').replaceChildren(...[0, 1, 2, 3, 4].map((lane) => element('kbd', '', keyLabel(lane))));
    this.ui.start.setAttribute('aria-describedby', 'briefing-title briefing-mode');
  }

  renderSettings() {
    const { ui, prefs } = this;
    const offset = prefs.inputOffsetMs;
    ui.offsetValue.textContent = offset === 0 ? '0 ms' : `${offset > 0 ? '+' : ''}${offset} ms`;
    ui.volumeValue.textContent = `${prefs.backingVolume} %`;
    const connected = document.documentElement.dataset.ble === 'connected';
    ui.output.querySelector('[value="board"]').disabled = !connected;
    ui.output.value = connected ? prefs.noteOutput : 'browser';
  }

  /** Repinta récords (tras una partida) o el estado de la conexión. */
  refresh() {
    this.render();
  }

  focusStart() {
    this.ui.start.focus();
  }
}

  Ocarina.rhythmLibrary = { RhythmLibrary };
})();

// =====================================================================
// rhythm-renderer.js
// =====================================================================
(() => {
  'use strict';
  const Ocarina = window.Ocarina || (window.Ocarina = {});

const { laneColors, laneNames } = Ocarina.songLibrary;
const { laneLabel, fillLabel } = Ocarina.keymap;
const { SceneFx } = Ocarina.rhythmScenes;
/*
 * Escenario 2D del minijuego: cielo de Hyrule, sendero en perspectiva,
 * líneas de pulso, gemas, estelas de notas sostenidas, receptores de la
 * línea dorada y efectos de acierto. El ambiente de cada canción (colores,
 * decorado y partículas) lo aporta js/rhythm-scenes.js.
 *
 * No controla puntuación, entradas ni audio. Recibe en cada fotograma una
 * "vista" con el tiempo de canción (del reloj musical común) y dibuja.
 * Todas las posiciones de las notas dependen solo de `songTime`, así que
 * imagen, audio y entradas comparten la misma referencia de tiempo.
 */
const LANES = laneNames.length;
const PERSPECTIVE = 1.8;               // fuerza de la perspectiva (0 = plana)
const S0 = 1 / (1 + PERSPECTIVE);       // escala en el horizonte
const GOLD = '#f1d68b';

/** Aclara (amount > 0, hacia blanco) u oscurece (amount < 0, hacia negro) un color hexadecimal. */
function lighten(hex, amount) {
  const value = parseInt(hex.slice(1), 16);
  const channel = (shift) => {
    const c = (value >> shift) & 255;
    return Math.round(amount >= 0 ? c + (255 - c) * amount : c * (1 + amount));
  };
  return `rgb(${channel(16)}, ${channel(8)}, ${channel(0)})`;
}

function alphaHex(alpha) {
  return Math.round(Math.max(0, Math.min(1, alpha)) * 255).toString(16).padStart(2, '0');
}

class RhythmRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.skyLayer = document.createElement('canvas');
    this.landLayer = document.createElement('canvas');
    this.size = { w: 0, h: 0, ratio: 1 };
    this.layout = null;
    this.stars = [];
    this.particles = [];
    this.rings = [];
    this.laneFlash = new Array(LANES).fill(-1e9);
    this.lastSpark = new Array(LANES).fill(-1e9);
    this.lightColors = laneColors.map((color) => lighten(color, 0.55));
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.fx = new SceneFx({ reducedMotion: this.reducedMotion });
    if ('ResizeObserver' in window) {
      this.observer = new ResizeObserver(() => this.resize());
      this.observer.observe(canvas);
    }
  }

  // ---------------------------------------------------------------
  // Tamaño y geometría
  // ---------------------------------------------------------------

  /** Ajusta el lienzo a su caja CSS sin perder nitidez en pantallas retina. */
  resize() {
    const box = this.canvas.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const { width: w, height: h } = box;
    if (w === this.size.w && h === this.size.h && ratio === this.size.ratio) return;
    this.size = { w, h, ratio };
    this.canvas.width = Math.round(w * ratio);
    this.canvas.height = Math.round(h * ratio);
    this.layout = this.computeLayout(w, h);
    this.paintBackdrop();
    this.makeStars();
  }

  computeLayout(w, h) {
    const narrow = w < 560;
    const bottomW = Math.min(w * (narrow ? 0.98 : 0.9), 880);
    return {
      w, h,
      center: w / 2,
      horizon: h * (narrow ? 0.27 : 0.3),
      target: h * 0.85,
      bottomW,
      topW: bottomW * (S0 + 0.03),
    };
  }

  /** Progreso temporal (0 = aparece en el horizonte, 1 = línea dorada) → profundidad en pantalla. */
  depth(progress) {
    const scale = 1 / Math.max(0.25, 1 + PERSPECTIVE * (1 - progress));
    return (scale - S0) / (1 - S0);
  }

  /** Punto de un carril a una profundidad `n` (0 horizonte, 1 línea dorada). */
  point(lane, n, across = 0.5) {
    const L = this.layout;
    const width = L.topW + (L.bottomW - L.topW) * n;
    return {
      x: L.center - width / 2 + width * (lane + across) / LANES,
      y: L.horizon + (L.target - L.horizon) * n,
      laneW: width / LANES,
    };
  }

  progressOf(time, view) {
    return 1 - (time - view.songTime) / view.travelMs;
  }

  /** Posición de la línea dorada para un carril (para efectos del DOM). */
  targetPoint(lane) {
    return this.layout ? this.point(lane, 1) : null;
  }

  // ---------------------------------------------------------------
  // Fondo estático (se repinta solo al cambiar de tamaño)
  // ---------------------------------------------------------------

  /** Cambia el ambiente del escenario según la canción (`null` = el de serie). */
  setScene(songId) {
    this.fx.set(songId);
    if (this.layout) this.paintBackdrop();
  }

  /**
   * Dos capas estáticas: el cielo y, encima, el terreno (montañas, bruma y
   * viñeta). Entre ambas se dibujan los elementos lejanos de la escena
   * (sol, castillo, volcán…), que así quedan detrás de las montañas.
   */
  paintBackdrop() {
    const { w, h, ratio } = this.size;
    const L = this.layout;
    const P = this.fx.palette;
    for (const layer of [this.skyLayer, this.landLayer]) {
      layer.width = this.canvas.width;
      layer.height = this.canvas.height;
    }
    const ctx = this.skyLayer.getContext('2d');
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, P.skyTop);
    sky.addColorStop(L.horizon / h, P.skyHorizon);
    sky.addColorStop(Math.min(1, L.horizon / h + 0.02), P.groundTop);
    sky.addColorStop(1, P.ground);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Resplandor en el punto de fuga, donde toca el héroe.
    const glow = ctx.createRadialGradient(L.center, L.horizon, 4, L.center, L.horizon, w * 0.45);
    glow.addColorStop(0, `${P.glow}${alphaHex(P.glowAlpha)}`);
    glow.addColorStop(1, `${P.glow}00`);
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    const land = this.landLayer.getContext('2d');
    land.setTransform(ratio, 0, 0, ratio, 0, 0);
    land.clearRect(0, 0, w, h);
    this.paintRidges(land, P);

    // Bruma sobre el horizonte.
    const mist = land.createLinearGradient(0, L.horizon - 24, 0, L.horizon + 30);
    mist.addColorStop(0, `${P.mist}00`);
    mist.addColorStop(0.5, `${P.mist}1c`);
    mist.addColorStop(1, `${P.mist}00`);
    land.fillStyle = mist;
    land.fillRect(0, L.horizon - 24, w, 54);

    // Viñeta.
    const vignette = land.createRadialGradient(w / 2, h * 0.55, h * 0.3, w / 2, h * 0.55, Math.max(w, h) * 0.85);
    vignette.addColorStop(0, '#00000000');
    vignette.addColorStop(1, '#0000008c');
    land.fillStyle = vignette;
    land.fillRect(0, 0, w, h);
  }

  /** Dos capas de relieve para dar profundidad: montañas, colinas, dunas o columnas. */
  paintRidges(ctx, P) {
    const { w } = this.size;
    const L = this.layout;
    const Y = (y) => L.horizon - L.horizon * y;
    const sharp = (points, color) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, L.horizon);
      for (const [x, y] of points) ctx.lineTo(w * x, Y(y));
      ctx.lineTo(w, L.horizon);
      ctx.closePath();
      ctx.fill();
    };
    const smooth = (points, color) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, L.horizon);
      ctx.lineTo(0, Y(points[0][1]));
      for (let i = 1; i < points.length; i += 1) {
        const [x0, y0] = points[i - 1];
        const [x1, y1] = points[i];
        const mid = w * (x0 + x1) / 2;
        ctx.bezierCurveTo(mid, Y(y0), mid, Y(y1), w * x1, Y(y1));
      }
      ctx.lineTo(w, L.horizon);
      ctx.closePath();
      ctx.fill();
    };
    switch (P.ridges) {
      case 'hills':
        smooth([[0, 0.24], [0.16, 0.4], [0.34, 0.22], [0.52, 0.36], [0.7, 0.2], [0.86, 0.38], [1, 0.26]], P.ridgeFar);
        smooth([[0, 0.12], [0.2, 0.2], [0.4, 0.08], [0.6, 0.16], [0.8, 0.1], [1, 0.18]], P.ridgeNear);
        break;
      case 'dunes':
        smooth([[0, 0.18], [0.22, 0.32], [0.46, 0.16], [0.68, 0.3], [1, 0.14]], P.ridgeFar);
        smooth([[0, 0.06], [0.3, 0.16], [0.55, 0.05], [0.8, 0.14], [1, 0.06]], P.ridgeNear);
        break;
      case 'temple': {
        // Columnas y arcos de un templo a ambos lados del sendero.
        sharp([[0, 0.1], [0.3, 0.1], [0.42, 0.05], [0.58, 0.05], [0.7, 0.1], [1, 0.1]], P.ridgeNear);
        ctx.fillStyle = P.ridgeFar;
        for (const x of [0.04, 0.12, 0.2, 0.28, 0.72, 0.8, 0.88, 0.96]) {
          const height = 0.7 - Math.abs(x - 0.5) * 0.5;
          ctx.fillRect(w * x - w * 0.016, Y(height), w * 0.032, L.horizon * height);
          ctx.fillRect(w * x - w * 0.024, Y(height) - 4, w * 0.048, 6);
        }
        break;
      }
      default:
        sharp([[0, 0.28], [0.12, 0.5], [0.24, 0.3], [0.36, 0.58], [0.47, 0.34], [0.6, 0.52], [0.74, 0.3], [0.86, 0.55], [1, 0.32]], P.ridgeFar);
        sharp([[0, 0.12], [0.1, 0.22], [0.2, 0.1], [0.32, 0.26], [0.42, 0.12], [0.58, 0.14], [0.68, 0.3], [0.8, 0.12], [0.92, 0.24], [1, 0.1]], P.ridgeNear);
    }
  }

  makeStars() {
    const { w } = this.size;
    const top = this.layout.horizon * 0.82;
    this.stars = Array.from({ length: Math.max(26, Math.floor(w / 14)) }, () => ({
      x: Math.random() * w,
      y: Math.random() * top,
      size: Math.random() < 0.15 ? 2 : 1,
      phase: Math.random() * Math.PI * 2,
    }));
  }

  // ---------------------------------------------------------------
  // Fotograma
  // ---------------------------------------------------------------

  /**
   * @param {object} view
   *   songTime, travelMs, beatMs, gridOriginMs, notes, lanesDown, now (performance.now)
   */
  draw(view) {
    if (!this.layout) this.resize();
    if (!this.layout) return;
    const { ctx } = this;
    const { w, h, ratio } = this.size;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const L = this.layout;
    const fx = this.fx;
    fx.step(L, view);
    ctx.drawImage(this.skyLayer, 0, 0, w, h);
    this.drawStars(view.now, view);
    fx.drawLayer('sky', ctx, L);
    ctx.drawImage(this.landLayer, 0, 0, w, h);
    fx.drawLayer('ground', ctx, L);
    fx.drawGroundParticles(ctx);
    this.drawRoad();
    fx.drawAmbient(ctx);
    if (view.notes) {
      this.drawBeatLines(view);
      this.drawLaneGlow(view);
      this.drawHitZone(view);
      this.drawNotes(view);
    } else {
      this.drawHitZone({ lanesDown: [], now: view.now });
    }
    this.drawEffects(view.now);
    fx.drawBursts(ctx);
    fx.drawLayer('overlay', ctx, L);
  }

  drawStars(now, view) {
    const { ctx } = this;
    const scene = this.fx.scene;
    // Algunas escenas tienen menos estrellas; con el amanecer se apagan.
    let visible = scene.palette.stars;
    if (scene.starFade) visible *= 1 - Math.min(1, (view.progress ?? 0) * 1.6);
    if (visible <= 0) return;
    ctx.fillStyle = '#ffeab2';
    for (const star of this.stars) {
      ctx.globalAlpha = visible * (this.reducedMotion ? 0.55 : 0.25 + (Math.sin(now / 700 + star.phase) + 1) * 0.3);
      ctx.fillRect(Math.round(star.x), Math.round(star.y), star.size, star.size);
    }
    ctx.globalAlpha = 1;
  }

  drawRoad() {
    const { ctx } = this;
    const L = this.layout;
    const bottom = this.point(0, (L.h - L.horizon) / (L.target - L.horizon), 0);
    const extraW = (L.center - bottom.x) * 2;

    // Calzada: surge de la bruma del horizonte.
    const road = this.fx.palette.road;
    const fill = ctx.createLinearGradient(0, L.horizon, 0, L.target);
    fill.addColorStop(0, `${road}00`);
    fill.addColorStop(0.35, `${road}cc`);
    fill.addColorStop(1, lighten(road, -0.25));
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(L.center - L.topW / 2, L.horizon);
    ctx.lineTo(L.center + L.topW / 2, L.horizon);
    ctx.lineTo(L.center + extraW / 2, L.h);
    ctx.lineTo(L.center - extraW / 2, L.h);
    ctx.closePath();
    ctx.fill();

    // Carriles alternos levemente teñidos con su color.
    for (let lane = 0; lane < LANES; lane += 1) {
      const a = this.point(lane, 0, 0);
      const b = this.point(lane, 0, 1);
      const c = this.point(lane, 1.2, 1);
      const d = this.point(lane, 1.2, 0);
      const tint = ctx.createLinearGradient(0, L.horizon, 0, c.y);
      tint.addColorStop(0, `${laneColors[lane]}00`);
      tint.addColorStop(1, `${laneColors[lane]}${lane % 2 ? '14' : '0c'}`);
      ctx.fillStyle = tint;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(c.x, c.y);
      ctx.lineTo(d.x, d.y);
      ctx.closePath();
      ctx.fill();
    }

    // Separadores y bordes dorados.
    for (let edge = 0; edge <= LANES; edge += 1) {
      const outer = edge === 0 || edge === LANES;
      const top = this.point(0, 0, edge);
      const low = this.point(0, 1.2, edge);
      const line = ctx.createLinearGradient(0, top.y, 0, low.y);
      line.addColorStop(0, outer ? '#c6a86600' : '#d5dfc200');
      line.addColorStop(1, outer ? '#e3c57fcc' : '#d5dfc238');
      ctx.strokeStyle = line;
      ctx.lineWidth = outer ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(top.x, top.y);
      ctx.lineTo(low.x, low.y);
      ctx.stroke();
    }
  }

  /** Líneas de pulso: viajan con las notas, así que marcan el ritmo real. */
  drawBeatLines(view) {
    const { ctx } = this;
    const { beatMs, gridOriginMs, songTime, travelMs, meter = 4 } = view;
    const first = Math.ceil((songTime - travelMs * 0.1 - gridOriginMs) / beatMs);
    const last = Math.floor((songTime + travelMs - gridOriginMs) / beatMs);
    for (let k = first; k <= last; k += 1) {
      const progress = this.progressOf(gridOriginMs + k * beatMs, view);
      if (progress < 0 || progress > 1.1) continue;
      const n = this.depth(progress);
      const left = this.point(0, n, 0);
      const right = this.point(LANES - 1, n, 1);
      const bar = ((k % meter) + meter) % meter === 0; // primer pulso de cada compás
      ctx.strokeStyle = bar ? GOLD : '#d5dfc2';
      ctx.globalAlpha = (bar ? 0.08 + 0.3 * n : 0.03 + 0.1 * n) * Math.min(1, progress * 4);
      ctx.lineWidth = bar ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(left.x, left.y);
      ctx.lineTo(right.x, right.y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  /** Haz de luz en los carriles pulsados o recién acertados. */
  drawLaneGlow(view) {
    const { ctx } = this;
    for (let lane = 0; lane < LANES; lane += 1) {
      const flash = Math.max(0, 1 - (view.now - this.laneFlash[lane]) / 280);
      const strength = Math.max(view.lanesDown[lane] ? 0.5 : 0, flash);
      if (!strength) continue;
      const top = this.depth(0.45);
      const a = this.point(lane, top, 0.04);
      const b = this.point(lane, top, 0.96);
      const c = this.point(lane, 1, 0.96);
      const d = this.point(lane, 1, 0.04);
      const beam = ctx.createLinearGradient(0, a.y, 0, c.y);
      beam.addColorStop(0, `${laneColors[lane]}00`);
      beam.addColorStop(1, `${laneColors[lane]}${alphaHex(0.42 * strength)}`);
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(c.x, c.y);
      ctx.lineTo(d.x, d.y);
      ctx.closePath();
      ctx.fill();
    }
  }

  /** Línea dorada y los cinco receptores donde hay que pulsar. */
  drawHitZone(view) {
    const { ctx } = this;
    const L = this.layout;
    const left = this.point(0, 1, 0);
    const right = this.point(LANES - 1, 1, 1);

    const band = ctx.createLinearGradient(0, L.target - 16, 0, L.target + 16);
    band.addColorStop(0, '#f1d68b00');
    band.addColorStop(0.5, '#f1d68b2e');
    band.addColorStop(1, '#f1d68b00');
    ctx.fillStyle = band;
    ctx.fillRect(left.x, L.target - 16, right.x - left.x, 32);

    ctx.save();
    ctx.shadowColor = GOLD;
    ctx.shadowBlur = 12;
    ctx.strokeStyle = '#ffe7a2';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(left.x, L.target);
    ctx.lineTo(right.x, L.target);
    ctx.stroke();
    ctx.restore();

    for (let lane = 0; lane < LANES; lane += 1) {
      const { x, y, laneW } = this.point(lane, 1);
      const r = Math.min(laneW * 0.3, 34);
      const pressed = view.lanesDown[lane];
      const flash = Math.max(0, 1 - (view.now - this.laneFlash[lane]) / 220);
      ctx.save();
      ctx.translate(x, y);
      if (pressed) ctx.scale(0.92, 0.92);
      ctx.fillStyle = pressed ? `${laneColors[lane]}8c` : '#0d1612c4';
      ctx.strokeStyle = laneColors[lane];
      ctx.lineWidth = Math.max(2, r * 0.12);
      ctx.shadowColor = laneColors[lane];
      ctx.shadowBlur = pressed || flash ? 18 : 6;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;
      if (flash) {
        ctx.fillStyle = `#fff6d8${alphaHex(flash * 0.7)}`;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = pressed ? '#16201b' : `${laneColors[lane]}d0`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      fillLabel(ctx, laneLabel(lane), 0, 1, Math.max(10, r * 0.72), 700);
      ctx.restore();
    }
  }

  // ---------------------------------------------------------------
  // Gemas y estelas
  // ---------------------------------------------------------------

  drawNotes(view) {
    const gems = [];
    for (const note of view.notes) {
      if (note.state === 'hit' || note.state === 'done') continue;
      const missed = note.state === 'missed' || note.state === 'broken';
      // Estela perdida o rota: el resto de la cinta sigue bajando en gris.
      if (missed && note.hold > 0) {
        const tail = this.progressOf(note.end, view);
        if (tail <= 1.05) {
          const head = Math.min(1.08, this.progressOf(note.time, view));
          if (tail < head) {
            this.drawRibbon(note, this.depth(head), this.depth(Math.max(0, tail)), { holding: false, missed: true, now: view.now });
          }
        }
      }
      if (note.state === 'broken') continue;
      const holding = note.state === 'holding';
      const headProgress = holding ? 1 : this.progressOf(note.time, view);
      // Tras la línea, la gema perdida se desvanece antes de llegar al borde del lienzo.
      if (headProgress < 0 || headProgress > 1.16) continue;
      const alpha = headProgress > 1 && !holding ? Math.max(0, 1 - (headProgress - 1) / 0.16) : 1;
      if (note.hold > 0 && !missed) {
        const tailProgress = Math.max(0, this.progressOf(note.end, view));
        if (tailProgress < headProgress) {
          this.drawRibbon(note, this.depth(headProgress), this.depth(tailProgress), { holding, missed, now: view.now });
        }
      }
      gems.push({ note, progress: headProgress, holding, missed, alpha });
    }
    // De lejos a cerca, para que las gemas próximas queden encima.
    gems.sort((a, b) => a.progress - b.progress);
    for (const gem of gems) {
      const n = this.depth(gem.progress);
      const { x, y, laneW } = this.point(gem.note.lane, n);
      const r = Math.max(5, Math.min(laneW * 0.3, 34));
      this.drawGem(x, y, r, gem.note.lane, {
        hold: gem.note.hold > 0, holding: gem.holding, missed: gem.missed, alpha: gem.alpha, now: view.now,
      });
      if (gem.holding) this.holdSparks(gem.note.lane, view.now);
    }
  }

  /** Estela de una nota sostenida: cinta que sigue la perspectiva del carril. */
  drawRibbon(note, nHead, nTail, { holding, missed, now }) {
    const { ctx } = this;
    const head = this.point(note.lane, nHead);
    const tail = this.point(note.lane, nTail);
    const hw = head.laneW * 0.22;
    const tw = tail.laneW * 0.22;
    const color = missed ? '#6d7268' : laneColors[note.lane];

    const fill = ctx.createLinearGradient(0, tail.y, 0, head.y);
    fill.addColorStop(0, `${color}${missed ? '30' : '55'}`);
    fill.addColorStop(1, `${color}${missed ? '55' : holding ? 'f0' : 'b0'}`);
    ctx.save();
    ctx.fillStyle = fill;
    ctx.strokeStyle = missed ? '#6d726880' : lighten(color, 0.3);
    ctx.lineWidth = 1.5;
    if (holding && !this.reducedMotion) {
      ctx.shadowColor = color;
      ctx.shadowBlur = 16;
    }
    ctx.beginPath();
    ctx.moveTo(head.x - hw, head.y);
    ctx.lineTo(tail.x - tw, tail.y);
    ctx.arc(tail.x, tail.y, tw, Math.PI, 0); // remate redondeado del final
    ctx.lineTo(head.x + hw, head.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Núcleo luminoso; late mientras se mantiene la nota.
    if (!missed) {
      const pulse = holding && !this.reducedMotion ? 0.55 + Math.sin(now / 60) * 0.25 : 0.4;
      ctx.shadowBlur = 0;
      ctx.strokeStyle = `#fffbe8${alphaHex(pulse)}`;
      ctx.lineWidth = Math.max(1.5, hw * 0.35);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(head.x, head.y);
      ctx.lineTo(tail.x, tail.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawGem(x, y, r, lane, { hold, holding, missed, alpha, now }) {
    const { ctx } = this;
    const color = missed ? '#6d7268' : laneColors[lane];
    const light = missed ? '#9a9e94' : this.lightColors[lane];
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);

    // Halo de "mantén": anillo blanco alrededor de las gemas con estela.
    if (hold && !missed) {
      const grow = holding && !this.reducedMotion ? 1.32 + Math.sin(now / 90) * 0.06 : 1.3;
      ctx.strokeStyle = holding ? '#fffbe8' : '#fffbe8b0';
      ctx.lineWidth = Math.max(1.5, r * 0.12);
      ctx.beginPath();
      ctx.moveTo(0, -r * grow);
      ctx.lineTo(r * grow, 0);
      ctx.lineTo(0, r * grow);
      ctx.lineTo(-r * grow, 0);
      ctx.closePath();
      ctx.stroke();
    }

    const diamond = (size) => {
      ctx.beginPath();
      ctx.moveTo(0, -size);
      ctx.lineTo(size, 0);
      ctx.lineTo(0, size);
      ctx.lineTo(-size, 0);
      ctx.closePath();
    };

    // Contorno oscuro + cuerpo facetado.
    ctx.shadowColor = color;
    ctx.shadowBlur = missed ? 0 : holding ? 22 : 10;
    ctx.fillStyle = '#0d1512';
    diamond(r);
    ctx.fill();
    ctx.shadowBlur = 0;
    const body = ctx.createLinearGradient(0, -r, 0, r);
    body.addColorStop(0, light);
    body.addColorStop(0.5, color);
    body.addColorStop(1, lighten(color, -0.3));
    ctx.fillStyle = body;
    diamond(r * 0.8);
    ctx.fill();
    // Faceta superior más clara.
    ctx.fillStyle = '#ffffff30';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.8);
    ctx.lineTo(r * 0.8, 0);
    ctx.lineTo(-r * 0.8, 0);
    ctx.closePath();
    ctx.fill();

    if (r >= 9) {
      ctx.fillStyle = '#16201b';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      fillLabel(ctx, laneLabel(lane), 0, r * 0.06, Math.max(9, r * 0.78), 800);
    }
    ctx.restore();
  }

  // ---------------------------------------------------------------
  // Efectos
  // ---------------------------------------------------------------

  /** Destello de acierto en un carril. `gradeId`: perfect | great | good. */
  hit(lane, gradeId, now) {
    if (!this.layout) return;
    this.laneFlash[lane] = now;
    const { x, y, laneW } = this.point(lane, 1);
    const r = Math.min(laneW * 0.3, 34);
    const perfect = gradeId === 'perfect';
    this.fx.burst(x, y, perfect ? 1 : gradeId === 'great' ? 0.6 : 0.3);
    this.rings.push({ x, y, r, born: now, life: 340, color: perfect ? '#fff2c0' : laneColors[lane], width: perfect ? 4 : 3 });
    const count = this.reducedMotion ? 4 : perfect ? 22 : gradeId === 'great' ? 14 : 8;
    for (let i = 0; i < count; i += 1) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.4;
      const speed = 40 + Math.random() * (perfect ? 110 : 70);
      this.particles.push({
        x, y,
        dx: Math.cos(angle) * speed,
        dy: Math.sin(angle) * speed,
        size: 1.5 + Math.random() * (perfect ? 3.5 : 2.5),
        color: perfect && i % 2 ? GOLD : laneColors[lane],
        born: now,
        life: 380 + Math.random() * 300,
        square: i % 3 === 0,
      });
    }
  }

  /** Pulsación sin gema cercana: pequeña onda apagada. */
  ghost(lane, now) {
    if (!this.layout) return;
    const { x, y, laneW } = this.point(lane, 1);
    this.rings.push({ x, y, r: Math.min(laneW * 0.3, 34) * 0.7, born: now, life: 220, color: '#c0c9bd', width: 1.5 });
  }

  /** Gema perdida: onda rojiza en la línea. */
  miss(lane, now) {
    if (!this.layout) return;
    const { x, y, laneW } = this.point(lane, 1);
    this.rings.push({ x, y, r: Math.min(laneW * 0.3, 34) * 0.6, born: now, life: 300, color: '#e78465', width: 2 });
  }

  /** Chispas continuas mientras se mantiene una estela. */
  holdSparks(lane, now) {
    if (this.reducedMotion || now - this.lastSpark[lane] < 55) return;
    this.lastSpark[lane] = now;
    const { x, y, laneW } = this.point(lane, 1);
    for (let i = 0; i < 2; i += 1) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * laneW * 0.4,
        y,
        dx: (Math.random() - 0.5) * 30,
        dy: -40 - Math.random() * 60,
        size: 1.5 + Math.random() * 2,
        color: i ? '#fffbe8' : laneColors[lane],
        born: now,
        life: 420,
        square: true,
      });
    }
  }

  drawEffects(now) {
    const { ctx } = this;
    this.rings = this.rings.filter((ring) => now - ring.born < ring.life);
    for (const ring of this.rings) {
      const t = (now - ring.born) / ring.life;
      ctx.globalAlpha = 1 - t;
      ctx.strokeStyle = ring.color;
      ctx.lineWidth = ring.width * (1 - t * 0.5);
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, ring.r * (1 + t * 0.9), 0, Math.PI * 2);
      ctx.stroke();
    }
    this.particles = this.particles.filter((particle) => now - particle.born < particle.life);
    for (const particle of this.particles) {
      const t = (now - particle.born) / particle.life;
      const px = particle.x + particle.dx * t;
      const py = particle.y + particle.dy * t + 60 * t * t; // leve gravedad
      const size = particle.size * (1 - t * 0.6);
      ctx.globalAlpha = 1 - t;
      ctx.fillStyle = particle.color;
      if (particle.square) {
        ctx.fillRect(px - size / 2, py - size / 2, size, size);
      } else {
        ctx.beginPath();
        ctx.arc(px, py, size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  clear() {
    this.fx.particles = this.fx.particles.filter((particle) => particle.kind !== 'burst');
    this.particles = [];
    this.rings = [];
    this.laneFlash.fill(-1e9);
  }
}

  Ocarina.rhythmRenderer = { RhythmRenderer };
})();

// =====================================================================
// rhythm-game.js
// =====================================================================
(() => {
  'use strict';
  const Ocarina = window.Ocarina || (window.Ocarina = {});

const { buildChart, difficultyModes } = Ocarina.songLibrary;
const { buildBackingEvents } = Ocarina.rhythmAccompaniment;
const { BackingScheduler, RhythmAudio } = Ocarina.rhythmAudio;
const { SongClock } = Ocarina.rhythmClock;
const { TUNICS, mountHero } = Ocarina.heroSprite;
const { sceneFor } = Ocarina.rhythmScenes;
const { RhythmInput } = Ocarina.rhythmInput;
const { RhythmLibrary } = Ocarina.rhythmLibrary;
const { RhythmRenderer } = Ocarina.rhythmRenderer;
const { HIT_WINDOW_MS, HOLD_BONUS, Scorekeeper, gradeFor, holdTolerance, records, settings } = Ocarina.rhythmScoring;
/*
 * Controlador del Sendero de las melodías.
 *
 * Estados (siempre en este orden):
 *
 *   library ─► loading ─► countdown ─► playing ─► finished
 *                            ▲  │        │  ▲         │
 *                            │  └► paused ◄┘  │       (repetir → loading)
 *                            └── resuming ◄───┘
 *
 * - `loading`: se desbloquea el audio (gesto del usuario) antes de arrancar el reloj.
 * - `countdown`: el reloj ya corre; las gemas se acercan mientras suena 3, 2, 1.
 * - `resuming`: el reloj sigue parado durante la cuenta de reanudación.
 * - Una partida solo termina en `playing`, cuando el reloj musical pasa el
 *   final de la pista y no quedan gemas por valorar.
 *
 * Todo lo temporal (gemas, cuenta atrás, acompañamiento, valoración de las
 * entradas) se deriva de `clock.songTime()`.
 */
const State = Object.freeze({
  LIBRARY: 'library',
  LOADING: 'loading',
  COUNTDOWN: 'countdown',
  PLAYING: 'playing',
  PAUSED: 'paused',
  RESUMING: 'resuming',
  FINISHED: 'finished',
});
const ACTIVE_STATES = [State.COUNTDOWN, State.PLAYING];
const PAUSABLE_STATES = [State.COUNTDOWN, State.PLAYING, State.RESUMING];

const STATUS_TEXT = {
  [State.LOADING]: 'Preparando el audio…',
  [State.COUNTDOWN]: 'Cuenta atrás. Las gemas ya se acercan.',
  [State.PLAYING]: '¡La melodía comienza!',
  [State.PAUSED]: 'Partida en pausa.',
  [State.RESUMING]: 'Reanudando en 3, 2, 1…',
  [State.FINISHED]: 'Partida terminada.',
};

const $ = (id) => document.getElementById(id);
const ui = {
  page: $('rhythm'),
  library: $('rhythm-library-view'),
  game: $('rhythm-game-view'),
  stage: $('rhythm-stage'),
  canvas: $('rhythm-canvas'),
  hero: $('rhythm-hero'),
  heroSprite: $('rhythm-hero-sprite'),
  heroCaption: $('rhythm-hero-caption'),
  countdown: $('rhythm-countdown'),
  judgement: $('rhythm-judgement'),
  judgementText: $('rhythm-judgement-text'),
  judgementTiming: $('rhythm-judgement-timing'),
  pauseOverlay: $('rhythm-pause-overlay'),
  result: $('rhythm-result'),
  resultTitle: $('rhythm-result-title'),
  pauseButton: $('rhythm-pause'),
  restartButton: $('rhythm-restart'),
  status: $('rhythm-status'),
  progress: $('rhythm-progress'),
  title: $('rhythm-current-title'),
  modeTag: $('rhythm-current-mode'),
  score: $('rhythm-score'),
  combo: $('rhythm-combo'),
  accuracy: $('rhythm-accuracy'),
};

const audio = new RhythmAudio();
let useAudioClock = false;
const clock = new SongClock((perfMs = performance.now()) =>
  (useAudioClock ? audio.heardTime(perfMs) : perfMs / 1000));
const renderer = new RhythmRenderer(ui.canvas);

let state = State.LIBRARY;
let session = null;
let sessionToken = 0;   // invalida arranques asíncronos si el jugador sale antes
let frameId = 0;
let prefs = settings.load();
const sustaining = new Set(); // carriles con una nota del jugador sostenida
const boardSustaining = new Set(); // carriles con una nota sostenida en el buzzer
const timers = new Set();     // temporizadores puramente visuales
let library;
let input;

// ---------------------------------------------------------------
// Máquina de estados y vistas
// ---------------------------------------------------------------

function setState(next, message) {
  state = next;
  ui.page.dataset.state = next;
  const inGame = next !== State.LIBRARY;
  ui.library.hidden = inGame;
  ui.game.hidden = !inGame;
  ui.pauseOverlay.hidden = next !== State.PAUSED;
  ui.result.hidden = next !== State.FINISHED;
  ui.pauseButton.disabled = ![...PAUSABLE_STATES, State.PAUSED].includes(next);
  ui.pauseButton.textContent = next === State.PAUSED ? 'Continuar' : 'Pausar';
  ui.restartButton.disabled = next === State.LOADING;
  if (!PAUSABLE_STATES.includes(next)) setCountdownText('');
  if (next === State.LOADING) setCountdownText('Afinando…');
  const text = message || STATUS_TEXT[next];
  if (text) ui.status.textContent = text;
}

/** Crea una partida nueva a partir de la elección de la biblioteca. */
function createSession({ song, difficulty, practice }) {
  const chart = buildChart(song, difficulty);
  const mode = difficultyModes[difficulty] || difficultyModes.normal;
  const beatMs = chart.beatMs;
  // La cuenta atrás dura al menos 4 pulsos y lo bastante para que la primera
  // gema recorra el sendero entero antes de llegar a la línea dorada.
  const countInBeats = Math.max(4, Math.ceil((chart.travelMs + 200) / beatMs));
  const offsetMs = countInBeats * beatMs;
  const notes = chart.notes.map((note) => ({
    ...note,
    time: offsetMs + note.at,
    end: offsetMs + note.at + note.hold,
    state: 'pending', // pending → hit | holding → done | broken ; pending → missed
  }));
  return {
    song, difficulty, mode, practice, chart, notes,
    beatMs,
    travelMs: chart.travelMs,
    countInBeats,
    offsetMs,
    firstNoteTime: offsetMs,
    endTime: offsetMs + chart.length,
    score: new Scorekeeper(practice),
    holds: new Map(),
    lastBeat: null,
    resumeStepMs: 0,
    countdownText: '',
    backing: null,
  };
}

async function startGame(selection = library.selection()) {
  const token = ++sessionToken;
  $('briefing-status').textContent = '';
  stopSession();
  hideJudgement();
  setState(State.LOADING);
  dressStage(selection.song.id);
  ui.stage.focus({ preventScroll: true });
  // Marcador, escenario y botones de nota a la vista.
  ui.game.scrollIntoView({ block: 'start', behavior: renderer.reducedMotion ? 'auto' : 'smooth' });
  ensureLoop();

  const running = await audio.unlock();
  if (token !== sessionToken) return; // el jugador salió mientras tanto
  useAudioClock = running;
  audio.setBackingLevel(prefs.backingVolume / 100);

  session = createSession(selection);
  session.backing = new BackingScheduler(audio, clock, buildBackingEvents(session.chart, {
    offsetMs: session.offsetMs,
    countInBeats: session.countInBeats,
    guide: session.practice,
    offbeats: session.mode.offbeats,
  }));
  renderer.clear();
  dressStage(session.song.id);
  refreshHud();
  ui.title.textContent = session.song.title;
  ui.modeTag.textContent = `${session.mode.label}${session.practice ? ' · práctica' : ''}`;

  // Pequeño margen negativo: deja tiempo a programar el primer clic.
  const prerollMs = useAudioClock ? audio.scheduleMargin() * 1000 + 120 : 250;
  clock.start(-prerollMs);
  session.backing.start(-prerollMs);
  setState(State.COUNTDOWN);
}

/** Detiene todo lo que suena o corre de la partida actual. */
function stopSession() {
  session?.backing?.stop();
  audio.cutScheduled();
  audio.stopAllPlayerNotes();
  sustaining.clear();
  releaseAllBoardNotes();
  clock.reset();
  session = null;
  for (const timer of timers) window.clearTimeout(timer);
  timers.clear();
  ui.hero.classList.remove('performing', 'beat');
}

function pauseGame(message) {
  if (!session || !PAUSABLE_STATES.includes(state)) return;
  const now = performance.now();
  const wasResuming = state === State.RESUMING;
  clock.pause(now);
  session.backing.stop();
  audio.cutScheduled();
  if (!wasResuming) {
    // Las estelas en curso se valoran en el instante de la pausa.
    const t = clock.songTime(now);
    for (const { note } of [...session.holds.values()]) {
      resolveHold(note, t >= note.end - holdTolerance(note.hold), now);
    }
  }
  audio.stopAllPlayerNotes();
  sustaining.clear();
  releaseAllBoardNotes();
  setState(State.PAUSED, message);
  $('rhythm-resume').focus({ preventScroll: true });
}

async function resumeGame() {
  if (state !== State.PAUSED || !session) return;
  const token = sessionToken;
  if (useAudioClock) await audio.unlock();
  if (token !== sessionToken || state !== State.PAUSED) return;

  const stepMs = Math.min(session.beatMs, 700);
  const marginSec = useAudioClock ? audio.scheduleMargin() : 0.05;
  const frozen = clock.songTime();
  clock.resumeAfter(marginSec + stepMs * 3 / 1000);
  session.resumeStepMs = stepMs;
  const resumeAt = clock.baseTimeFor(frozen);
  for (let beat = 3; beat >= 1; beat -= 1) audio.playTick(resumeAt - beat * stepMs / 1000, true);
  session.backing.start(frozen);
  setState(State.RESUMING);
  ui.stage.focus({ preventScroll: true });
}

function togglePause() {
  if (state === State.PAUSED) resumeGame();
  else pauseGame();
}

function finishGame() {
  const { score, practice, song, difficulty, mode, notes } = session;
  session.backing.stop(); // lo ya programado termina de sonar de forma natural
  audio.stopAllPlayerNotes();
  sustaining.clear();
  releaseAllBoardNotes();
  setState(State.FINISHED);
  ui.progress.value = 100;

  const accuracy = score.accuracy;
  const titles = [[95, '¡Legendario!'], [85, '¡Gran viaje!'], [65, '¡Bien tocado!'], [0, 'Sigue practicando']];
  ui.resultTitle.textContent = practice ? 'Práctica completada' : titles.find(([min]) => accuracy >= min)[1];
  $('rhythm-result-song').textContent = `${song.title} · ${mode.label}`;
  $('rhythm-final-score').textContent = practice ? '—' : score.score.toLocaleString('es-ES');
  $('rhythm-final-score-label').textContent = practice ? 'la práctica no puntúa' : 'puntos';

  const holds = notes.filter((note) => note.hold > 0).length;
  const counts = score.counts;
  const stats = [
    ['Precisión', `${accuracy}%`],
    ['Mejor combo', String(score.bestCombo)],
    ['¡Perfecto!', String(counts.perfect)],
    ['¡Muy bien!', String(counts.great)],
    ['A tiempo', String(counts.good)],
    ['Fallos', String(counts.miss)],
    ['Estelas', `${counts.holds} / ${holds}`],
  ];
  $('rhythm-result-stats').replaceChildren(...stats.map(([term, value]) => {
    const wrapper = document.createElement('div');
    const dt = document.createElement('dt');
    const dd = document.createElement('dd');
    dt.textContent = term;
    dd.textContent = value;
    wrapper.append(dt, dd);
    return wrapper;
  }));

  const recordLine = $('rhythm-record');
  if (practice) {
    recordLine.textContent = 'Desactiva el modo práctica para competir por el récord.';
    recordLine.classList.remove('new-record');
  } else {
    const { record, isNew } = records.save(song.id, difficulty, score.score);
    recordLine.textContent = isNew
      ? `¡Nuevo récord personal! ${record.toLocaleString('es-ES')}`
      : `Récord personal: ${record.toLocaleString('es-ES')}`;
    recordLine.classList.toggle('new-record', isNew);
  }
  library.refresh();
  ui.resultTitle.focus({ preventScroll: true });
}

/** Escenario de la canción: ambiente, túnica del héroe y rótulo. */
function dressStage(songId) {
  renderer.setScene(songId);
  const scene = songId ? sceneFor(songId) : null;
  const tunic = scene?.tunic || 'kokiri';
  // Las notas del héroe brillan con el color de las chispas del escenario.
  ui.hero.style.setProperty('--note-glow', scene?.burst?.[0] || '#edc47a');
  mountHero(ui.heroSprite, tunic);
  ui.heroCaption.textContent = tunic === 'kokiri' ? 'EL HÉROE DEL TIEMPO' : TUNICS[tunic].label.toUpperCase();
}

/** Vuelve a la biblioteca desde cualquier estado, cancelando arranques pendientes. */
function leaveGame() {
  sessionToken += 1;
  stopSession();
  hideJudgement();
  setState(State.LIBRARY, 'Elige una melodía para comenzar.');
  library.refresh();
}

// ---------------------------------------------------------------
// Bucle de fotogramas
// ---------------------------------------------------------------

function ensureLoop() {
  if (!frameId) frameId = requestAnimationFrame(frame);
}

function frame(now) {
  frameId = 0;
  if (state === State.LIBRARY) return;
  const t = clock.songTime(now);

  if (session) {
    if (state === State.RESUMING && clock.msUntilRunning(now) === 0) {
      setState(t < session.firstNoteTime ? State.COUNTDOWN : State.PLAYING, '¡De vuelta al ritmo!');
    }
    if (state === State.COUNTDOWN && t >= session.firstNoteTime) setState(State.PLAYING);
    if (ACTIVE_STATES.includes(state)) advance(t, now);
    updateCountdown(t, now);
    updateProgress(t);
    heroBeat(t);
  }

  renderer.draw(session ? {
    songTime: t,
    progress: Math.max(0, Math.min(1, (t - session.offsetMs) / session.chart.length)),
    travelMs: session.travelMs,
    beatMs: session.beatMs,
    meter: session.chart.meter,
    gridOriginMs: session.offsetMs,
    notes: session.notes,
    lanesDown: input.lanesDown,
    now,
  } : { now });

  if (state === State.PLAYING && t >= session.endTime && !session.notes.some(isLive)) {
    finishGame();
    return;
  }
  if (state !== State.FINISHED) ensureLoop();
}

function isLive(note) {
  return note.state === 'pending' || note.state === 'holding';
}

/** Gemas que pasan la línea sin tocarse y estelas que llegan a su final. */
function advance(t, now) {
  for (const note of session.notes) {
    if (note.state === 'pending' && t > note.time + HIT_WINDOW_MS) {
      note.state = 'missed';
      session.score.miss();
      renderer.miss(note.lane, now);
      showJudgement('Fallo', 'miss', '');
      refreshHud();
    } else if (note.state === 'holding' && t >= note.end) {
      resolveHold(note, true, now);
    }
  }
}

function updateProgress(t) {
  const percentage = Math.max(0, Math.min(100, (t - session.offsetMs) / session.chart.length * 100));
  ui.progress.value = percentage;
  ui.progress.setAttribute('aria-valuetext', `${Math.round(percentage)}% completado`);
}

/** El texto de la cuenta atrás se deriva del reloj: 3, 2, 1 coinciden con los clics. */
function updateCountdown(t, now) {
  let text = '';
  if (state === State.RESUMING) {
    const ms = clock.msUntilRunning(now);
    if (ms > 0) text = String(Math.min(3, Math.ceil(ms / session.resumeStepMs)));
  } else if (ACTIVE_STATES.includes(state)) {
    const { firstNoteTime, beatMs } = session;
    if (t < firstNoteTime) {
      const remaining = Math.ceil((firstNoteTime - t) / beatMs - 1e-6);
      text = remaining > 3 ? 'Prepárate' : String(remaining);
    } else if (t < firstNoteTime + beatMs * 0.9) {
      text = '¡Ya!';
    }
  } else if (state === State.PAUSED) {
    return;
  }
  setCountdownText(text);
}

function setCountdownText(text) {
  if (ui.countdown.textContent === text && ui.countdown.hidden === !text) return;
  ui.countdown.textContent = text;
  ui.countdown.hidden = !text;
  ui.countdown.classList.toggle('is-word', text.length > 2);
  ui.countdown.classList.remove('tick');
  void ui.countdown.offsetWidth; // reinicia la animación en cada número
  ui.countdown.classList.add('tick');
}

/** El héroe se balancea a cada pulso de la canción. */
function heroBeat(t) {
  if (!ACTIVE_STATES.includes(state)) return;
  const beat = Math.floor((t - session.offsetMs) / session.beatMs);
  if (beat === session.lastBeat) return;
  session.lastBeat = beat;
  ui.hero.classList.remove('beat');
  void ui.hero.offsetWidth;
  ui.hero.classList.add('beat');
}

// ---------------------------------------------------------------
// Entradas y valoración
// ---------------------------------------------------------------

/** Algunos navegadores antiguos dan timeStamp en época Unix: se descarta. */
function safeTimestamp(timeStamp) {
  const now = performance.now();
  return timeStamp > 0 && timeStamp <= now + 5 && now - timeStamp < 1000 ? timeStamp : now;
}

function handlePress(lane, timeStamp, { expectRelease }) {
  const playable = session && ACTIVE_STATES.includes(state);
  let note = null;
  let offset = 0;
  if (playable) {
    const t = clock.songTime(safeTimestamp(timeStamp)) - prefs.inputOffsetMs;
    for (const candidate of session.notes) {
      if (candidate.lane !== lane || candidate.state !== 'pending') continue;
      const delta = t - candidate.time;
      if (Math.abs(delta) <= HIT_WINDOW_MS && (!note || Math.abs(delta) < Math.abs(offset))) {
        note = candidate;
        offset = delta;
      }
    }
  }

  playPlayerNote(lane, Boolean(note?.hold && expectRelease), note?.freq ?? nearestPitch(lane));
  if (!playable) return;
  const now = performance.now();
  if (!note) {
    renderer.ghost(lane, now);
    return;
  }

  const grade = gradeFor(offset);
  session.score.hit(grade);
  renderer.hit(lane, grade.id, now);
  if (note.hold > 0) {
    note.state = 'holding';
    session.holds.set(lane, { note, expectRelease });
  } else {
    note.state = 'hit';
  }
  const timing = grade.id === 'perfect' ? '' : offset < 0 ? 'Pronto' : 'Tarde';
  showJudgement(grade.label, grade.id, note.hold > 0 ? 'Mantén pulsado' : timing);
  heroPerform();
  refreshHud();
}

function handleRelease(lane, timeStamp) {
  if (sustaining.delete(lane)) audio.stopPlayerNote(lane);
  if (boardSustaining.delete(lane)) releaseBoardNote(lane);
  const hold = session?.holds.get(lane);
  if (!hold || !hold.expectRelease || !ACTIVE_STATES.includes(state)) return;
  const t = clock.songTime(safeTimestamp(timeStamp)) - prefs.inputOffsetMs;
  resolveHold(hold.note, t >= hold.note.end - holdTolerance(hold.note.hold), performance.now());
}

function resolveHold(note, completed, now) {
  session.holds.delete(note.lane);
  if (sustaining.delete(note.lane)) audio.stopPlayerNote(note.lane);
  if (boardSustaining.delete(note.lane)) releaseBoardNote(note.lane);
  if (completed) {
    note.state = 'done';
    session.score.holdComplete();
    renderer.hit(note.lane, 'perfect', now);
    showJudgement('¡Estela completa!', 'perfect', session.practice ? '' : `+${HOLD_BONUS}`);
  } else {
    note.state = 'broken';
    session.score.holdBroken();
    showJudgement('Estela rota', 'miss', 'Mantén hasta el final');
  }
  refreshHud();
}

function releaseBoardNote(lane) {
  window.dispatchEvent(new CustomEvent('ocarina-board-release', { detail: { note: lane } }));
}

function releaseAllBoardNotes() {
  for (const lane of boardSustaining) releaseBoardNote(lane);
  boardSustaining.clear();
}

/** Las notas del jugador suenan en el navegador o, si se elige, en el buzzer de la placa. */
/**
 * Altura que suena al pulsar un carril sin gema: la de la gema de ese carril
 * más cercana en el tiempo, para que incluso un fallo suene "dentro" de la canción.
 */
function nearestPitch(lane) {
  if (!session) return undefined;
  const t = clock.songTime();
  let best;
  for (const candidate of session.notes) {
    if (candidate.lane !== lane) continue;
    if (!best || Math.abs(candidate.time - t) < Math.abs(best.time - t)) best = candidate;
  }
  return best?.freq;
}

function playPlayerNote(lane, sustain, freq) {
  const board = prefs.noteOutput === 'board' && document.documentElement.dataset.ble === 'connected';
  if (board) {
    // Con `sustain`, la placa mantiene la nota hasta 'ocarina-board-release'.
    window.dispatchEvent(new CustomEvent('ocarina-board-note', { detail: { note: lane, sustain } }));
    if (sustain) boardSustaining.add(lane);
    return;
  }
  // En el navegador suena la altura real de la gema (el buzzer solo conoce
  // las cinco notas de sus botones).
  audio.startPlayerNote(lane, sustain, freq);
  if (sustain) sustaining.add(lane);
}

// ---------------------------------------------------------------
// Marcador y efectos del DOM
// ---------------------------------------------------------------

function refreshHud() {
  if (!session) return;
  const { score, practice } = session;
  ui.score.textContent = practice ? 'Práctica' : score.score.toLocaleString('es-ES');
  ui.combo.textContent = score.combo.toLocaleString('es-ES');
  ui.accuracy.textContent = `${score.accuracy}%`;
  ui.combo.parentElement.classList.toggle('hot', score.combo >= 10);
}

function showJudgement(text, kind, timing) {
  ui.judgementText.textContent = text;
  ui.judgementTiming.textContent = timing || '';
  ui.judgement.className = `rhythm-judgement ${kind}`;
  void ui.judgement.offsetWidth;
  ui.judgement.classList.add('pop');
}

function hideJudgement() {
  ui.judgement.className = 'rhythm-judgement';
}

function later(callback, ms) {
  const timer = window.setTimeout(() => {
    timers.delete(timer);
    callback();
  }, ms);
  timers.add(timer);
}

/** El héroe cierra los ojos y suelta una nota musical al acertar. */
function heroPerform() {
  ui.hero.classList.add('performing');
  later(() => ui.hero.classList.remove('performing'), 280);
  if (ui.hero.querySelectorAll('.hero-note').length > 5) return;
  const note = document.createElement('span');
  note.className = 'hero-note';
  note.textContent = Math.random() < 0.5 ? '♪' : '♫';
  note.style.setProperty('--drift', `${Math.round((Math.random() - 0.5) * 60)}px`);
  note.style.setProperty('--tilt', `${Math.round((Math.random() - 0.5) * 30)}deg`);
  note.addEventListener('animationend', () => note.remove());
  ui.hero.append(note);
  later(() => note.remove(), 1400);
}

// ---------------------------------------------------------------
// Inicialización
// ---------------------------------------------------------------

function initialize() {
  mountHero(ui.heroSprite);
  library = new RhythmLibrary({
    onStart: (selection) => startGame(selection),
    onSettingsChange: (values) => {
      prefs = values;
      audio.setBackingLevel(values.backingVolume / 100);
    },
  });
  library.attach();

  input = new RhythmInput({
    container: $('rhythm-lane-controls'),
    isActive: () => ACTIVE_STATES.includes(state) && !ui.game.hidden,
    onPress: handlePress,
    onRelease: handleRelease,
  });
  input.attach();

  ui.pauseButton.addEventListener('click', togglePause);
  $('rhythm-resume').addEventListener('click', resumeGame);
  ui.restartButton.addEventListener('click', () => startGame());
  $('rhythm-pause-restart').addEventListener('click', () => startGame());
  $('rhythm-retry').addEventListener('click', () => startGame());
  for (const id of ['rhythm-exit', 'rhythm-pause-exit', 'rhythm-library']) {
    $(id).addEventListener('click', () => {
      leaveGame();
      library.focusStart();
    });
  }

  // Atajos: Esc o P pausan y reanudan.
  window.addEventListener('keydown', (event) => {
    if (ui.game.hidden || event.repeat || event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.target instanceof Element && event.target.closest('input, select, textarea')) return;
    if (event.key === 'Escape' || event.key.toLowerCase() === 'p') {
      event.preventDefault();
      togglePause();
    }
  });

  // Mando: Start comienza (en la biblioteca), pausa o continúa, o repite al
  // terminar; Select vuelve a la biblioteca.
  window.addEventListener('ocarina-gamepad-command', (event) => {
    if (ui.page.hidden) return;
    const { command } = event.detail;
    if (command === 'select') {
      if (state === State.LIBRARY) return;
      leaveGame();
      library.focusStart();
    } else if (state === State.LIBRARY) {
      // El navegador solo deja sonar el audio tras tocar la página una vez.
      if (navigator.userActivation && !navigator.userActivation.hasBeenActive) {
        $('briefing-status').textContent = 'Haz clic una vez en la página para activar el sonido.';
        return;
      }
      startGame();
    } else if (state === State.FINISHED) {
      startGame();
    } else if (state === State.PAUSED || PAUSABLE_STATES.includes(state)) {
      togglePause();
    }
  });

  // Salir del modo por cualquier vía (menú, título de la cabecera) detiene la partida.
  window.addEventListener('ocarina-navigate', (event) => {
    if (event.detail.to === 'rhythm') library.refresh();
    else if (event.detail.from === 'rhythm') leaveGame();
  });
  window.addEventListener('ocarina-connection', () => library.refresh());
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pauseGame('Pausa automática: la pestaña quedó en segundo plano.');
  });
  // Si el sistema interrumpe el audio, se pausa para no perder la sincronía.
  audio.onStateChange = (audioState) => {
    if (audioState !== 'running' && useAudioClock) pauseGame('Pausa automática: el audio se interrumpió.');
  };

  setState(State.LIBRARY, 'Elige una melodía para comenzar.');
  // Ayuda para pruebas manuales desde la consola del navegador.
  window.__rhythmGame = {
    get state() { return state; },
    get songTime() { return clock.songTime(); },
    get session() { return session; },
    get audioClock() { return useAudioClock && audio.ctx?.state === 'running'; },
    press: (lane) => handlePress(lane, performance.now(), { expectRelease: true }),
    release: (lane) => handleRelease(lane, performance.now()),
  };
}

// index.html carga su script (barra, conexión y modos) después de este
// archivo: el minijuego se inicia cuando la página ya está completa.
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initialize, { once: true });
else initialize();
})();
