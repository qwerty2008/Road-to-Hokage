import type { JutsuElement } from '../data/jutsus';

const JUTSU_AUDIO_URL =
  'https://cdn.jsdelivr.net/gh/ben-tiki/naruto-handsign-recognition@main/assets/audio/jutsu.mp3';

class ShinobiSoundEngine {
  private ctx: AudioContext | null = null;
  private jutsuAudio: HTMLAudioElement | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  /** Crisp wooden hyoshigi + chakra seal lock chime when a 3s hold completes */
  playSealLock(stepIndex: number): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    // Traditional Japanese wooden clack (hyoshigi) + rising harmonic
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const baseFreq = 440 + stepIndex * 65;

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq * 1.45, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq, now + 0.08);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  /** Plays the authentic jutsu sound from the repo plus an elemental synth burst */
  playJutsuUnleash(element: JutsuElement): void {
    if (this.muted || typeof window === 'undefined') return;

    try {
      if (!this.jutsuAudio) {
        this.jutsuAudio = new Audio(JUTSU_AUDIO_URL);
        this.jutsuAudio.crossOrigin = 'anonymous';
        this.jutsuAudio.volume = 0.65;
      }
      this.jutsuAudio.currentTime = 0;
      this.jutsuAudio.play().catch(() => {});
    } catch {
      // Ignore autoplay errors
    }

    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Elemental swoosh / impact accent
    const bufferSize = ctx.sampleRate * 0.65;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      channel[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.25));
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = element === 'lightning' || element === 'ice' ? 'highpass' : 'lowpass';
    filter.frequency.setValueAtTime(
      element === 'fire' || element === 'earth' ? 420 : element === 'lightning' ? 1800 : 950,
      now,
    );
    filter.frequency.exponentialRampToValueAtTime(
      element === 'lightning' ? 420 : 180,
      now + 0.6,
    );

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.62);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }
}

export const soundEngine = new ShinobiSoundEngine();
