// Sendero de las melodías. Secciones del código original de la ampliación.
// Los módulos se agrupan para que index.html también funcione abierto como archivo local.
((getLayout, catalog) => {
  'use strict';
  const modules = {};

  // song-library.js
  modules['song-library'] = (() => {
    /*
     * Biblioteca de patrones jugables del Sendero de las melodías.
     * Cada patrón usa cinco carriles: L, R, X, Y y A (índices 0 a 4).
     * Las gemas se generan con las partituras de Música de Ocarina of Time.
     */
    // Un pulso de referencia por partitura (ms). Las gemas usan las duraciones
    // exactas del catálogo, incluidas las subdivisiones y los silencios.
    const metadata = [
      ['zelda-lullaby', 'Castillo de Hyrule', 1, '#f1d68b', 500],
      ['epona-song', 'Pradera de Hyrule', 1, '#d8b979', 500],
      ['sarias-song', 'Bosque Kokiri', 2, '#a9d58e', 500],
      ['sun-song', 'Cementerio Kakariko', 2, '#f2cb70', 500],
      ['storms-song', 'Molino de Kakariko', 2, '#a5cbe0', 500],
      ['time-song', 'Templo del Tiempo', 2, '#d5b0e6', 500],
      ['minuet-forest', 'Templo del Bosque', 3, '#9bcc83', 600],
      ['bolero-fire', 'Templo del Fuego', 3, '#ee9a72', 484],
      ['serenade-water', 'Templo del Agua', 2, '#91c8e5', 706],
      ['nocturne-shadow', 'Templo de las Sombras', 3, '#c2a2df', 480],
      ['requiem-spirit', 'Templo del Espíritu', 2, '#e4a675', 500],
      ['prelude-light', 'Templo del Tiempo', 2, '#f0dc94', 750],
      ['healing-song', 'Cascada del Molino', 2, '#8ed1c5', 600],
    ];
    const songs = catalog.map((score, index) => {
      const [id, region, difficulty, color, beatMs] = metadata[index];
      return {
        id, region, difficulty, color, beatMs, bpm: Math.round(60_000 / beatMs),
        title: score.name, motif: score.keys, pitches: score.notes, durations: score.durations,
      };
    });

    const laneNames = ['L', 'R', 'X', 'Y', 'A'];
    const laneColors = ['#e5a575', '#a9d58e', '#91c8e5', '#d5b0e6', '#f1d68b'];
    /** Frecuencias (Hz) de cada carril: Re, Fa, La, Si y Re agudo, como el resto de la app. */
    const laneFrequencies = [294, 349, 440, 494, 587];
    /** Nivel propio de cada melodía (1 a 3 estrellas). */
    const difficultyNames = ['', 'Fácil', 'Media', 'Experta'];

    /**
     * Modos de dificultad elegibles. Cambian la velocidad visual de las gemas.
     */
    const difficultyModes = {
      easy: {
        id: 'easy', label: 'Aprendiz', detail: 'carril tranquilo',
        travelMs: 2600,
      },
      normal: {
        id: 'normal', label: 'Viajero', detail: 'ritmo equilibrado',
        travelMs: 2200,
      },
      hard: {
        id: 'hard', label: 'Héroe', detail: 'ritmo experto',
        travelMs: 1800,
      },
    };

    /**
     * Convierte la partitura completa en una pista de cinco carriles.
     * Los tiempos (`at`, `hold`) están en milisegundos desde la primera nota;
     * el juego añade la cuenta atrás por delante.
     */
    function buildChart(song, difficultyId) {
      const mode = difficultyModes[difficultyId] || difficultyModes.normal;
      const { beatMs } = song;
      // Conserva los carriles de la secuencia inicial. Estima el registro para
      // los carriles que faltan y asigna las notas nuevas por proximidad tonal.
      const shifts = song.motif.map((lane, index) => song.pitches[index] / laneFrequencies[lane])
        .sort((a, b) => a - b);
      const shift = shifts[Math.floor(shifts.length / 2)];
      const pitchByLane = laneFrequencies.map((freq) => freq * shift);
      const knownPitches = new Map();
      song.motif.forEach((lane, index) => {
        const freq = song.pitches[index];
        pitchByLane[lane] = freq;
        if (!knownPitches.has(freq)) knownPitches.set(freq, lane);
      });
      function nearestLane(freq) {
        const exact = knownPitches.get(freq);
        if (exact !== undefined) return exact;
        const distances = pitchByLane.map(pitch => Math.abs(Math.log2(pitch / freq)));
        return distances.indexOf(Math.min(...distances));
      }

      const notes = [];
      let length = 0;
      song.pitches.forEach((freq, index) => {
        const duration = song.durations[index];
        if (freq > 0) {
          const lane = song.motif[index] ?? nearestLane(freq);
          const hold = duration > beatMs ? duration - Math.min(100, duration * 0.15) : 0;
          notes.push({ id: notes.length, lane, freq, duration, at: length, hold });
        }
        length += duration;
      });
      return {
        notes,
        beatMs,
        travelMs: mode.travelMs,
        length,
        stats: {
          notes: notes.length,
          holds: notes.filter((note) => note.hold > 0).length,
          durationMs: length,
        },
      };
    }

    return { songs, laneNames, laneColors, laneFrequencies, difficultyNames, difficultyModes, buildChart };
  })();

  // rhythm-scoring.js
  modules['rhythm-scoring'] = (() => {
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
    const RECORDS_KEY = 'ocarina-rhythm-records-partituras-v1';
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

    return { GRADES, HIT_WINDOW_MS, HOLD_BONUS, gradeFor, holdTolerance, Scorekeeper, records, settings };
  })();

  // rhythm-clock.js
  modules['rhythm-clock'] = (() => {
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

    return { SongClock };
  })();

  // rhythm-accompaniment.js
  modules['rhythm-accompaniment'] = (() => {
    /*
     * Genera el acompañamiento de una partida como una lista de eventos en
     * tiempo de canción (ms). No toca la melodía del jugador: solo marca el
     * pulso y la armonía, para que las notas propias se oigan con claridad.
     *
     *   tick   → clics de la cuenta atrás (los tres últimos, acentuados)
     *   pad    → colchón de raíz y quinta al inicio de cada compás
     *   bass   → bajo en los tiempos 1 y 3
     *   shaker → percusión ligera en los tiempos 2 y 4
     *   guide  → melodía guía muy suave, solo en modo práctica
     */
    function buildBackingEvents(chart, { offsetMs, countInBeats, guide = false }) {
      const beat = chart.beatMs;
      const events = [];

      for (let index = 0; index < countInBeats; index += 1) {
        events.push({ at: index * beat, kind: 'tick', accent: index >= countInBeats - 3 });
      }

      // La nota que suena o acaba de sonar da la raíz armónica.
      const pitchAt = (time) => {
        let freq = chart.notes[0].freq;
        for (const note of chart.notes) {
          if (note.at > time + 1) break;
          freq = note.freq;
        }
        return freq;
      };

      const totalBeats = Math.ceil(chart.length / beat);
      for (let index = 0; index < totalBeats; index += 1) {
        const at = offsetMs + index * beat;
        const root = pitchAt(index * beat) / 2;
        if (index % 4 === 0) {
          events.push({ at, kind: 'pad', freq: root / 2, dur: Math.min(4, totalBeats - index) * beat / 1000 });
        }
        if (index % 2 === 0) events.push({ at, kind: 'bass', freq: root, dur: beat * 0.8 / 1000 });
        else events.push({ at, kind: 'shaker', accent: true });
      }

      if (guide) {
        for (const note of chart.notes) {
          events.push({
            at: offsetMs + note.at,
            kind: 'guide',
            freq: note.freq,
            dur: note.duration / 1000,
          });
        }
      }

      return events.sort((a, b) => a.at - b.at);
    }

    return { buildBackingEvents };
  })();

  // rhythm-audio.js
  modules['rhythm-audio'] = (() => {
    const { laneFrequencies } = modules['song-library'];

    /*
     * Audio del Sendero de las melodías (Web Audio, sin dependencias).
     *
     * Mezcla:
     *   acompañamiento ─► duck ─┐
     *   metrónomo ──────────────┼─► compresor ─► salida
     *   notas del jugador ──────┘
     *
     * - El acompañamiento es suave (bajo, colchón y percusión ligera) y NO toca
     *   la melodía del jugador, salvo la guía opcional del modo práctica.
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
          guide: () => this.guide(at, event.freq, event.dur),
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
        filter.frequency.value = 900;
        gain.gain.setValueAtTime(0.0001, at);
        gain.gain.linearRampToValueAtTime(0.045, at + Math.min(0.35, dur * 0.3));
        gain.gain.setValueAtTime(0.045, at + dur * 0.7);
        gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
        filter.connect(gain).connect(this.backingBus);
        // Raíz y quinta: colchón armónico que no compite con la melodía.
        const oscillators = [freq, freq * 1.5].map((hz) => {
          const osc = this.ctx.createOscillator();
          osc.type = 'triangle';
          osc.frequency.value = hz;
          osc.connect(filter);
          osc.start(at);
          osc.stop(at + dur + 0.05);
          return osc;
        });
        return [...oscillators, filter, gain];
      }

      guide(at, freq, dur) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        this.envelope(gain, at, 0.06, 0.02, Math.max(0.18, dur));
        osc.connect(gain).connect(this.backingBus);
        osc.start(at);
        osc.stop(at + dur + 0.1);
        return [osc, gain];
      }

      // ---------------------------------------------------------------
      // Notas del jugador: suenan al instante y por encima de la mezcla.
      // ---------------------------------------------------------------

      /** Toca la nota de un carril. Si `sustain` es true, suena hasta stopPlayerNote(). */
      startPlayerNote(lane, sustain, note) {
        if (!this.ctx || this.ctx.state !== 'running') return;
        this.stopPlayerNote(lane);
        const ctx = this.ctx;
        const at = ctx.currentTime;
        const freq = note?.freq ?? laneFrequencies[lane];
        const duration = (note?.duration ?? 360) / 1000;
        const gain = ctx.createGain();
        const body = ctx.createOscillator();
        const breath = ctx.createOscillator();
        const breathGain = ctx.createGain();
        const vibrato = ctx.createOscillator();
        const vibratoDepth = ctx.createGain();

        // Timbre de ocarina: seno puro con un leve armónico y vibrato tardío.
        body.type = 'sine';
        body.frequency.value = freq;
        breath.type = 'triangle';
        breath.frequency.value = freq * 2;
        breathGain.gain.value = 0.12;
        vibrato.frequency.value = 5.5;
        vibratoDepth.gain.setValueAtTime(0, at);
        vibratoDepth.gain.linearRampToValueAtTime(freq * 0.006, at + 0.25);
        vibrato.connect(vibratoDepth).connect(body.frequency);

        gain.gain.setValueAtTime(0.0001, at);
        gain.gain.linearRampToValueAtTime(0.34, at + 0.006);
        if (sustain) {
          gain.gain.setTargetAtTime(0.24, at + 0.05, 0.08);
        } else {
          gain.gain.exponentialRampToValueAtTime(0.0001, at + Math.max(0.02, duration - 0.02));
        }
        body.connect(gain);
        breath.connect(breathGain).connect(gain);
        gain.connect(this.playerBus);

        const end = at + (sustain ? 6 : duration); // límite de seguridad de una nota sostenida
        for (const osc of [body, breath, vibrato]) {
          osc.start(at);
          osc.stop(end);
        }
        const voice = { oscillators: [body, breath, vibrato], gain };
        body.onended = () => {
          if (this.playerVoices.get(lane) === voice) this.playerVoices.delete(lane);
          gain.disconnect();
        };
        this.playerVoices.set(lane, voice);
        this.duck();
      }

      /** Suelta la nota sostenida de un carril con un final breve. */
      stopPlayerNote(lane) {
        const voice = this.playerVoices.get(lane);
        if (!voice || !this.ctx) return;
        this.playerVoices.delete(lane);
        const at = this.ctx.currentTime;
        voice.gain.gain.cancelScheduledValues(at);
        voice.gain.gain.setTargetAtTime(0.0001, at, 0.025);
        for (const osc of voice.oscillators) {
          try { osc.stop(at + 0.15); } catch { /* Ya se detuvo. */ }
        }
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

    return { RhythmAudio, BackingScheduler };
  })();

  // hero-sprite.js
  modules['hero-sprite'] = (() => {
    /*
     * Héroe en pixel art (32 × 40) dibujado como SVG en línea: sin imágenes
     * remotas ni dependencias. Cada carácter del mapa es un píxel; el punto
     * es transparente. Para retocarlo, edita HERO_PIXELS manteniendo 32 columnas.
     *
     * Tiene dos fotogramas: reposo (ojos abiertos) y "tocando" (ojos cerrados),
     * que se alternan con la clase CSS `.performing` del contenedor.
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
    function pathsFor(rows, originX = 0, originY = 0) {
      const byColor = new Map();
      rows.forEach((row, y) => {
        let x = 0;
        while (x < row.length) {
          const char = row[x];
          let end = x + 1;
          while (end < row.length && row[end] === char) end += 1;
          if (char !== '.') {
            const d = `M${originX + x} ${originY + y}h${end - x}v1h${x - end}z`;
            byColor.set(char, (byColor.get(char) || '') + d);
          }
          x = end;
        }
      });
      return [...byColor].map(([char, d]) => `<path fill="${PALETTE[char]}" d="${d}"/>`).join('');
    }

    /** Crea el SVG del héroe. Es decorativo: el texto alternativo lo da el contenedor. */
    function createHeroSvg() {
      const closedRows = CLOSED_EYES.map((pattern) => `${pattern}......${pattern}`);
      const template = document.createElement('template');
      template.innerHTML = `
        <svg class="pixel-hero" viewBox="0 0 32 40" width="32" height="40" aria-hidden="true" focusable="false" shape-rendering="crispEdges">
          <g class="hero-body">${pathsFor(HERO_PIXELS)}</g>
          <g class="hero-eyes-closed">${pathsFor(closedRows, 10, 16)}</g>
        </svg>`;
      return template.content.firstElementChild;
    }

    /** Sustituye el contenido de `container` por el héroe. */
    function mountHero(container) {
      container.replaceChildren(createHeroSvg());
    }

    return { createHeroSvg, mountHero };
  })();

  // rhythm-input.js
  modules['rhythm-input'] = (() => {
    const { laneColors, laneNames } = modules['song-library'];

    /*
     * Entradas del minijuego: teclado (L R X Y A), botones táctiles y los
     * botones de la ESP32 recibidos por Bluetooth LE.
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
        window.addEventListener('ocarina-gamepad-note', ({ detail: { nota, pulsado } }) => {
          const ahora = performance.now();
          if (pulsado) this.press(nota, ahora, 'gamepad', true);
          else this.release(nota, ahora, 'gamepad');
        });
        window.addEventListener('blur', () => this.releaseAll());
        // Máscara de botones de la placa: un bit por carril (pulsado = 1).
        window.addEventListener('ocarina-buttons', (event) => this.boardButtons(event.detail.mask, event.detail.initial));
      }

      createButtons() {
        this.buttons = laneNames.map((name, lane) => {
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'lane-button';
          button.dataset.gameLane = String(lane);
          button.style.setProperty('--lane-color', laneColors[lane]);
          button.innerHTML = `<span class="lane-orb" aria-hidden="true"></span><kbd>${name}</kbd>`;
          button.setAttribute('aria-label', `Nota ${name}`);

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
      }

      updateLabels() {
        this.buttons.forEach((button, lane) => {
          const label = getLayout().labels[lane];
          button.querySelector('kbd').textContent = label;
          button.setAttribute('aria-label', `Nota ${label}`);
        });
      }

      keyDown(event) {
        if (!this.isActive() || event.ctrlKey || event.altKey || event.metaKey) return;
        if (event.target instanceof Element && event.target.closest('input, select, textarea, [contenteditable]')) return;
        const lane = getLayout().input.indexOf(event.key.toLowerCase());
        if (lane < 0) return;
        event.preventDefault();
        if (event.repeat) return;
        this.press(lane, event.timeStamp, 'keyboard', true);
      }

      keyUp(event) {
        const lane = getLayout().input.indexOf(event.key.toLowerCase());
        if (lane >= 0) this.release(lane, event.timeStamp, 'keyboard');
      }

      boardButtons(mask, initial = false) {
        const previous = this.boardMask;
        this.boardMask = mask;
        const active = !initial && this.isActive();
        const now = performance.now();
        for (let lane = 0; lane < laneNames.length; lane += 1) {
          const bit = 1 << lane;
          if (active && mask & bit && !(previous & bit)) this.press(lane, now, 'board', true);
          if (!(mask & bit) && previous & bit) this.release(lane, now, 'board');
        }
      }

      press(lane, timeStamp, source, expectRelease) {
        if (!this.isActive() || this.down[lane]) return; // ya pulsado por otra fuente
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

    return { RhythmInput };
  })();

  // rhythm-library.js
  modules['rhythm-library'] = (() => {
    const { buildChart, difficultyModes, difficultyNames, laneColors, songs } = modules['song-library'];
    const { records, settings } = modules['rhythm-scoring'];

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
          `${song.title} ${song.region}`.toLocaleLowerCase('es').includes(query));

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
        $('briefing-region').textContent = song.region;
        $('briefing-mode').textContent = `${mode.label} · ${mode.detail}`;
        $('briefing-practice').textContent = this.prefs.practice ? 'Práctica: sin puntuación, con melodía guía' : 'Con puntuación y récord';
        $('briefing-practice').classList.toggle('is-practice', this.prefs.practice);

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
          const chip = element('span', 'motif-chip', getLayout().labels[lane]);
          chip.style.setProperty('--lane-color', laneColors[lane]);
          return chip;
        }));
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

    return { RhythmLibrary };
  })();

  // rhythm-renderer.js
  modules['rhythm-renderer'] = (() => {
    const { laneColors, laneNames } = modules['song-library'];

    /*
     * Escenario 2D del minijuego: cielo de Hyrule, sendero en perspectiva,
     * líneas de pulso, gemas, estelas de notas sostenidas, receptores de la
     * línea dorada y efectos de acierto.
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
        this.backdrop = document.createElement('canvas');
        this.size = { w: 0, h: 0, ratio: 1 };
        this.layout = null;
        this.stars = [];
        this.particles = [];
        this.rings = [];
        this.laneFlash = new Array(LANES).fill(-1e9);
        this.lastSpark = new Array(LANES).fill(-1e9);
        this.lightColors = laneColors.map((color) => lighten(color, 0.55));
        this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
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

      paintBackdrop() {
        const { w, h, ratio } = this.size;
        const L = this.layout;
        this.backdrop.width = this.canvas.width;
        this.backdrop.height = this.canvas.height;
        const ctx = this.backdrop.getContext('2d');
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

        const sky = ctx.createLinearGradient(0, 0, 0, h);
        sky.addColorStop(0, '#0d1a1c');
        sky.addColorStop(L.horizon / h, '#22392f');
        sky.addColorStop(Math.min(1, L.horizon / h + 0.02), '#18291f');
        sky.addColorStop(1, '#0e1813');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, w, h);

        // Resplandor en el punto de fuga, donde toca el héroe.
        const glow = ctx.createRadialGradient(L.center, L.horizon, 4, L.center, L.horizon, w * 0.45);
        glow.addColorStop(0, '#f1d68b40');
        glow.addColorStop(1, '#f1d68b00');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, w, h);

        // Dos capas de montañas para dar profundidad.
        const ridge = (points, color) => {
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.moveTo(0, L.horizon);
          for (const [x, y] of points) ctx.lineTo(w * x, L.horizon - L.horizon * y);
          ctx.lineTo(w, L.horizon);
          ctx.closePath();
          ctx.fill();
        };
        ridge([[0, 0.28], [0.12, 0.5], [0.24, 0.3], [0.36, 0.58], [0.47, 0.34], [0.6, 0.52], [0.74, 0.3], [0.86, 0.55], [1, 0.32]], '#1a2c28');
        ridge([[0, 0.12], [0.1, 0.22], [0.2, 0.1], [0.32, 0.26], [0.42, 0.12], [0.58, 0.14], [0.68, 0.3], [0.8, 0.12], [0.92, 0.24], [1, 0.1]], '#223a30');

        // Bruma sobre el horizonte.
        const mist = ctx.createLinearGradient(0, L.horizon - 24, 0, L.horizon + 30);
        mist.addColorStop(0, '#9fb08a00');
        mist.addColorStop(0.5, '#9fb08a1c');
        mist.addColorStop(1, '#9fb08a00');
        ctx.fillStyle = mist;
        ctx.fillRect(0, L.horizon - 24, w, 54);

        // Viñeta.
        const vignette = ctx.createRadialGradient(w / 2, h * 0.55, h * 0.3, w / 2, h * 0.55, Math.max(w, h) * 0.85);
        vignette.addColorStop(0, '#00000000');
        vignette.addColorStop(1, '#0000008c');
        ctx.fillStyle = vignette;
        ctx.fillRect(0, 0, w, h);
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
        ctx.drawImage(this.backdrop, 0, 0, w, h);
        this.drawStars(view.now);
        this.drawRoad();
        if (view.notes) {
          this.drawBeatLines(view);
          this.drawLaneGlow(view);
          this.drawHitZone(view);
          this.drawNotes(view);
        } else {
          this.drawHitZone({ lanesDown: [], now: view.now });
        }
        this.drawEffects(view.now);
      }

      drawStars(now) {
        const { ctx } = this;
        ctx.fillStyle = '#ffeab2';
        for (const star of this.stars) {
          ctx.globalAlpha = this.reducedMotion ? 0.55 : 0.25 + (Math.sin(now / 700 + star.phase) + 1) * 0.3;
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
        const fill = ctx.createLinearGradient(0, L.horizon, 0, L.target);
        fill.addColorStop(0, '#16231d00');
        fill.addColorStop(0.35, '#16231dcc');
        fill.addColorStop(1, '#101a15f2');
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
        const { beatMs, gridOriginMs, songTime, travelMs } = view;
        const first = Math.ceil((songTime - travelMs * 0.1 - gridOriginMs) / beatMs);
        const last = Math.floor((songTime + travelMs - gridOriginMs) / beatMs);
        for (let k = first; k <= last; k += 1) {
          const progress = this.progressOf(gridOriginMs + k * beatMs, view);
          if (progress < 0 || progress > 1.1) continue;
          const n = this.depth(progress);
          const left = this.point(0, n, 0);
          const right = this.point(LANES - 1, n, 1);
          const bar = ((k % 4) + 4) % 4 === 0;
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
          ctx.font = `700 ${Math.max(10, r * 0.72)}px system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(getLayout().labels[lane], 0, 1);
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
          ctx.font = `800 ${Math.max(9, r * 0.78)}px system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(getLayout().labels[lane], 0, r * 0.06);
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
        this.particles = [];
        this.rings = [];
        this.laneFlash.fill(-1e9);
      }
    }

    return { RhythmRenderer };
  })();

  // rhythm-game.js
  (() => {
    const { buildChart, difficultyModes } = modules['song-library'];
    const { buildBackingEvents } = modules['rhythm-accompaniment'];
    const { BackingScheduler, RhythmAudio } = modules['rhythm-audio'];
    const { SongClock } = modules['rhythm-clock'];
    const { mountHero } = modules['hero-sprite'];
    const { RhythmInput } = modules['rhythm-input'];
    const { RhythmLibrary } = modules['rhythm-library'];
    const { RhythmRenderer } = modules['rhythm-renderer'];
    const { HIT_WINDOW_MS, HOLD_BONUS, Scorekeeper, gradeFor, holdTolerance, records, settings } = modules['rhythm-scoring'];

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
    const timers = new Set();     // temporizadores puramente visuales
    let library;
    let input;

    // ---------------------------------------------------------------
    // Máquina de estados y vistas
    // ---------------------------------------------------------------

    function setState(next, message) {
      const wasActive = ACTIVE_STATES.includes(state);
      state = next;
      if (wasActive && !ACTIVE_STATES.includes(next)) {
        input?.releaseAll();
        window.dispatchEvent(new Event('ocarina-board-silence'));
      }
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
      stopSession();
      hideJudgement();
      setState(State.LOADING);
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
      }));
      renderer.clear();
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
        if (ACTIVE_STATES.includes(state)) advance(t - prefs.inputOffsetMs, now);
        updateCountdown(t, now);
        updateProgress(t);
        heroBeat(t);
      }

      renderer.draw(session ? {
        songTime: t,
        travelMs: session.travelMs,
        beatMs: session.beatMs,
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
      if (!session || !ACTIVE_STATES.includes(state)) return;
      let note = null;
      let offset = 0;
      {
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

      playPlayerNote(lane, Boolean(note?.hold && expectRelease), note);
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
      const hold = session?.holds.get(lane);
      if (!hold || !hold.expectRelease || !ACTIVE_STATES.includes(state)) return;
      const t = clock.songTime(safeTimestamp(timeStamp)) - prefs.inputOffsetMs;
      resolveHold(hold.note, t >= hold.note.end - holdTolerance(hold.note.hold), performance.now());
    }

    function resolveHold(note, completed, now) {
      session.holds.delete(note.lane);
      if (sustaining.delete(note.lane)) audio.stopPlayerNote(note.lane);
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

    /** Las notas del jugador suenan en el navegador o, si se elige, en el buzzer de la placa. */
    function playPlayerNote(lane, sustain, note) {
      const board = prefs.noteOutput === 'board' && document.documentElement.dataset.ble === 'connected';
      if (board) {
        window.dispatchEvent(new CustomEvent('ocarina-board-note', { detail: { note: lane } }));
        return;
      }
      audio.startPlayerNote(lane, sustain, note);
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
        isActive: () => ACTIVE_STATES.includes(state) && !ui.page.hidden && !ui.game.hidden,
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
        if (ui.page.hidden || ui.game.hidden || event.repeat || event.ctrlKey || event.altKey || event.metaKey) return;
        if (event.target instanceof Element && event.target.closest('input, select, textarea')) return;
        if (event.key === 'Escape' || event.key.toLowerCase() === 'p') {
          event.preventDefault();
          togglePause();
        }
      });

      // Salir del modo por cualquier vía (menú, título de la cabecera) detiene la partida.
      window.addEventListener('ocarina-navigate', (event) => {
        if (event.detail.to === 'rhythm') {
          input.updateLabels();
          $('rhythm-key-hint').replaceChildren(...getLayout().labels.map((label) => {
            const key = document.createElement('kbd');
            key.textContent = label;
            return key;
          }));
          library.refresh();
        }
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

    initialize();
  })();

})(() => keyboardModes[keyboardMode], catalog);
