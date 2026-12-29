// =========================================================================
// Procedural Retro Web Audio Synthesizer (Zero External Assets)
// =========================================================================

let audioCtx = null;
let isMuted = false;

export function ensureAudio() {
  if (isMuted) return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function setMuted(muted) {
  isMuted = !!muted;
  return isMuted;
}

export function getMuted() {
  return isMuted;
}

function playTone(freq, endFreq, dur, type = 'square', vol = 0.14) {
  const ctx = ensureAudio();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur);
  } catch (_) {}
}

function playNoise(dur, vol = 0.16, filterFreq = 1200) {
  const ctx = ensureAudio();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
  } catch (_) {}
}

export const sfx = {
  whoosh: () => playNoise(0.09, 0.08, 1600),
  charge: (power = 0.5) => {
    const p = Math.max(0, Math.min(1, power));
    const dur = 0.05 + p * 0.12;
    playTone(140 + p * 80, 320 + p * 460, dur, 'triangle', 0.08 + p * 0.06);
    if (p >= 0.4) {
      playTone(210 + p * 90, 480 + p * 540, dur * 0.9, 'sawtooth', 0.04 + p * 0.05);
    }
  },
  slashRelease: (power = 0.5) => {
    const p = Math.max(0, Math.min(1, power));
    playNoise(0.11 + p * 0.1, 0.12 + p * 0.14, 1800 - p * 600);
    playTone(190 + p * 90, 58, 0.11 + p * 0.08, 'sawtooth', 0.1 + p * 0.12);
  },
  footstep: () => {
    playNoise(0.04, 0.035, 650);
    playTone(105, 58, 0.045, 'triangle', 0.025);
  },
  hitLight: () => {
    playNoise(0.09, 0.18, 1800);
    playTone(210, 65, 0.08, 'square', 0.14);
  },
  hitHeavy: () => {
    playNoise(0.16, 0.28, 950);
    playTone(150, 38, 0.16, 'sawtooth', 0.22);
  },
  block: () => {
    playTone(520, 260, 0.08, 'triangle', 0.14);
    playNoise(0.06, 0.1, 2400);
  },
  guardBreak: () => {
    playNoise(0.22, 0.26, 2200);
    playTone(620, 110, 0.22, 'sawtooth', 0.2);
  },
  parry: () => {
    playTone(880, 1420, 0.16, 'square', 0.18);
    playTone(1320, 1760, 0.2, 'triangle', 0.15);
  },
  jump: () => playTone(180, 440, 0.12, 'square', 0.09),
  roll: () => {
    playNoise(0.14, 0.11, 900);
    playTone(260, 110, 0.12, 'triangle', 0.08);
  },
  bounce: () => {
    playTone(110, 45, 0.15, 'sawtooth', 0.2);
    playNoise(0.12, 0.18, 700);
  },
  ex: () => {
    playTone(320, 960, 0.22, 'sawtooth', 0.16);
    playTone(640, 1280, 0.25, 'square', 0.12);
  },
  secondWind: () => {
    [330, 440, 659, 988].forEach((f, i) =>
      setTimeout(() => playTone(f, f * 1.12, 0.22, 'sawtooth', 0.14), i * 60)
    );
  },
  pickup: () => {
    playTone(523, 784, 0.1, 'square', 0.12);
    setTimeout(() => playTone(784, 1046, 0.14, 'square', 0.12), 75);
  },
  zoneClear: () => {
    [440, 554, 659, 880].forEach((f, idx) =>
      setTimeout(() => playTone(f, f * 1.02, 0.15, 'square', 0.12), idx * 80)
    );
  },
  levelClear: () => {
    [392, 523, 659, 784, 1046].forEach((f, idx) =>
      setTimeout(() => playTone(f, f * 1.03, 0.2, 'square', 0.13), idx * 95)
    );
  },
  skillLearn: () => {
    [523, 659, 784, 1046, 1318].forEach((f, idx) =>
      setTimeout(() => playTone(f, f * 1.01, 0.16, 'triangle', 0.16), idx * 65)
    );
  },
  uiClick: () => playTone(660, 880, 0.05, 'square', 0.07),
  locked: () => playTone(160, 100, 0.1, 'sawtooth', 0.09),
  ko: () => {
    playTone(240, 40, 0.55, 'sawtooth', 0.24);
    playNoise(0.45, 0.25, 650);
  },
  carHorn: () => {
    playTone(390, 385, 0.14, 'sawtooth', 0.09);
    playTone(490, 484, 0.14, 'triangle', 0.09);
    setTimeout(() => {
      playTone(390, 385, 0.18, 'sawtooth', 0.1);
      playTone(490, 484, 0.18, 'triangle', 0.1);
    }, 150);
  },
  carPass: () => {
    playNoise(0.28, 0.11, 520);
    playTone(135, 58, 0.34, 'sawtooth', 0.07);
  },
  carCrash: () => {
    playNoise(0.28, 0.28, 1300);
    playTone(145, 34, 0.26, 'sawtooth', 0.22);
  },
  fallingWhistle: () => {
    playTone(680, 240, 0.35, 'triangle', 0.055);
  },
  potBreak: () => {
    playNoise(0.14, 0.18, 3200);
    playTone(1450, 720, 0.09, 'square', 0.08);
    setTimeout(() => playTone(1120, 560, 0.08, 'triangle', 0.07), 35);
  },
  trashSplat: () => {
    playTone(110, 42, 0.16, 'triangle', 0.16);
    playNoise(0.14, 0.14, 1500);
  },
  // Sifu 3rd-Person Combat SFX
  deflect: () => {
    playTone(1040, 1680, 0.13, 'triangle', 0.2);
    playTone(620, 1240, 0.18, 'square', 0.14);
    playNoise(0.06, 0.16, 3600);
  },
  avoid: () => {
    playNoise(0.12, 0.12, 2200);
    playTone(320, 620, 0.14, 'sine', 0.11);
  },
  structureBreak: () => {
    playNoise(0.24, 0.28, 2800);
    playTone(540, 120, 0.24, 'sawtooth', 0.22);
    setTimeout(() => playTone(880, 1320, 0.18, 'triangle', 0.15), 55);
  },
  takedown: () => {
    playNoise(0.18, 0.28, 1200);
    playTone(160, 42, 0.2, 'sawtooth', 0.24);
    setTimeout(() => {
      playNoise(0.22, 0.3, 900);
      playTone(130, 32, 0.28, 'sawtooth', 0.26);
      playTone(660, 990, 0.22, 'triangle', 0.14);
    }, 140);
  },
  focusEnter: () => {
    playTone(280, 88, 0.28, 'sine', 0.2);
    playTone(560, 220, 0.22, 'triangle', 0.1);
  },
  focusExit: () => {
    playTone(120, 360, 0.16, 'sine', 0.14);
  },
  ageUp: () => {
    playTone(185, 110, 0.75, 'triangle', 0.22);
    playTone(277, 165, 0.65, 'sine', 0.16);
    setTimeout(() => playTone(370, 220, 0.55, 'triangle', 0.14), 110);
  },
  weaponHit: () => {
    playNoise(0.11, 0.22, 2400);
    playTone(320, 95, 0.12, 'square', 0.18);
  },
  weaponBreak: () => {
    playNoise(0.22, 0.26, 3200);
    playTone(480, 90, 0.18, 'sawtooth', 0.18);
  },
  shove: () => {
    playNoise(0.14, 0.2, 1100);
    playTone(170, 55, 0.16, 'triangle', 0.18);
  },
  dash: () => {
    playNoise(0.1, 0.1, 1800);
    playTone(220, 380, 0.09, 'triangle', 0.08);
  },
  trainHorn: () => {
    playTone(277, 274, 0.22, 'sawtooth', 0.1);
    playTone(349, 345, 0.22, 'triangle', 0.1);
    playTone(440, 435, 0.22, 'sawtooth', 0.06);
    setTimeout(() => {
      playTone(277, 272, 0.34, 'sawtooth', 0.11);
      playTone(349, 343, 0.34, 'triangle', 0.11);
      playTone(440, 432, 0.34, 'sawtooth', 0.07);
    }, 190);
  },
  steamBurst: () => {
    playNoise(0.28, 0.22, 2600);
    playTone(340, 95, 0.24, 'triangle', 0.14);
  },
  rageReady: () => {
    playTone(440, 660, 0.12, 'sawtooth', 0.12);
    setTimeout(() => playTone(660, 990, 0.18, 'triangle', 0.14), 75);
  },
  rageActivate: (wasFull = true) => {
    playNoise(wasFull ? 0.26 : 0.16, wasFull ? 0.24 : 0.16, 1500);
    playTone(130, wasFull ? 390 : 290, wasFull ? 0.28 : 0.18, 'sawtooth', wasFull ? 0.2 : 0.15);
    if (wasFull) {
      setTimeout(() => {
        playTone(260, 520, 0.22, 'sawtooth', 0.16);
        playTone(520, 780, 0.24, 'triangle', 0.12);
      }, 65);
    }
  },
  comicPanel: (index = 0, isFinale = false) => {
    if (isFinale) {
      playNoise(0.24, 0.22, 1100);
      playTone(135, 42, 0.28, 'sawtooth', 0.2);
      setTimeout(() => {
        playTone(220, 330, 0.16, 'triangle', 0.11);
        playTone(330, 440, 0.22, 'sawtooth', 0.08);
      }, 65);
    } else {
      const pitchShift = 1 + Math.min(6, Math.max(0, index)) * 0.04;
      playNoise(0.11, 0.1, 2100);
      playTone(165 * pitchShift, 68, 0.11, 'triangle', 0.11);
    }
  }
};
