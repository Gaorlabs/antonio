/**
 * Sintetizador Web Audio de melodía tradicional Huanca (Valle del Mantaro):
 * Combina quena/saxofón huanca en escala pentatónica andina, arpa arpegiada y pulso
 * de tinya/bombo con eco sutil de valle. Cero dependencias externas y funciona offline.
 */

export interface HuancaAudioController {
  isPlaying: () => boolean;
  isBlocked: () => boolean;
  tryStart: () => Promise<'playing' | 'blocked'>;
  stop: (fadeSeconds?: number) => void;
}

const NOTE_FREQ: Record<string, number> = {
  G3: 196.0,
  A3: 220.0,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  G4: 392.0,
  A4: 440.0,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  G5: 783.99,
  A5: 880.0,
};

// Motivo festivo de huaylas / santiago huanca (tiempo en segundos, nota, duración)
const MELODY_EVENTS: Array<[number, string, number, number?]> = [
  // Frase A: entrada luminosa
  [0.15, 'E5', 0.24, 0.9],
  [0.41, 'G5', 0.24, 0.95],
  [0.67, 'A5', 0.44, 1.0],
  [1.15, 'G5', 0.21, 0.9],
  [1.38, 'E5', 0.21, 0.9],
  [1.62, 'D5', 0.34, 0.9],
  [1.98, 'C5', 0.24, 0.85],
  [2.24, 'E5', 0.46, 0.95],

  // Frase B: cadencia andina del Mantaro
  [2.82, 'A5', 0.28, 1.0],
  [3.12, 'G5', 0.21, 0.92],
  [3.35, 'E5', 0.21, 0.9],
  [3.58, 'D5', 0.24, 0.9],
  [3.84, 'C5', 0.22, 0.85],
  [4.08, 'D5', 0.24, 0.88],
  [4.34, 'E5', 0.36, 0.95],
  [4.72, 'A4', 0.52, 0.9],

  // Frase C: remate alegre de huaylas
  [5.35, 'C5', 0.19, 0.88],
  [5.56, 'D5', 0.19, 0.9],
  [5.77, 'E5', 0.28, 0.96],
  [6.07, 'G5', 0.28, 0.98],
  [6.37, 'E5', 0.19, 0.9],
  [6.58, 'D5', 0.19, 0.88],
  [6.79, 'C5', 0.23, 0.88],
  [7.04, 'A4', 0.26, 0.85],
  [7.32, 'E5', 0.2, 0.92],
  [7.54, 'A5', 0.85, 1.0],
];

// Arpegios de arpa andina huancaína
const HARP_PATTERNS: Array<[number, string[]]> = [
  [0.15, ['A3', 'E4', 'A4', 'C5']],
  [1.15, ['C4', 'G4', 'C5', 'E5']],
  [1.98, ['G3', 'D4', 'G4', 'D5']],
  [2.82, ['A3', 'E4', 'A4', 'C5']],
  [3.58, ['G3', 'D4', 'G4', 'D5']],
  [4.34, ['A3', 'E4', 'A4', 'E5']],
  [5.35, ['C4', 'G4', 'C5', 'E5']],
  [6.37, ['G3', 'D4', 'G4', 'D5']],
  [7.32, ['A3', 'E4', 'A4', 'C5', 'E5']],
];

export function createHuancaIntroPlayer(): HuancaAudioController {
  let ctx: AudioContext | null = null;
  let masterGain: GainNode | null = null;
  let scheduled = false;
  let playing = false;
  let blocked = false;
  let stopTimer: number | null = null;

  const ensureContext = () => {
    if (ctx) return ctx;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as {webkitAudioContext?: typeof AudioContext})
        .webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();
    return ctx;
  };

  const schedulePerformance = (audioCtx: AudioContext) => {
    if (scheduled) return;
    scheduled = true;

    const now = audioCtx.currentTime + 0.05;

    const master = audioCtx.createGain();
    master.gain.setValueAtTime(0.001, now);
    master.gain.exponentialRampToValueAtTime(0.28, now + 0.35);
    master.connect(audioCtx.destination);
    masterGain = master;

    // Bus de eco cálido de valle
    const delay = audioCtx.createDelay(1.0);
    delay.delayTime.value = 0.24;
    const delayFilter = audioCtx.createBiquadFilter();
    delayFilter.type = 'lowpass';
    delayFilter.frequency.value = 1750;
    const delayFeedback = audioCtx.createGain();
    delayFeedback.gain.value = 0.22;
    const wetGain = audioCtx.createGain();
    wetGain.gain.value = 0.28;

    delay.connect(delayFilter);
    delayFilter.connect(delayFeedback);
    delayFeedback.connect(delay);
    delayFilter.connect(wetGain);
    wetGain.connect(master);

    // 1. Quena / Clarinete Huanca expresivo con vibrato suave
    const playQuenaNote = (
      startOffset: number,
      freq: number,
      duration: number,
      velocity = 1
    ) => {
      const t = now + startOffset;

      const oscMain = audioCtx.createOscillator();
      const oscHarm = audioCtx.createOscillator();
      const lfo = audioCtx.createOscillator();
      const lfoGain = audioCtx.createGain();
      const filter = audioCtx.createBiquadFilter();
      const gain = audioCtx.createGain();

      // Timbre aireado entre quena y saxo cálido
      oscMain.type = 'triangle';
      oscMain.frequency.setValueAtTime(freq * 0.985, t);
      oscMain.frequency.exponentialRampToValueAtTime(freq, t + 0.045);

      oscHarm.type = 'sine';
      oscHarm.frequency.setValueAtTime(freq * 2, t);

      // Vibrato natural en notas largas
      lfo.type = 'sine';
      lfo.frequency.value = 5.4;
      lfoGain.gain.setValueAtTime(0, t);
      lfoGain.gain.linearRampToValueAtTime(duration > 0.3 ? 3.5 : 1.2, t + 0.14);
      lfo.connect(lfoGain);
      lfoGain.connect(oscMain.frequency);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2400, t);
      filter.Q.value = 1.4;

      const peak = 0.22 * velocity;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(peak, t + 0.045);
      gain.gain.setValueAtTime(peak * 0.85, t + Math.max(0.06, duration - 0.07));
      gain.gain.exponentialRampToValueAtTime(0.0001, t + duration + 0.04);

      const harmGain = audioCtx.createGain();
      harmGain.gain.value = 0.25;

      oscMain.connect(filter);
      oscHarm.connect(harmGain);
      harmGain.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      gain.connect(delay);

      oscMain.start(t);
      oscHarm.start(t);
      lfo.start(t);
      oscMain.stop(t + duration + 0.06);
      oscHarm.stop(t + duration + 0.06);
      lfo.stop(t + duration + 0.06);
    };

    // 2. Arpa Andina punteada
    const playHarpPluck = (startOffset: number, freq: number) => {
      const t = now + startOffset;
      const osc = audioCtx.createOscillator();
      const filter = audioCtx.createBiquadFilter();
      const gain = audioCtx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2800, t);
      filter.frequency.exponentialRampToValueAtTime(650, t + 0.55);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.14, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      gain.connect(delay);

      osc.start(t);
      osc.stop(t + 0.7);
    };

    // 3. Tinya / Bombo tradicional huanca
    const playTinyaBeat = (startOffset: number, accent = 1) => {
      const t = now + startOffset;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(128, t);
      osc.frequency.exponentialRampToValueAtTime(48, t + 0.14);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.26 * accent, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);

      osc.connect(gain);
      gain.connect(master);

      osc.start(t);
      osc.stop(t + 0.22);
    };

    // Programar melodía
    for (const [offset, note, dur, vel] of MELODY_EVENTS) {
      const freq = NOTE_FREQ[note];
      if (freq) playQuenaNote(offset, freq, dur, vel ?? 1);
    }

    // Programar arpa
    for (const [offset, chord] of HARP_PATTERNS) {
      chord.forEach((n, idx) => {
        const freq = NOTE_FREQ[n];
        if (freq) playHarpPluck(offset + idx * 0.085, freq);
      });
    }

    // Programar pulso rítmico de tinya (estilo huaylas alegre)
    for (let beat = 0.15; beat < 7.9; beat += 0.52) {
      playTinyaBeat(beat, 1);
      if (beat + 0.26 < 8.0) {
        playTinyaBeat(beat + 0.26, 0.45);
      }
    }

    // Cierre limpio al finalizar los ~8.5s
    master.gain.setValueAtTime(0.28, now + 7.6);
    master.gain.exponentialRampToValueAtTime(0.0001, now + 8.5);
    stopTimer = window.setTimeout(() => {
      playing = false;
    }, 8600);
  };

  const tryStart = async (): Promise<'playing' | 'blocked'> => {
    const audioCtx = ensureContext();
    if (!audioCtx) {
      blocked = true;
      return 'blocked';
    }
    try {
      if (audioCtx.state === 'suspended') {
        await audioCtx.resume();
      }
      if (audioCtx.state !== 'running') {
        blocked = true;
        playing = false;
        return 'blocked';
      }
      blocked = false;
      playing = true;
      schedulePerformance(audioCtx);
      return 'playing';
    } catch {
      blocked = true;
      playing = false;
      return 'blocked';
    }
  };

  const stop = (fadeSeconds = 0.35) => {
    if (stopTimer !== null) {
      window.clearTimeout(stopTimer);
      stopTimer = null;
    }
    playing = false;
    if (!ctx) return;
    const activeCtx = ctx;
    if (masterGain) {
      const now = activeCtx.currentTime;
      try {
        masterGain.gain.cancelScheduledValues(now);
        masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
        masterGain.gain.exponentialRampToValueAtTime(0.0001, now + fadeSeconds);
      } catch {
        // Ignorar si ya cerró
      }
    }
    window.setTimeout(() => {
      activeCtx.close().catch(() => {});
      if (ctx === activeCtx) {
        ctx = null;
        masterGain = null;
        scheduled = false;
      }
    }, Math.round(fadeSeconds * 1000) + 60);
  };

  return {
    isPlaying: () => playing,
    isBlocked: () => blocked,
    tryStart,
    stop,
  };
}
