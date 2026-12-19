import type { SoundId, SoundMix } from '../types';

interface LayerNode {
  gain: GainNode;
  cleanup: () => void;
}

/**
 * Multi-layer procedural Web Audio nature soundscape engine.
 * Routes through a master gain node and optionally into a MediaStreamAudioDestinationNode
 * connected to a hidden <audio> element so mobile/desktop browsers recognize media playback
 * for lock-screen controls (Media Session API) when the screen is off.
 */
class SleepSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private fadeGain: GainNode | null = null;
  private keepAliveEl: HTMLAudioElement | null = null;
  private layers = new Map<SoundId, LayerNode>();
  private pinkBuffer: AudioBuffer | null = null;
  private brownBuffer: AudioBuffer | null = null;
  private whiteBuffer: AudioBuffer | null = null;
  private violetBuffer: AudioBuffer | null = null;
  private isPlaying = false;
  private masterVolume = 0.85;
  private backgroundEnabled = true;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.fadeGain = this.ctx.createGain();
      this.masterGain.gain.value = this.masterVolume;
      this.fadeGain.gain.value = 1;
      this.masterGain.connect(this.fadeGain);
      this.fadeGain.connect(this.ctx.destination);

      this.setupBackgroundBridge();
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private configureAudioSession(): void {
    try {
      const nav = navigator as unknown as { audioSession?: { type: string } };
      if (nav.audioSession && nav.audioSession.type !== 'playback') {
        nav.audioSession.type = 'playback';
      }
    } catch {
      // Ignore on browsers without AudioSession API
    }
  }

  private createSilentWavUrl(): string {
    // Generate a 1-second 8kHz mono 16-bit PCM silent WAV as a Blob URL so mobile OS
    // media managers keep the tab alive when the screen locks.
    const sampleRate = 8000;
    const numSamples = sampleRate;
    const buffer = new ArrayBuffer(44 + numSamples * 2);
    const view = new DataView(buffer);
    const writeStr = (offset: number, str: string) => {
      for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
    };
    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + numSamples * 2, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, numSamples * 2, true);
    return URL.createObjectURL(new Blob([buffer], { type: 'audio/wav' }));
  }

  private setupBackgroundBridge(): void {
    if (this.keepAliveEl || typeof document === 'undefined') return;
    try {
      const audio = document.createElement('audio');
      audio.src = this.createSilentWavUrl();
      audio.loop = true;
      audio.muted = false; // Unmuted is required for iOS/Android background media session
      audio.volume = 0.01;
      audio.setAttribute('playsinline', 'true');
      audio.setAttribute('webkit-playsinline', 'true');
      audio.preload = 'auto';
      this.keepAliveEl = audio;
    } catch {
      // Fallback safely to direct Web Audio destination
    }
  }

  public unlockFromUserGesture(): void {
    this.configureAudioSession();
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume();
    }
    if (this.backgroundEnabled && this.keepAliveEl && this.keepAliveEl.paused) {
      this.keepAliveEl.play().catch(() => {
        // Ignored if blocked before gesture
      });
    }
  }

  private getBuffer(ctx: AudioContext, kind: 'pink' | 'brown' | 'white' | 'violet'): AudioBuffer {
    if (kind === 'pink' && this.pinkBuffer) return this.pinkBuffer;
    if (kind === 'brown' && this.brownBuffer) return this.brownBuffer;
    if (kind === 'white' && this.whiteBuffer) return this.whiteBuffer;
    if (kind === 'violet' && this.violetBuffer) return this.violetBuffer;

    const length = ctx.sampleRate * 5;
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      if (kind === 'white') {
        for (let i = 0; i < length; i++) {
          data[i] = (Math.random() * 2 - 1) * 0.4;
        }
      } else if (kind === 'violet') {
        let lastWhite = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          data[i] = (white - lastWhite) * 0.18;
          lastWhite = white;
        }
      } else if (kind === 'pink') {
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.96900 * b2 + white * 0.1538520;
          b3 = 0.86650 * b3 + white * 0.3104856;
          b4 = 0.55000 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.0168980;
          data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.07;
          b6 = white * 0.115926;
        }
      } else {
        let lastOut = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          data[i] = (lastOut + 0.02 * white) / 1.02;
          lastOut = data[i];
          data[i] *= 2.8;
        }
      }
    }

    if (kind === 'pink') this.pinkBuffer = buffer;
    if (kind === 'brown') this.brownBuffer = buffer;
    if (kind === 'white') this.whiteBuffer = buffer;
    if (kind === 'violet') this.violetBuffer = buffer;
    return buffer;
  }

  private createLayer(id: SoundId, targetVolume: number): LayerNode | null {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return null;

    const layerGain = ctx.createGain();
    layerGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    layerGain.gain.linearRampToValueAtTime(Math.max(0.0001, targetVolume), ctx.currentTime + 0.45);
    layerGain.connect(this.masterGain);

    const disposables: { stop?: () => void; disconnect?: () => void }[] = [];
    const timers: number[] = [];

    const addLoopSource = (kind: 'pink' | 'brown' | 'white' | 'violet') => {
      const src = ctx.createBufferSource();
      src.buffer = this.getBuffer(ctx, kind);
      src.loop = true;
      src.start();
      disposables.push(src);
      return src;
    };

    const addLfo = (freq: number, amount: number, param: AudioParam) => {
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.value = freq;
      lfoGain.gain.value = amount;
      lfo.connect(lfoGain);
      lfoGain.connect(param);
      lfo.start();
      disposables.push(lfo, lfoGain);
    };

    if (id === 'waves') {
      const src = addLoopSource('brown');
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 390;
      const swell = ctx.createGain();
      swell.gain.value = 0.55;
      addLfo(0.11, 220, lp.frequency);
      addLfo(0.11, 0.32, swell.gain);
      src.connect(lp);
      lp.connect(swell);
      swell.connect(layerGain);
      disposables.push(lp, swell);
    } else if (id === 'night_sea') {
      const src = addLoopSource('pink');
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 260;
      const swell = ctx.createGain();
      swell.gain.value = 0.52;
      addLfo(0.075, 130, lp.frequency);
      addLfo(0.075, 0.25, swell.gain);
      src.connect(lp);
      lp.connect(swell);
      swell.connect(layerGain);

      // Very delicate glassy harmonic shimmer evoking bioluminescent calm
      const shimmer = ctx.createOscillator();
      const sGain = ctx.createGain();
      shimmer.type = 'sine';
      shimmer.frequency.value = 174;
      sGain.gain.value = 0.015;
      addLfo(0.06, 0.008, sGain.gain);
      shimmer.connect(sGain);
      sGain.connect(layerGain);
      shimmer.start();
      disposables.push(lp, swell, shimmer, sGain);
    } else if (id === 'rain') {
      const src = addLoopSource('pink');
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 280;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 2600;
      src.connect(hp);
      hp.connect(lp);
      lp.connect(layerGain);
      disposables.push(hp, lp);
    } else if (id === 'stream') {
      const src = addLoopSource('pink');
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 780;
      bp.Q.value = 0.9;
      addLfo(0.42, 160, bp.frequency);

      const src2 = addLoopSource('white');
      const bp2 = ctx.createBiquadFilter();
      bp2.type = 'bandpass';
      bp2.frequency.value = 1900;
      bp2.Q.value = 1.4;
      const g2 = ctx.createGain();
      g2.gain.value = 0.2;
      addLfo(0.7, 360, bp2.frequency);

      src.connect(bp);
      bp.connect(layerGain);
      src2.connect(bp2);
      bp2.connect(g2);
      g2.connect(layerGain);
      disposables.push(bp, bp2, g2);
    } else if (id === 'thunder') {
      const triggerRumble = () => {
        if (!this.layers.has('thunder') || !this.ctx) return;
        const now = this.ctx.currentTime;
        const src = this.ctx.createBufferSource();
        src.buffer = this.getBuffer(this.ctx, 'brown');
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(115, now);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        const dur = 5.5 + Math.random() * 4.5;
        g.gain.linearRampToValueAtTime(1.1, now + 0.9);
        g.gain.exponentialRampToValueAtTime(0.35, now + dur * 0.45);
        g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        src.connect(lp);
        lp.connect(g);
        g.connect(layerGain);
        src.start(now);
        src.stop(now + dur + 0.2);

        const nextDelay = (10 + Math.random() * 14) * 1000;
        const t = window.setTimeout(triggerRumble, nextDelay);
        timers.push(t);
      };
      const first = window.setTimeout(triggerRumble, 600);
      timers.push(first);
    } else if (id === 'wind') {
      const src = addLoopSource('brown');
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 320;
      bp.Q.value = 1.6;
      addLfo(0.14, 150, bp.frequency);
      src.connect(bp);
      bp.connect(layerGain);
      disposables.push(bp);
    } else if (id === 'leaves') {
      const src = addLoopSource('pink');
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 1100;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 3900;
      const rustle = ctx.createGain();
      rustle.gain.value = 0.4;
      addLfo(0.28, 0.22, rustle.gain);
      src.connect(hp);
      hp.connect(lp);
      lp.connect(rustle);
      rustle.connect(layerGain);
      disposables.push(hp, lp, rustle);
    } else if (id === 'fire') {
      const src = addLoopSource('brown');
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 260;
      const base = ctx.createGain();
      base.gain.value = 0.62;
      src.connect(lp);
      lp.connect(base);
      base.connect(layerGain);
      disposables.push(lp, base);

      const crackle = () => {
        if (!this.layers.has('fire') || !this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        const hp = this.ctx.createBiquadFilter();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(1600 + Math.random() * 2200, now);
        hp.type = 'highpass';
        hp.frequency.value = 1200;
        g.gain.setValueAtTime(0.0001, now);
        g.gain.exponentialRampToValueAtTime(0.09 + Math.random() * 0.08, now + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.025 + Math.random() * 0.03);
        osc.connect(hp);
        hp.connect(g);
        g.connect(layerGain);
        osc.start(now);
        osc.stop(now + 0.06);

        const next = 220 + Math.random() * 1400;
        timers.push(window.setTimeout(crackle, next));
      };
      timers.push(window.setTimeout(crackle, 300));
    } else if (id === 'brown_noise') {
      const src = addLoopSource('brown');
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 420;
      const g = ctx.createGain();
      g.gain.value = 0.8;
      src.connect(lp);
      lp.connect(g);
      g.connect(layerGain);
      disposables.push(lp, g);
    } else if (id === 'white_noise') {
      const src = addLoopSource('white');
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 7800;
      const g = ctx.createGain();
      g.gain.value = 0.48;
      src.connect(lp);
      lp.connect(g);
      g.connect(layerGain);
      disposables.push(lp, g);
    } else if (id === 'pink_noise') {
      const src = addLoopSource('pink');
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 4800;
      const g = ctx.createGain();
      g.gain.value = 0.72;
      src.connect(lp);
      lp.connect(g);
      g.connect(layerGain);
      disposables.push(lp, g);
    } else if (id === 'violet_noise') {
      const src = addLoopSource('violet');
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 1400;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 9200;
      const g = ctx.createGain();
      g.gain.value = 0.42;
      src.connect(hp);
      hp.connect(lp);
      lp.connect(g);
      g.connect(layerGain);
      disposables.push(hp, lp, g);
    } else if (id === 'radio_static') {
      // Analog AM/FM off-station static tailored for gentle tinnitus masking
      const src = addLoopSource('white');
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 420;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 4600;
      const bp = ctx.createBiquadFilter();
      bp.type = 'peaking';
      bp.frequency.value = 2200;
      bp.Q.value = 0.9;
      bp.gain.value = 3.5;

      // Subtle slow carrier drift typical of empty analog tuning
      addLfo(0.18, 220, lp.frequency);

      const g = ctx.createGain();
      g.gain.value = 0.56;
      src.connect(hp);
      hp.connect(bp);
      bp.connect(lp);
      lp.connect(g);
      g.connect(layerGain);
      disposables.push(hp, bp, lp, g);

      // Quiet warm tube/mains undertone
      const hum = ctx.createOscillator();
      const humGain = ctx.createGain();
      hum.type = 'sine';
      hum.frequency.value = 100;
      humGain.gain.value = 0.012;
      hum.connect(humGain);
      humGain.connect(layerGain);
      hum.start();
      disposables.push(hum, humGain);

      // Sparse soft analog radio specks
      const speck = () => {
        if (!this.layers.has('radio_static') || !this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const sg = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(1900 + Math.random() * 2400, now);
        sg.gain.setValueAtTime(0.0001, now);
        sg.gain.exponentialRampToValueAtTime(0.03 + Math.random() * 0.025, now + 0.003);
        sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);
        osc.connect(sg);
        sg.connect(layerGain);
        osc.start(now);
        osc.stop(now + 0.025);
        timers.push(window.setTimeout(speck, 420 + Math.random() * 1300));
      };
      timers.push(window.setTimeout(speck, 250));
    } else if (id === 'fan') {
      const src = addLoopSource('brown');
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 540;
      const g = ctx.createGain();
      g.gain.value = 0.62;
      addLfo(0.85, 0.08, g.gain);
      src.connect(lp);
      lp.connect(g);
      g.connect(layerGain);

      const srcAir = addLoopSource('pink');
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 950;
      bp.Q.value = 0.7;
      const gAir = ctx.createGain();
      gAir.gain.value = 0.25;
      srcAir.connect(bp);
      bp.connect(gAir);
      gAir.connect(layerGain);
      disposables.push(lp, g, bp, gAir);
    } else if (id === 'crickets') {
      const chirp = () => {
        if (!this.layers.has('crickets') || !this.ctx) return;
        const now = this.ctx.currentTime;
        const pulses = 3 + Math.floor(Math.random() * 3);
        const freq = 3850 + Math.random() * 320;
        for (let i = 0; i < pulses; i++) {
          const t0 = now + i * 0.085;
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, t0);
          g.gain.setValueAtTime(0.0001, t0);
          g.gain.linearRampToValueAtTime(0.045, t0 + 0.014);
          g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.065);
          osc.connect(g);
          g.connect(layerGain);
          osc.start(t0);
          osc.stop(t0 + 0.075);
        }
        timers.push(window.setTimeout(chirp, 900 + Math.random() * 1500));
      };
      timers.push(window.setTimeout(chirp, 150));
    } else if (id === 'cicadas') {
      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = 3100;
      osc2.type = 'sine';
      osc2.frequency.value = 3108;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 3100;
      bp.Q.value = 6;
      g.gain.value = 0.022;
      addLfo(0.24, 0.01, g.gain);
      osc.connect(bp);
      osc2.connect(bp);
      bp.connect(g);
      g.connect(layerGain);
      osc.start();
      osc2.start();
      disposables.push(osc, osc2, bp, g);
    } else if (id === 'owl') {
      const hoot = () => {
        if (!this.layers.has('owl') || !this.ctx) return;
        const now = this.ctx.currentTime;
        [0, 0.52].forEach((offset, idx) => {
          if (!this.ctx) return;
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'sine';
          const base = idx === 0 ? 392 : 349;
          osc.frequency.setValueAtTime(base, now + offset);
          osc.frequency.exponentialRampToValueAtTime(base * 0.94, now + offset + 0.36);
          g.gain.setValueAtTime(0.0001, now + offset);
          g.gain.linearRampToValueAtTime(0.065, now + offset + 0.08);
          g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.42);
          osc.connect(g);
          g.connect(layerGain);
          osc.start(now + offset);
          osc.stop(now + offset + 0.45);
        });
        timers.push(window.setTimeout(hoot, (9 + Math.random() * 11) * 1000));
      };
      timers.push(window.setTimeout(hoot, 1800));
    }

    const cleanup = () => {
      timers.forEach((idTimer) => window.clearTimeout(idTimer));
      if (this.ctx) {
        const now = this.ctx.currentTime;
        try {
          layerGain.gain.cancelScheduledValues(now);
          layerGain.gain.setValueAtTime(Math.max(0.0001, layerGain.gain.value), now);
          layerGain.gain.linearRampToValueAtTime(0.0001, now + 0.25);
        } catch {
          // Ignore ramp failure
        }
      }
      window.setTimeout(() => {
        disposables.forEach((node) => {
          try {
            node.stop?.();
            node.disconnect?.();
          } catch {
            // Ignore cleanup failure
          }
        });
        try {
          layerGain.disconnect();
        } catch {
          // Ignore cleanup failure
        }
      }, 280);
    };

    return { gain: layerGain, cleanup };
  }

  public syncMix(mix: SoundMix, shouldPlay: boolean): void {
    this.isPlaying = shouldPlay;
    if (!shouldPlay) {
      this.stopAll();
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx) return;

    // Reset fade gain on fresh play
    if (this.fadeGain) {
      this.fadeGain.gain.cancelScheduledValues(ctx.currentTime);
      this.fadeGain.gain.setTargetAtTime(1, ctx.currentTime, 0.12);
    }

    if (this.backgroundEnabled && this.keepAliveEl && this.keepAliveEl.paused) {
      this.configureAudioSession();
      this.keepAliveEl.play().catch(() => {
        // Autoplay restriction handled gracefully
      });
    }

    // Remove inactive layers
    Array.from(this.layers.keys()).forEach((existingId) => {
      const target = mix[existingId] ?? 0;
      if (target <= 0.001) {
        const node = this.layers.get(existingId);
        this.layers.delete(existingId);
        node?.cleanup();
      }
    });

    // Add or update active layers
    (Object.entries(mix) as [SoundId, number | undefined][]).forEach(([id, vol]) => {
      const target = vol ?? 0;
      if (target <= 0.001) return;
      const existing = this.layers.get(id);
      if (existing) {
        existing.gain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
      } else {
        const created = this.createLayer(id, target);
        if (created) this.layers.set(id, created);
      }
    });
  }

  public setMasterVolume(vol: number): void {
    this.masterVolume = Math.max(0, Math.min(1, vol));
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.masterVolume, this.ctx.currentTime, 0.08);
    }
  }

  public setFadeMultiplier(multiplier: number): void {
    if (this.ctx && this.fadeGain) {
      const clamped = Math.max(0.0001, Math.min(1, multiplier));
      this.fadeGain.gain.setTargetAtTime(clamped, this.ctx.currentTime, 0.1);
    }
  }

  public setBackgroundEnabled(enabled: boolean): void {
    this.backgroundEnabled = enabled;
    if (!enabled && this.keepAliveEl && !this.keepAliveEl.paused) {
      this.keepAliveEl.pause();
    } else if (enabled && this.isPlaying && this.keepAliveEl && this.keepAliveEl.paused) {
      this.configureAudioSession();
      this.keepAliveEl.play().catch(() => {});
    }
  }

  public stopAll(): void {
    this.isPlaying = false;
    this.layers.forEach((node) => node.cleanup());
    this.layers.clear();
    if (this.keepAliveEl && !this.keepAliveEl.paused) {
      this.keepAliveEl.pause();
    }
  }

  public updateMediaSession(
    title: string,
    subtitle: string,
    artworkUrl: string | undefined,
    playing: boolean,
    handlers: {
      onPlay: () => void;
      onPause: () => void;
      onStop: () => void;
    }
  ): void {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      const artwork = artworkUrl
        ? [{ src: artworkUrl, sizes: '512x512', type: 'image/jpeg' }]
        : [];
      navigator.mediaSession.metadata = new MediaMetadata({
        title,
        artist: 'Serena',
        album: subtitle,
        artwork,
      });
      navigator.mediaSession.playbackState = playing ? 'playing' : 'paused';
      navigator.mediaSession.setActionHandler('play', handlers.onPlay);
      navigator.mediaSession.setActionHandler('pause', handlers.onPause);
      navigator.mediaSession.setActionHandler('stop', handlers.onStop);
    } catch {
      // Ignore Media Session errors on unsupported browsers
    }
  }
}

export const soundEngine = new SleepSoundEngine();
