/**
 * Procedural Web Audio soundtrack + SFX. Zero audio assets, autoplay-safe,
 * throttled in hot paths so mass bug pops never clip the mix.
 */

import type { StageId } from './stages';

export type SfxName =
  | 'shoot'
  | 'hit'
  | 'kill'
  | 'hurt'
  | 'dash'
  | 'pickup'
  | 'coffee'
  | 'hotfix'
  | 'freeze'
  | 'rocket'
  | 'wave'
  | 'boss'
  | 'bossIntro'
  | 'bossPhase'
  | 'bossDefeat'
  | 'win'
  | 'lose'
  | 'ui'
  | 'incidentStart'
  | 'incidentSuccess'
  | 'incidentFail'
  | 'evolution'
  | 'deal'
  | 'reroll'
  | 'debt'
  | 'gateOpen'
  | 'gateEnter'
  | 'stageChange'
  | 'scanner';

interface StageMusicTheme {
  bassRoots: number[];
  scale: number[];
  bassType: OscillatorType;
  leadType: OscillatorType;
}

const STAGE_MUSIC: Record<StageId, StageMusicTheme> = {
  // D minor drive: the original Friday-night loop.
  dev: {
    bassRoots: [73.42, 87.31, 65.41, 98.0],
    scale: [293.66, 349.23, 440, 523.25, 587.33, 698.46],
    bassType: 'sawtooth',
    leadType: 'square',
  },
  // F mixolydian: brighter QA pulse.
  staging: {
    bassRoots: [87.31, 98.0, 110.0, 130.81],
    scale: [349.23, 392.0, 440, 523.25, 587.33, 698.46],
    bassType: 'triangle',
    leadType: 'triangle',
  },
  // A dorian: warmer canary contour.
  preprod: {
    bassRoots: [110.0, 130.81, 146.83, 98.0],
    scale: [440, 493.88, 523.25, 587.33, 659.25, 739.99],
    bassType: 'triangle',
    leadType: 'sine',
  },
  // E phrygian: emergency Production tension.
  prod: {
    bassRoots: [82.41, 87.31, 98.0, 77.78],
    scale: [329.63, 349.23, 392.0, 493.88, 523.25, 587.33],
    bassType: 'sawtooth',
    leadType: 'sawtooth',
  },
};

const MUTE_KEY = 'fridayRelease.muted';

function readMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
}

function writeMuted(v: boolean): void {
  try {
    localStorage.setItem(MUTE_KEY, v ? '1' : '0');
  } catch {
    /* storage unavailable */
  }
}

export class AudioSystem {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private musicTimer: number | null = null;
  private nextStepTime = 0;
  private step = 0;
  private musicPlaying = false;
  private intensity = 0; // 0..1 drives arp/hats
  private bossLayer = false;
  private stageTheme: StageMusicTheme = STAGE_MUSIC.dev;
  private lastSfx: Record<string, number> = {};
  private disposed = false;
  muted = readMuted();

  private unlock = () => {
    this.ensureCtx();
  };

  constructor() {
    window.addEventListener('pointerdown', this.unlock);
    window.addEventListener('keydown', this.unlock);
  }

  private ensureCtx(): AudioContext {
    if (!this.ctx) {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.62;
      this.master.connect(this.ctx.destination);

      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = 0.8;
      this.sfxBus.connect(this.master);

      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = 0.34;
      this.musicBus.connect(this.master);

      // 1s of noise reused by explosions / hats / whooshes
      const len = this.ctx.sampleRate;
      this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      let seed = 1337;
      for (let i = 0; i < len; i++) {
        seed = (seed * 16807) % 2147483647;
        data[i] = (seed / 2147483647) * 2 - 1;
      }
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  ensureCtxPublic(): void {
    this.ensureCtx();
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    writeMuted(this.muted);
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.62, this.ctx.currentTime, 0.03);
    }
    if (!this.muted) this.ensureCtx();
    return this.muted;
  }

  setIntensity(value: number, boss = false): void {
    this.intensity = Math.max(0, Math.min(1, value));
    this.bossLayer = boss;
  }

  setStageTheme(stage: StageId): void {
    this.stageTheme = STAGE_MUSIC[stage] ?? STAGE_MUSIC.dev;
  }

  private tone(
    type: OscillatorType,
    f0: number,
    f1: number,
    dur: number,
    gain: number,
    dest: AudioNode,
    when = 0,
  ): void {
    const ctx = this.ctx!;
    const t = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, f0), t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(gain, t + Math.min(0.008, dur * 0.25));
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(env).connect(dest);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private noise(dur: number, gain: number, filterFreq: number, filterType: BiquadFilterType, dest: AudioNode, when = 0): void {
    if (!this.noiseBuffer || !this.ctx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime + when;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(80, filterFreq * 0.25), t + dur);
    const env = ctx.createGain();
    env.gain.setValueAtTime(gain, t);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(env).connect(dest);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  sfx(name: SfxName): void {
    if (this.disposed || this.muted) return;
    const now = performance.now();
    const minGap: Partial<Record<SfxName, number>> = {
      shoot: 75,
      hit: 50,
      kill: 45,
      pickup: 45,
      freeze: 120,
    };
    const gap = minGap[name] ?? 15;
    if (now - (this.lastSfx[name] ?? 0) < gap) return;
    this.lastSfx[name] = now;

    const ctx = this.ensureCtx();
    const out = this.sfxBus!;
    switch (name) {
      case 'shoot': {
        const pitch = 760 + ((now / 75) % 4) * 90;
        this.tone('triangle', pitch, 220, 0.065, 0.12, out);
        break;
      }
      case 'hit':
        this.tone('square', 210, 95, 0.06, 0.11, out);
        break;
      case 'kill':
        this.noise(0.16, 0.22, 1800, 'lowpass', out);
        this.tone('sine', 320, 70, 0.14, 0.2, out);
        break;
      case 'rocket':
        this.noise(0.3, 0.3, 1100, 'lowpass', out);
        this.tone('sawtooth', 150, 42, 0.28, 0.22, out);
        break;
      case 'hurt':
        this.tone('sawtooth', 190, 60, 0.24, 0.26, out);
        this.noise(0.14, 0.18, 900, 'bandpass', out);
        break;
      case 'dash':
        this.noise(0.2, 0.2, 2600, 'bandpass', out);
        this.tone('sine', 240, 720, 0.16, 0.14, out);
        break;
      case 'pickup':
        this.tone('sine', 880, 1320, 0.08, 0.09, out);
        break;
      case 'coffee':
        this.tone('sine', 523, 659, 0.12, 0.2, out);
        this.tone('sine', 659, 880, 0.14, 0.2, out, 0.07);
        this.tone('triangle', 880, 1046, 0.16, 0.16, out, 0.14);
        break;
      case 'freeze':
        this.tone('sine', 1600, 2400, 0.09, 0.08, out);
        break;
      case 'hotfix':
        this.tone('sine', 110, 36, 0.6, 0.45, out);
        this.noise(0.5, 0.35, 3200, 'lowpass', out);
        this.tone('sawtooth', 220, 880, 0.35, 0.2, out);
        this.tone('triangle', 440, 1320, 0.45, 0.18, out, 0.06);
        break;
      case 'wave':
        [523, 659, 784, 1046].forEach((f, i) => this.tone('triangle', f, f * 1.01, 0.24, 0.2, out, i * 0.075));
        break;
      case 'boss':
        this.tone('sawtooth', 110, 82, 0.5, 0.28, out);
        this.tone('sawtooth', 116, 86, 0.5, 0.28, out);
        this.tone('sawtooth', 110, 70, 0.6, 0.3, out, 0.55);
        break;
      case 'bossIntro':
        this.tone('sawtooth', 92, 55, 0.42, 0.26, out);
        this.tone('square', 146, 98, 0.28, 0.12, out, 0.04);
        this.noise(0.28, 0.16, 1400, 'lowpass', out);
        this.tone('sawtooth', 73, 48, 0.5, 0.22, out, 0.22);
        this.tone('triangle', 220, 110, 0.24, 0.1, out, 0.28);
        break;
      case 'bossPhase':
        this.tone('square', 196, 392, 0.12, 0.16, out);
        this.tone('sawtooth', 147, 98, 0.22, 0.18, out, 0.06);
        this.noise(0.16, 0.14, 2200, 'bandpass', out, 0.04);
        this.tone('triangle', 523, 262, 0.18, 0.12, out, 0.12);
        break;
      case 'bossDefeat':
        this.noise(0.34, 0.28, 1800, 'lowpass', out);
        this.tone('sawtooth', 180, 48, 0.38, 0.24, out);
        [392, 523, 659, 784].forEach((f, i) => this.tone('triangle', f, f * 1.01, 0.2, 0.14, out, 0.08 + i * 0.07));
        break;
      case 'win':
        [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone('square', f, f, 0.3, 0.12, out, i * 0.1));
        break;
      case 'lose':
        [392, 349, 311, 196].forEach((f, i) => this.tone('sawtooth', f, f * 0.92, 0.32, 0.16, out, i * 0.16));
        break;
      case 'ui':
        void ctx;
        this.tone('sine', 660, 880, 0.055, 0.13, out);
        break;
      case 'incidentStart':
        this.tone('square', 494, 740, 0.11, 0.15, out);
        this.tone('triangle', 740, 988, 0.13, 0.13, out, 0.07);
        this.noise(0.07, 0.1, 2600, 'bandpass', out);
        break;
      case 'incidentSuccess':
        this.tone('sine', 523, 659, 0.11, 0.17, out);
        this.tone('sine', 659, 784, 0.13, 0.16, out, 0.08);
        this.tone('triangle', 784, 1175, 0.18, 0.15, out, 0.16);
        break;
      case 'incidentFail':
        this.tone('sawtooth', 311, 147, 0.22, 0.2, out);
        this.tone('square', 196, 98, 0.26, 0.14, out, 0.09);
        this.noise(0.16, 0.14, 720, 'lowpass', out);
        break;
      case 'evolution':
        this.tone('sine', 392, 523, 0.12, 0.16, out);
        this.tone('triangle', 523, 659, 0.14, 0.15, out, 0.08);
        this.tone('sine', 784, 1046, 0.18, 0.14, out, 0.16);
        this.tone('triangle', 1175, 1568, 0.22, 0.1, out, 0.26);
        this.noise(0.18, 0.08, 4200, 'highpass', out, 0.12);
        break;
      case 'deal':
        this.tone('triangle', 311, 415, 0.11, 0.16, out);
        this.tone('sine', 415, 554, 0.13, 0.14, out, 0.07);
        this.tone('square', 208, 156, 0.16, 0.1, out, 0.15);
        this.noise(0.08, 0.08, 1800, 'bandpass', out, 0.12);
        break;
      case 'reroll':
        this.noise(0.11, 0.16, 2600, 'bandpass', out);
        this.tone('sine', 640, 320, 0.1, 0.12, out);
        this.tone('triangle', 392, 784, 0.13, 0.11, out, 0.06);
        break;
      case 'debt':
        this.tone('sawtooth', 196, 92, 0.28, 0.2, out);
        this.tone('square', 147, 73, 0.32, 0.13, out, 0.08);
        this.noise(0.2, 0.14, 640, 'lowpass', out, 0.04);
        break;
      case 'gateOpen':
        this.noise(0.22, 0.16, 1800, 'bandpass', out);
        this.tone('sine', 220, 440, 0.18, 0.16, out);
        this.tone('triangle', 440, 880, 0.2, 0.13, out, 0.08);
        this.tone('sine', 659, 988, 0.16, 0.1, out, 0.16);
        break;
      case 'gateEnter':
        this.tone('triangle', 392, 523, 0.1, 0.16, out);
        this.tone('sine', 523, 659, 0.12, 0.15, out, 0.07);
        this.tone('triangle', 784, 1046, 0.16, 0.13, out, 0.14);
        this.noise(0.1, 0.08, 3200, 'highpass', out, 0.1);
        break;
      case 'stageChange':
        this.tone('sawtooth', 146, 196, 0.22, 0.14, out);
        this.tone('triangle', 294, 392, 0.2, 0.13, out, 0.06);
        this.tone('sine', 440, 587, 0.24, 0.12, out, 0.12);
        this.tone('triangle', 587, 784, 0.26, 0.1, out, 0.2);
        break;
      case 'scanner':
        this.tone('square', 1480, 420, 0.16, 0.12, out);
        this.tone('sine', 2100, 980, 0.12, 0.08, out, 0.03);
        this.noise(0.1, 0.1, 4200, 'highpass', out);
        break;
    }
  }

  startMusic(): void {
    if (this.disposed) return;
    this.ensureCtx();
    if (this.musicPlaying || !this.ctx) return;
    this.musicPlaying = true;
    this.step = 0;
    this.nextStepTime = this.ctx.currentTime + 0.06;
    this.musicTimer = window.setInterval(() => this.scheduleMusic(), 40);
  }

  stopMusic(): void {
    this.musicPlaying = false;
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private scheduleMusic(): void {
    if (!this.musicPlaying || !this.ctx || !this.musicBus) return;
    if (this.muted) {
      this.nextStepTime = this.ctx.currentTime + 0.05;
      return;
    }
    const bpm = 124 + this.intensity * 14 + (this.bossLayer ? 6 : 0);
    const stepDur = 60 / bpm / 4;
    if (this.nextStepTime < this.ctx.currentTime - 0.1) this.nextStepTime = this.ctx.currentTime + 0.02;

    while (this.nextStepTime < this.ctx.currentTime + 0.14) {
      const s = this.step % 16;
      const bar = Math.floor(this.step / 16) % 4;
      const when = this.nextStepTime - this.ctx.currentTime;
      const out = this.musicBus;
      // Kick
      if (s % 4 === 0) this.tone('sine', 135, 42, 0.16, 0.42, out, when);
      // Snare / clap on 4 & 12
      if (s === 4 || s === 12) this.noise(0.11, 0.2, 2200, 'highpass', out, when);
      // Hats grow with intensity
      if (s % 2 === 1 || (this.intensity > 0.55 && s % 2 === 0)) {
        this.noise(0.035, 0.05 + this.intensity * 0.05, 7000, 'highpass', out, when);
      }
      // Bassline follows the current stage theme; intensity and boss layer stay independent.
      const theme = this.stageTheme;
      const root = theme.bassRoots[bar] ?? theme.bassRoots[0];
      const bassPattern = [1, 0, 1, 0.5, 0, 1, 0, 1, 1, 0, 0.75, 0, 1, 0, 1.5, 0];
      const bmul = bassPattern[s];
      if (bmul) {
        this.tone(theme.bassType, root * bmul, root * bmul * 0.98, stepDur * 1.7, 0.13, out, when);
      }
      // Lead arp fades in with engagement
      if (this.intensity > 0.12 && s % 2 === 0) {
        const scale = theme.scale;
        const idx = (s / 2 + bar * 2) % scale.length;
        const note = scale[idx] * (this.bossLayer && s % 4 === 0 ? 0.5 : 1);
        this.tone(theme.leadType, note, note * 1.005, stepDur * 1.4, 0.045 + this.intensity * 0.035, out, when);
      }
      this.nextStepTime += stepDur;
      this.step++;
    }
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    window.removeEventListener('pointerdown', this.unlock);
    window.removeEventListener('keydown', this.unlock);
    this.stopMusic();
    this.master?.disconnect();
    const ctx = this.ctx;
    this.ctx = null;
    if (ctx && ctx.state !== 'closed') void ctx.close();
  }
}