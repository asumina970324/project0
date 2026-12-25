// Synthesized Web Audio API sound effects for Gacha rolls, tier reveals, and currency actions.
// Requires no external audio files and works reliably offline.

let audioCtx: AudioContext | null = null;
let muted = false;

function getCtx(): AudioContext | null {
  if (muted || typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function setSoundMuted(nextMuted: boolean): void {
  muted = nextMuted;
}

export function isSoundMuted(): boolean {
  return muted;
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startTime: number,
  duration: number,
  type: OscillatorType = 'sine',
  peakGain = 0.14,
  endFreq?: number
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, startTime);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), startTime + duration);
  }
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(peakGain, startTime + Math.min(0.03, duration * 0.25));
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(startTime);
  osc.stop(startTime + duration + 0.02);
}

export function playGachaCast(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  // Neutral dreamy invitation shimmer for Stage 1 banner ticket (no rarity spoiler)
  playTone(ctx, 329.63, now, 0.45, 'sine', 0.1, 659.25);
  playTone(ctx, 493.88, now + 0.09, 0.42, 'triangle', 0.07, 987.77);
}

export function playClockStrike(highestRarity: 3 | 4 | 5, hasSkinDrop = false): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  // Crisp mechanical clockwork tick-sweep followed by tier-awakened chime
  [0, 0.12, 0.24].forEach((offset, idx) => {
    playTone(ctx, 880 + idx * 140, now + offset, 0.07, 'triangle', 0.06, 540);
  });

  if (hasSkinDrop) {
    playTone(ctx, 261.63, now + 0.32, 0.65, 'triangle', 0.14, 1046.5);
    playTone(ctx, 659.25, now + 0.42, 0.7, 'sine', 0.12, 1567.98);
    playTone(ctx, 1318.51, now + 0.56, 0.75, 'sine', 0.1);
  } else if (highestRarity === 5) {
    playTone(ctx, 220, now + 0.32, 0.65, 'triangle', 0.15, 880);
    playTone(ctx, 587.33, now + 0.42, 0.65, 'sine', 0.12, 1174.66);
  } else if (highestRarity === 4) {
    playTone(ctx, 392, now + 0.32, 0.55, 'sine', 0.11, 880);
    playTone(ctx, 659.25, now + 0.44, 0.52, 'triangle', 0.09, 1046.5);
  } else {
    playTone(ctx, 523.25, now + 0.32, 0.45, 'sine', 0.09, 783.99);
  }
}

export function playTicketTear(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  // Crisp paper-flutter & ascending celestial sparkle
  playTone(ctx, 420, now, 0.09, 'triangle', 0.08, 920);
  playTone(ctx, 880, now + 0.06, 0.24, 'sine', 0.09, 1480);
  playTone(ctx, 1318.51, now + 0.14, 0.32, 'sine', 0.07);
}

export function playSkinJackpotReveal(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  // Distinct radiant harp + celestial fanfare exclusive to Nổ Skin
  const arpeggio = [523.25, 659.25, 783.99, 987.77, 1318.51, 1567.98, 2093];
  arpeggio.forEach((n, idx) => {
    playTone(ctx, n, now + idx * 0.06, 0.9, idx % 2 === 0 ? 'triangle' : 'sine', 0.12);
  });
  [2349.32, 2637.02, 3135.96].forEach((n, idx) => {
    playTone(ctx, n, now + 0.42 + idx * 0.07, 0.45, 'sine', 0.055);
  });
}

export function playTierReveal(rarity: 3 | 4 | 5, hasSkinDrop = false): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  if (hasSkinDrop) {
    playSkinJackpotReveal();
    return;
  }

  if (rarity === 3) {
    // Ice-white / sky-blue crystalline bell
    playTone(ctx, 659.25, now, 0.35, 'sine', 0.1);
    playTone(ctx, 987.77, now + 0.07, 0.42, 'sine', 0.08);
  } else if (rarity === 4) {
    // Royal purple shimmering arpeggio
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      playTone(ctx, n, now + idx * 0.065, 0.45, 'triangle', 0.11);
      playTone(ctx, n * 2, now + idx * 0.065, 0.35, 'sine', 0.04);
    });
  } else {
    // Imperial Gold 5-star triumphant fanfare
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
    chord.forEach((n, idx) => {
      playTone(ctx, n, now + idx * 0.055, 0.85, idx % 2 === 0 ? 'triangle' : 'sine', 0.13);
    });
    [1760, 2093, 2349.3, 2637].forEach((n, idx) => {
      playTone(ctx, n, now + 0.35 + idx * 0.06, 0.4, 'sine', 0.05);
    });
  }
}

export function playCardFlip(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, 540, now, 0.08, 'sine', 0.05, 820);
}

export function playExchangeClink(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, 1174.66, now, 0.14, 'sine', 0.1);
  playTone(ctx, 1567.98, now + 0.07, 0.24, 'sine', 0.11);
}

export function playRedeemFanfare(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  [587.33, 739.99, 880, 1174.66].forEach((n, i) => {
    playTone(ctx, n, now + i * 0.07, 0.5, 'triangle', 0.12);
  });
}
