import type { Jutsu, JutsuElement } from '../data/jutsus';
import { AUDIO_RESOURCES, getJutsuAudioPlan } from '../data/vfxResources';

interface ActivePlayback {
  audio: HTMLAudioElement;
  fadeTimer?: number;
  stopTimer?: number;
}

class ShinobiSoundEngine {
  private ctx: AudioContext | null = null;
  private audioCache = new Map<string, HTMLAudioElement>();
  private activeJutsuClips: ActivePlayback[] = [];
  private pendingTimeouts: number[] = [];
  private oggSupported: boolean | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private canPlayOgg(): boolean {
    if (this.oggSupported !== null) return this.oggSupported;
    if (typeof document === 'undefined') {
      this.oggSupported = false;
      return false;
    }
    try {
      const probe = document.createElement('audio');
      this.oggSupported = probe.canPlayType('audio/ogg; codecs="vorbis"') !== '';
    } catch {
      this.oggSupported = false;
    }
    return this.oggSupported;
  }

  private getOrCreateAudio(url: string): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    let cached = this.audioCache.get(url);
    if (!cached) {
      cached = new Audio(url);
      cached.crossOrigin = 'anonymous';
      cached.preload = 'auto';
      this.audioCache.set(url, cached);
    }
    return cached;
  }

  private playClip(
    url: string,
    volume: number,
    options?: {
      playbackRate?: number;
      maxDurationMs?: number;
      trackAsJutsu?: boolean;
    },
  ): void {
    if (this.muted || typeof window === 'undefined') return;
    try {
      const source = this.getOrCreateAudio(url);
      if (!source) return;
      // Clone node if currently playing so rapid consecutive seals never clip
      const player = source.paused ? source : (source.cloneNode(true) as HTMLAudioElement);
      player.crossOrigin = 'anonymous';
      player.volume = Math.max(0, Math.min(1, volume));
      player.playbackRate = options?.playbackRate ?? 1;
      player.currentTime = 0;

      const entry: ActivePlayback = { audio: player };
      if (options?.trackAsJutsu) {
        this.activeJutsuClips.push(entry);
      }

      if (options?.maxDurationMs && options.maxDurationMs > 500) {
        const fadeStart = Math.max(200, options.maxDurationMs - 450);
        entry.fadeTimer = window.setTimeout(() => {
          const steps = 8;
          let step = 0;
          const startVol = player.volume;
          const interval = window.setInterval(() => {
            step += 1;
            player.volume = Math.max(0, startVol * (1 - step / steps));
            if (step >= steps) {
              window.clearInterval(interval);
            }
          }, 50);
        }, fadeStart);

        entry.stopTimer = window.setTimeout(() => {
          player.pause();
          player.currentTime = 0;
        }, options.maxDurationMs);
      }

      player.play().catch(() => {});
    } catch {
      // Ignore browser autoplay restrictions
    }
  }

  /** Stops any currently playing jutsu audio before starting a new cast */
  stopActiveJutsuAudio(): void {
    for (const id of this.pendingTimeouts) {
      window.clearTimeout(id);
    }
    this.pendingTimeouts = [];

    for (const item of this.activeJutsuClips) {
      if (item.fadeTimer) window.clearTimeout(item.fadeTimer);
      if (item.stopTimer) window.clearTimeout(item.stopTimer);
      try {
        item.audio.pause();
        item.audio.currentTime = 0;
      } catch {
        // Ignore cleanup errors
      }
    }
    this.activeJutsuClips = [];
  }

  /** Preloads core hand-seal audio so the very first seal plays with zero latency */
  preloadCoreAudio(): void {
    if (typeof window === 'undefined') return;
    this.getOrCreateAudio(AUDIO_RESOURCES.hyoshigiClapper);
    if (this.canPlayOgg()) {
      for (const u of AUDIO_RESOURCES.handSealsOgg) {
        this.getOrCreateAudio(u);
      }
    } else {
      this.getOrCreateAudio(AUDIO_RESOURCES.handSealMp3Fallback);
    }
  }

  /**
   * Authentic Naruto hand-seal snap: cycles alternating anime seal pitches + crisp wooden hyoshigi clapper.
   */
  playSealLock(stepIndex: number): void {
    if (this.muted || typeof window === 'undefined') return;

    // 1. Authentic anime hand-seal audio (alternating pitches across sequence steps)
    if (this.canPlayOgg()) {
      const sealUrl = AUDIO_RESOURCES.handSealsOgg[stepIndex % AUDIO_RESOURCES.handSealsOgg.length];
      this.playClip(sealUrl, 0.72, { playbackRate: 1 + (stepIndex % 3) * 0.04 });
    } else {
      this.playClip(AUDIO_RESOURCES.handSealMp3Fallback, 0.68, {
        playbackRate: 0.96 + (stepIndex % 4) * 0.06,
      });
    }

    // 2. Layered traditional Japanese hyoshigi wooden clapper
    this.playClip(AUDIO_RESOURCES.hyoshigiClapper, 0.42, {
      playbackRate: 0.98 + (stepIndex % 4) * 0.03,
    });

    // 3. Subtle rising chakra harmonic shimmer via Web Audio
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const baseFreq = 520 + stepIndex * 70;

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq * 1.35, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq, now + 0.09);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  /**
   * Plays authentic online anime jutsu audio tailored to the element/technique,
   * enhanced with synthesized Web Audio elemental impact textures.
   */
  playJutsuUnleash(element: JutsuElement, vfxVariant?: Jutsu['vfxVariant']): void {
    if (this.muted || typeof window === 'undefined') return;

    this.stopActiveJutsuAudio();
    const plan = getJutsuAudioPlan(element, vfxVariant);

    this.playClip(plan.primaryUrl, plan.primaryVolume, {
      maxDurationMs: plan.maxDurationMs,
      trackAsJutsu: true,
    });

    if (plan.secondaryUrl) {
      const delay = plan.secondaryDelayMs ?? 0;
      const fireSecondary = () => {
        this.playClip(plan.secondaryUrl!, plan.secondaryVolume ?? 0.48, {
          maxDurationMs: plan.maxDurationMs ? plan.maxDurationMs - delay : undefined,
          trackAsJutsu: true,
        });
      };
      if (delay > 0) {
        const tid = window.setTimeout(fireSecondary, delay);
        this.pendingTimeouts.push(tid);
      } else {
        fireSecondary();
      }
    }

    // Layer bespoke Web Audio elemental texture so every element feels visceral
    this.playElementalSynthLayer(element, vfxVariant);
  }

  private playElementalSynthLayer(
    element: JutsuElement,
    vfxVariant?: Jutsu['vfxVariant'],
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (element === 'fire') {
      // Deep roaring fireball whoosh + sub-bass boom
      this.spawnNoiseBurst(ctx, now, 1.3, 'lowpass', 580, 140, 0.22);
      this.spawnToneSweep(ctx, now, 'sine', 120, 38, 0.7, 0.2);
    } else if (element === 'lightning') {
      // High-frequency electric crackle + Chidori chirping harmonics
      this.spawnNoiseBurst(ctx, now, 1.1, 'bandpass', 2800, 1100, 0.16);
      const chirps = vfxVariant === 'chidori' ? 6 : 3;
      for (let i = 0; i < chirps; i++) {
        const t = now + i * 0.11;
        this.spawnToneSweep(ctx, t, 'sawtooth', 1900 + i * 240, 2900 - i * 120, 0.08, 0.045);
      }
    } else if (element === 'water') {
      // Sweeping surging torrent wave
      this.spawnNoiseBurst(ctx, now, 1.45, 'bandpass', 950, 320, 0.2);
      this.spawnToneSweep(ctx, now, 'sine', 180, 65, 0.8, 0.14);
    } else if (element === 'wind') {
      // Sharp slicing wind vortex howl
      this.spawnNoiseBurst(ctx, now, 1.35, 'bandpass', 1650, 520, 0.18);
      this.spawnToneSweep(ctx, now, 'triangle', 680, 320, 0.9, 0.08);
    } else if (element === 'earth') {
      // Heavy seismic rumble + stone impact thud
      this.spawnNoiseBurst(ctx, now, 1.1, 'lowpass', 240, 75, 0.26);
      this.spawnToneSweep(ctx, now, 'sine', 95, 28, 0.85, 0.24);
    } else if (element === 'ice') {
      // Crystalline shimmering ice chime cluster
      const freqs = [1568, 2093, 2637, 3136, 3520];
      freqs.forEach((f, idx) => {
        this.spawnToneSweep(ctx, now + idx * 0.055, 'sine', f, f * 1.03, 0.45, 0.06);
      });
      this.spawnNoiseBurst(ctx, now, 0.75, 'highpass', 3200, 1800, 0.1);
    } else {
      // Shadow clone crisp smoke puff burst
      this.spawnNoiseBurst(ctx, now, 0.55, 'bandpass', 720, 220, 0.22);
      this.spawnToneSweep(ctx, now, 'sine', 140, 48, 0.35, 0.16);
    }
  }

  private spawnNoiseBurst(
    ctx: AudioContext,
    startTime: number,
    durationSec: number,
    filterType: BiquadFilterType,
    startFreq: number,
    endFreq: number,
    peakGain: number,
  ): void {
    const bufferSize = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.sin(Math.min(1, i / (ctx.sampleRate * 0.08)) * Math.PI * 0.5);
      channel[i] = (Math.random() * 2 - 1) * env * Math.exp(-i / (ctx.sampleRate * (durationSec * 0.45)));
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.setValueAtTime(filterType === 'bandpass' ? 2.2 : 1, startTime);
    filter.frequency.setValueAtTime(startFreq, startTime);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), startTime + durationSec);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + durationSec);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(startTime);
  }

  private spawnToneSweep(
    ctx: AudioContext,
    startTime: number,
    type: OscillatorType,
    startFreq: number,
    endFreq: number,
    durationSec: number,
    peakGain: number,
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, startTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + durationSec);

    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + durationSec + 0.02);
  }
}

export const soundEngine = new ShinobiSoundEngine();
