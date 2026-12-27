import type { BiomeId } from './types';

export class AshenAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private ambientOscA: OscillatorNode | null = null;
  private ambientOscB: OscillatorNode | null = null;
  private ambientGain: GainNode | null = null;
  private bossTimer: number | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private masterVol = 0.72;
  private musicVol = 0.45;
  private sfxVol = 0.85;
  private muted = false;
  private currentBiome: BiomeId = 'forgotten_kingdom';
  private bossActive = false;

  public unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    this.ctx = ctx;

    this.masterGain = ctx.createGain();
    this.musicGain = ctx.createGain();
    this.sfxGain = ctx.createGain();

    this.musicGain.connect(this.masterGain);
    this.sfxGain.connect(this.masterGain);
    this.masterGain.connect(ctx.destination);

    // Reusable noise buffer for swings, impacts, wind, rain, embers
    const bufLen = ctx.sampleRate * 1.5;
    const buffer = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;

    this.applyVolumes();
    this.startAmbientBed();
  }

  public setVolumes(master: number, music: number, sfx: number, muted: boolean): void {
    this.masterVol = master;
    this.musicVol = music;
    this.sfxVol = sfx;
    this.muted = muted;
    this.applyVolumes();
  }

  private applyVolumes(): void {
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.masterVol, t, 0.04);
    this.musicGain.gain.setTargetAtTime(this.musicVol, t, 0.06);
    this.sfxGain.gain.setTargetAtTime(this.sfxVol, t, 0.03);
  }

  public setBiome(biomeId: BiomeId): void {
    this.currentBiome = biomeId;
    this.updateAmbientFreq();
  }

  public setBossMode(active: boolean): void {
    if (this.bossActive === active) return;
    this.bossActive = active;
    if (this.bossTimer !== null) {
      window.clearInterval(this.bossTimer);
      this.bossTimer = null;
    }
    this.updateAmbientFreq();
    if (active && this.ctx) {
      this.playBossPulse();
      this.bossTimer = window.setInterval(() => {
        if (this.bossActive && !this.muted && this.ctx?.state === 'running') {
          this.playBossPulse();
        }
      }, 1550);
    }
  }

  private startAmbientBed(): void {
    if (!this.ctx || !this.musicGain) return;
    const g = this.ctx.createGain();
    g.gain.value = 0.08;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 260;

    const oscA = this.ctx.createOscillator();
    const oscB = this.ctx.createOscillator();
    oscA.type = 'sawtooth';
    oscB.type = 'triangle';
    oscA.frequency.value = 55;
    oscB.frequency.value = 82.4;

    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(g);
    g.connect(this.musicGain);

    oscA.start();
    oscB.start();

    this.ambientOscA = oscA;
    this.ambientOscB = oscB;
    this.ambientGain = g;
    this.updateAmbientFreq();
  }

  private updateAmbientFreq(): void {
    if (!this.ctx || !this.ambientOscA || !this.ambientOscB || !this.ambientGain) return;
    const t = this.ctx.currentTime;
    const map: Record<BiomeId, [number, number, number]> = {
      forgotten_kingdom: [55, 82.4, 0.08],
      infernal_forge: [48.99, 73.42, 0.11],
      whispering_forest: [65.41, 98.0, 0.07],
      frozen_kingdom: [73.42, 110.0, 0.06],
      abyssal_coast: [43.65, 65.41, 0.09],
    };
    const [f1, f2, vol] = map[this.currentBiome];
    this.ambientOscA.frequency.setTargetAtTime(f1, t, 0.8);
    this.ambientOscB.frequency.setTargetAtTime(this.bossActive ? f2 * 0.94 : f2, t, 0.8);
    this.ambientGain.gain.setTargetAtTime(this.bossActive ? vol * 1.45 : vol, t, 0.5);
  }

  private playBossPulse(): void {
    if (!this.ctx || !this.musicGain) return;
    const t = this.ctx.currentTime;
    // Deep timpani double-hit
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(92, t);
    osc.frequency.exponentialRampToValueAtTime(34, t + 0.34);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.32, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(t);
    osc.stop(t + 0.45);
  }

  private pitchJitter(): number {
    return 0.92 + Math.random() * 0.16;
  }

  public playSwing(heavy = false): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.muted) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = heavy ? 1.4 : 2.1;
    filter.frequency.setValueAtTime((heavy ? 420 : 780) * this.pitchJitter(), t);
    filter.frequency.exponentialRampToValueAtTime(heavy ? 120 : 210, t + (heavy ? 0.28 : 0.16));
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(heavy ? 0.26 : 0.18, t + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, t + (heavy ? 0.3 : 0.18));
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(t);
    src.stop(t + 0.32);
  }

  public playHit(heavy = false, crit = false): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.muted) return;
    const t = this.ctx.currentTime;

    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime((crit ? 210 : heavy ? 150 : 185) * this.pitchJitter(), t);
    sub.frequency.exponentialRampToValueAtTime(38, t + (heavy ? 0.18 : 0.11));
    subGain.gain.setValueAtTime(crit ? 0.48 : heavy ? 0.36 : 0.24, t);
    subGain.gain.exponentialRampToValueAtTime(0.001, t + (heavy ? 0.2 : 0.12));
    sub.connect(subGain);
    subGain.connect(this.sfxGain);
    sub.start(t);
    sub.stop(t + 0.22);

    // Metallic bite noise burst
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = crit ? 1400 : 800;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(crit ? 0.22 : 0.14, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    noise.connect(filter);
    filter.connect(ng);
    ng.connect(this.sfxGain);
    noise.start(t);
    noise.stop(t + 0.1);
  }

  public playParry(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const t = this.ctx.currentTime;
    const freqs = [980, 1480, 2240];
    freqs.forEach((f, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f * this.pitchJitter(), t);
      gain.gain.setValueAtTime(0.18 / (idx + 1), t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.52);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.55);
    });
  }

  public playBlock(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(140 * this.pitchJitter(), t);
    osc.frequency.exponentialRampToValueAtTime(55, t + 0.12);
    g.gain.setValueAtTime(0.22, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.16);
  }

  public playDodge(): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.muted) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, t);
    filter.frequency.exponentialRampToValueAtTime(140, t + 0.22);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.14, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start(t);
    src.stop(t + 0.26);
  }

  public playSpell(kind: 'bolt' | 'wave' | 'nova' | 'heal'): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = kind === 'heal' ? 'sine' : 'triangle';
    if (kind === 'heal') {
      osc.frequency.setValueAtTime(392, t);
      osc.frequency.exponentialRampToValueAtTime(784, t + 0.45);
    } else if (kind === 'nova') {
      osc.frequency.setValueAtTime(220, t);
      osc.frequency.exponentialRampToValueAtTime(64, t + 0.48);
    } else {
      osc.frequency.setValueAtTime(580, t);
      osc.frequency.exponentialRampToValueAtTime(180, t + 0.26);
    }
    g.gain.setValueAtTime(0.22, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.52);
  }

  public playFootstep(): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.muted) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = (this.currentBiome === 'frozen_kingdom' ? 1200 : 380) * this.pitchJitter();
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.045, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start(t);
    src.stop(t + 0.07);
  }

  public playBossSlam(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, t);
    osc.frequency.exponentialRampToValueAtTime(28, t + 0.55);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;
    g.gain.setValueAtTime(0.42, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
    osc.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.62);
  }

  public playTelegraph(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(260, t);
    osc.frequency.exponentialRampToValueAtTime(520, t + 0.28);
    g.gain.setValueAtTime(0.08, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.32);
  }

  public playBellToll(victory = false): void {
    if (!this.ctx || !this.musicGain || this.muted) return;
    const t = this.ctx.currentTime;
    const notes = victory ? [261.63, 329.63, 392.0, 523.25] : [130.81, 155.56, 196.0];
    notes.forEach((f, idx) => {
      if (!this.ctx || !this.musicGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = victory ? 'triangle' : 'sawtooth';
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = victory ? 1800 : 480;
      const start = t + idx * (victory ? 0.14 : 0.02);
      osc.frequency.setValueAtTime(f, start);
      g.gain.setValueAtTime(0.001, start);
      g.gain.linearRampToValueAtTime(victory ? 0.16 : 0.14, start + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, start + 1.8);
      osc.connect(filter);
      filter.connect(g);
      g.connect(this.musicGain);
      osc.start(start);
      osc.stop(start + 1.85);
    });
  }

  public dispose(): void {
    if (this.bossTimer !== null) {
      window.clearInterval(this.bossTimer);
      this.bossTimer = null;
    }
    this.ambientOscA?.stop();
    this.ambientOscB?.stop();
    void this.ctx?.close();
    this.ctx = null;
  }
}
