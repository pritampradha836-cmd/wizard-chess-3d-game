/**
 * Procedural Gothic Cathedral Acoustic & Stone Shatter Audio Engine
 * Synthesizes 100% real-time Web Audio API soundscapes:
 * - Procedural stereo Gothic cathedral convolution reverb (early vault reflections + stone-damped tail)
 * - Subtle atmospheric nave room tone & twin crackling fire braziers
 * - Weight-differentiated sculpted stone piece slides, knight vaults, and marble pedestal landings
 * - Forged-steel weapon cleaves, weapon-on-stone clash, and multi-layered stone shatter bursts
 * - Real-time physics-driven stone shard ricochet clatter (voice-throttled)
 * - Cathedral iron-bell tolls for Check, Checkmate King collapse, and Pawn promotion
 */

export type PieceKind = 'pawn' | 'knight' | 'bishop' | 'rook' | 'queen' | 'king';
export type PieceColor = 'w' | 'b';

interface PieceAcousticProfile {
  /** Mass multiplier (0.75 = pawn, 1.45 = king) */
  mass: number;
  /** Fundamental stone body resonance in Hz */
  baseFreq: number;
  /** Scrape center frequency in Hz */
  scrapeFreq: number;
  /** Scrape loudness scalar */
  scrapeGain: number;
  /** Landing thud pitch drop start Hz */
  thudStartHz: number;
  /** Landing thud pitch drop end Hz */
  thudEndHz: number;
  /** Weapon cleave character */
  weaponPitch: number;
}

const PIECE_ACOUSTICS: Record<PieceKind, PieceAcousticProfile> = {
  pawn: {
    mass: 0.78,
    baseFreq: 690,
    scrapeFreq: 540,
    scrapeGain: 0.68,
    thudStartHz: 155,
    thudEndHz: 52,
    weaponPitch: 1.18,
  },
  knight: {
    mass: 1.08,
    baseFreq: 520,
    scrapeFreq: 420,
    scrapeGain: 0.85,
    thudStartHz: 132,
    thudEndHz: 44,
    weaponPitch: 1.0,
  },
  bishop: {
    mass: 1.02,
    baseFreq: 580,
    scrapeFreq: 460,
    scrapeGain: 0.82,
    thudStartHz: 138,
    thudEndHz: 46,
    weaponPitch: 1.08,
  },
  rook: {
    mass: 1.32,
    baseFreq: 390,
    scrapeFreq: 310,
    scrapeGain: 1.05,
    thudStartHz: 112,
    thudEndHz: 36,
    weaponPitch: 0.84,
  },
  queen: {
    mass: 1.24,
    baseFreq: 470,
    scrapeFreq: 370,
    scrapeGain: 0.96,
    thudStartHz: 124,
    thudEndHz: 40,
    weaponPitch: 0.95,
  },
  king: {
    mass: 1.42,
    baseFreq: 340,
    scrapeFreq: 280,
    scrapeGain: 1.12,
    thudStartHz: 102,
    thudEndHz: 32,
    weaponPitch: 0.78,
  },
};

const STORAGE_MUTE_KEY = 'wizard_chess_audio_muted';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function randRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

export interface AudioEventLog {
  type: string;
  time: number;
  detail?: string;
}

export class CathedralAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private dryBus: GainNode | null = null;
  private reverbSend: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private reverbWetGain: GainNode | null = null;

  private noiseBuffer: AudioBuffer | null = null;
  private pinkNoiseBuffer: AudioBuffer | null = null;
  private crackleBuffer: AudioBuffer | null = null;

  private ambienceGain: GainNode | null = null;
  private ambienceStarted = false;
  private emberTimer: ReturnType<typeof setInterval> | null = null;

  private muted = false;
  private masterVolume = 0.86;
  private unlocked = false;
  private isHeadless = false;

  // Voice throttling for real-time shard bounces so 32 tumbling fragments sound crisp & natural
  private lastShardSoundMs = 0;
  private shardBurstCount = 0;
  private shardWindowStartMs = 0;

  // Track active slide loops so reset/interrupt cleans them up immediately
  private activeSlideStops: Array<() => void> = [];

  // Lightweight ring buffer of recent audio cues for diagnostics
  private recentEvents: AudioEventLog[] = [];

  constructor() {
    this.isHeadless = Boolean(
      typeof navigator !== 'undefined' && navigator.webdriver
    );
    try {
      const saved = localStorage.getItem(STORAGE_MUTE_KEY);
      if (saved === '1' || saved === 'true') {
        this.muted = true;
      }
    } catch {
      // Ignore storage access errors in restricted contexts
    }
  }

  private recordEvent(type: string, detail?: string): void {
    this.recentEvents.push({
      type,
      time: Number((performance.now() / 1000).toFixed(3)),
      detail,
    });
    if (this.recentEvents.length > 40) {
      this.recentEvents.shift();
    }
  }

  private getAudioContextCtor(): typeof AudioContext | null {
    if (typeof window === 'undefined') return null;
    const w = window as unknown as {
      AudioContext?: typeof AudioContext;
      webkitAudioContext?: typeof AudioContext;
    };
    return w.AudioContext || w.webkitAudioContext || null;
  }

  public init(): boolean {
    if (this.ctx) return true;
    const Ctor = this.getAudioContextCtor();
    if (!Ctor) return false;

    try {
      const ctx = new Ctor();
      this.ctx = ctx;

      // Master dynamics & output stage
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -10;
      compressor.knee.value = 18;
      compressor.ratio.value = 4.5;
      compressor.attack.value = 0.004;
      compressor.release.value = 0.16;

      const masterGain = ctx.createGain();
      masterGain.gain.value = this.muted ? 0 : this.masterVolume;

      const dryBus = ctx.createGain();
      dryBus.gain.value = 0.88;

      const reverbSend = ctx.createGain();
      reverbSend.gain.value = 0.92;

      const reverbNode = ctx.createConvolver();
      reverbNode.buffer = this.buildCathedralImpulseResponse(ctx);

      // High-shelf + lowpass tone shaping on the stone vault reverb return
      const reverbTone = ctx.createBiquadFilter();
      reverbTone.type = 'lowpass';
      reverbTone.frequency.value = 3600;
      reverbTone.Q.value = 0.5;

      const reverbHighpass = ctx.createBiquadFilter();
      reverbHighpass.type = 'highpass';
      reverbHighpass.frequency.value = 72;

      const reverbWetGain = ctx.createGain();
      reverbWetGain.gain.value = 0.56;

      dryBus.connect(compressor);
      reverbSend.connect(reverbNode);
      reverbNode.connect(reverbHighpass);
      reverbHighpass.connect(reverbTone);
      reverbTone.connect(reverbWetGain);
      reverbWetGain.connect(compressor);

      compressor.connect(masterGain);
      masterGain.connect(ctx.destination);

      this.compressor = compressor;
      this.masterGain = masterGain;
      this.dryBus = dryBus;
      this.reverbSend = reverbSend;
      this.reverbNode = reverbNode;
      this.reverbWetGain = reverbWetGain;

      // Precompute reusable noise buffers once
      this.noiseBuffer = this.createWhiteNoiseBuffer(ctx, 2.5);
      this.pinkNoiseBuffer = this.createPinkNoiseBuffer(ctx, 3.5);
      this.crackleBuffer = this.createCrackleNoiseBuffer(ctx, 2.0);

      if (ctx.state === 'running') {
        this.unlocked = true;
        this.startCathedralAmbience();
      }
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Unlock/resume Web Audio on user gesture (pointerdown, keydown, click).
   */
  public unlock(): void {
    if (this.isHeadless) return;
    if (!this.ctx) {
      this.init();
    }
    if (!this.ctx) return;

    if (this.ctx.state === 'suspended') {
      this.ctx
        .resume()
        .then(() => {
          this.unlocked = true;
          this.startCathedralAmbience();
        })
        .catch(() => {
          // Will retry on next user gesture
        });
    } else if (this.ctx.state === 'running') {
      this.unlocked = true;
      this.startCathedralAmbience();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(mute: boolean): boolean {
    this.muted = Boolean(mute);
    try {
      localStorage.setItem(STORAGE_MUTE_KEY, this.muted ? '1' : '0');
    } catch {
      // ignore
    }
    if (!this.muted) {
      this.unlock();
    }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : this.masterVolume,
        now,
        0.04
      );
    }
    return this.muted;
  }

  public toggleMute(): boolean {
    return this.setMuted(!this.muted);
  }

  public setVolume(vol: number): number {
    this.masterVolume = clamp(Number(vol) || 0, 0, 1);
    if (this.ctx && this.masterGain && !this.muted) {
      this.masterGain.gain.setTargetAtTime(
        this.masterVolume,
        this.ctx.currentTime,
        0.04
      );
    }
    return this.masterVolume;
  }

  public getTelemetry() {
    return {
      initialized: Boolean(this.ctx),
      state: this.ctx?.state ?? 'uninitialized',
      muted: this.muted,
      unlocked: this.unlocked,
      masterVolume: this.masterVolume,
      ambienceStarted: this.ambienceStarted,
      recentEvents: this.recentEvents.slice(-15),
    };
  }

  /**
   * Procedural stereo Gothic cathedral impulse response:
   * - Early limestone reflections (nave walls, vaulted ribs, altar floor, transept columns)
   * - Smooth 3.3s reverberant stone tail with natural air absorption on upper frequencies
   */
  private buildCathedralImpulseResponse(ctx: AudioContext): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const duration = 3.35;
    const length = Math.floor(sampleRate * duration);
    const ir = ctx.createBuffer(2, length, sampleRate);

    const earlyReflections: Array<{
      ms: number;
      gainL: number;
      gainR: number;
    }> = [
      { ms: 16, gainL: 0.42, gainR: 0.34 },
      { ms: 27, gainL: 0.30, gainR: 0.40 },
      { ms: 41, gainL: 0.34, gainR: 0.25 },
      { ms: 58, gainL: 0.24, gainR: 0.31 },
      { ms: 79, gainL: 0.22, gainR: 0.19 },
      { ms: 103, gainL: 0.17, gainR: 0.21 },
      { ms: 132, gainL: 0.14, gainR: 0.13 },
    ];

    for (let ch = 0; ch < 2; ch++) {
      const data = ir.getChannelData(ch);

      // Stamp discrete early reflections with a tiny smoothed stone-scatter kernel
      for (const tap of earlyReflections) {
        const idx = Math.floor((tap.ms / 1000) * sampleRate);
        const g = ch === 0 ? tap.gainL : tap.gainR;
        for (let k = -4; k <= 8; k++) {
          const pos = idx + k;
          if (pos >= 0 && pos < length) {
            const win = Math.exp(-Math.abs(k) * 0.42);
            data[pos] += g * win * (Math.random() * 0.5 + 0.5) * (k % 2 === 0 ? 1 : -0.7);
          }
        }
      }

      // Dense late reverberant stone vault tail with progressive high-frequency damping
      let lp1 = 0;
      let lp2 = 0;
      const preDelaySamples = Math.floor(0.032 * sampleRate);
      for (let i = preDelaySamples; i < length; i++) {
        const t = (i - preDelaySamples) / sampleRate;
        // Smooth build-up over first 65ms, then dual-slope cathedral decay
        const buildUp = Math.min(1, t / 0.065);
        const envFast = Math.exp(-t * 2.15);
        const envSlow = Math.exp(-t * 0.88);
        const env = buildUp * (0.45 * envFast + 0.55 * envSlow);

        const white = Math.random() * 2 - 1;
        // Progressive low-pass damping mimics air absorption + limestone porosity over time
        const alpha = clamp(0.42 - t * 0.11, 0.06, 0.42);
        lp1 += alpha * (white - lp1);
        lp2 += (alpha * 0.85) * (lp1 - lp2);

        // Blend brighter early stone shimmer with warm lingering nave bass
        const brightMix = Math.exp(-t * 3.8) * 0.35;
        data[i] += (lp2 * (1 - brightMix) + lp1 * brightMix) * env * 0.34;
      }

      // Normalize softly so convolution gain stays predictable across sample rates
      let peak = 0;
      for (let i = 0; i < length; i++) {
        const a = Math.abs(data[i]);
        if (a > peak) peak = a;
      }
      if (peak > 0.001) {
        const norm = 0.72 / peak;
        for (let i = 0; i < length; i++) {
          data[i] *= norm;
        }
      }
    }

    return ir;
  }

  private createWhiteNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  private createPinkNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;
    }
    return buf;
  }

  private createCrackleNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const r = Math.random();
      // Sparse sharp impulses mixed with granular dust
      data[i] = r > 0.985 ? (Math.random() * 2 - 1) : (Math.random() * 2 - 1) * 0.12;
    }
    return buf;
  }

  private canPlay(): boolean {
    if (this.muted || this.isHeadless) return false;
    if (!this.ctx || !this.dryBus || !this.reverbSend) return false;
    if (this.ctx.state !== 'running') return false;
    return true;
  }

  /**
   * Create a stereo panned routing pair feeding both dry and cathedral reverb buses.
   */
  private createSpatialSend(
    pan: number,
    dryLevel: number,
    wetLevel: number
  ): GainNode {
    const ctx = this.ctx!;
    const input = ctx.createGain();

    const panner =
      typeof ctx.createStereoPanner === 'function'
        ? ctx.createStereoPanner()
        : null;

    const dry = ctx.createGain();
    dry.gain.value = dryLevel;
    const wet = ctx.createGain();
    wet.gain.value = wetLevel;

    if (panner) {
      panner.pan.value = clamp(pan, -0.88, 0.88);
      input.connect(panner);
      panner.connect(dry);
      panner.connect(wet);
    } else {
      input.connect(dry);
      input.connect(wet);
    }

    dry.connect(this.dryBus!);
    wet.connect(this.reverbSend!);
    return input;
  }

  /**
   * Subtle atmospheric Gothic nave room tone & twin flanking fire braziers.
   */
  private startCathedralAmbience(): void {
    if (this.ambienceStarted || !this.ctx || !this.pinkNoiseBuffer || !this.dryBus || !this.reverbSend) {
      return;
    }
    this.ambienceStarted = true;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const ambGain = ctx.createGain();
    ambGain.gain.setValueAtTime(0.0001, now);
    ambGain.gain.exponentialRampToValueAtTime(0.24, now + 2.2);
    ambGain.connect(this.dryBus);
    this.ambienceGain = ambGain;

    // 1. Deep Stone Nave Air / Sub-Vault Resonance
    const naveSrc = ctx.createBufferSource();
    naveSrc.buffer = this.pinkNoiseBuffer;
    naveSrc.loop = true;

    const naveLp = ctx.createBiquadFilter();
    naveLp.type = 'lowpass';
    naveLp.frequency.value = 145;
    naveLp.Q.value = 0.7;

    const naveHp = ctx.createBiquadFilter();
    naveHp.type = 'highpass';
    naveHp.frequency.value = 34;

    const naveGain = ctx.createGain();
    naveGain.gain.value = 0.12;

    naveSrc.connect(naveHp);
    naveHp.connect(naveLp);
    naveLp.connect(naveGain);
    naveGain.connect(ambGain);
    naveSrc.start(now);

    // 2. Twin Flanking Fire Cauldron / Brazier Warm Hearth Bed (Left & Right)
    for (const side of [-1, 1]) {
      const fireSrc = ctx.createBufferSource();
      fireSrc.buffer = this.pinkNoiseBuffer;
      fireSrc.loop = true;

      const fireBp = ctx.createBiquadFilter();
      fireBp.type = 'bandpass';
      fireBp.frequency.value = side < 0 ? 185 : 210;
      fireBp.Q.value = 0.9;

      // Gentle slow flame-draft LFO modulation
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = side < 0 ? 0.27 : 0.34;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 42;
      lfo.connect(lfoGain);
      lfoGain.connect(fireBp.frequency);

      const fireGain = ctx.createGain();
      fireGain.gain.value = 0.052;

      const panner =
        typeof ctx.createStereoPanner === 'function'
          ? ctx.createStereoPanner()
          : null;

      fireSrc.connect(fireBp);
      fireBp.connect(fireGain);
      if (panner) {
        panner.pan.value = side * 0.68;
        fireGain.connect(panner);
        panner.connect(ambGain);
      } else {
        fireGain.connect(ambGain);
      }

      fireSrc.start(now, side < 0 ? 0 : 1.3);
      lfo.start(now);
    }

    // 3. Occasional subtle warm ember pops from left/right braziers
    if (!this.emberTimer) {
      this.emberTimer = setInterval(() => {
        if (!this.canPlay() || Math.random() > 0.38) return;
        this.playEmberPop(Math.random() < 0.5 ? -0.72 : 0.72);
      }, 650);
    }
  }

  private playEmberPop(pan: number): void {
    if (!this.ctx || !this.noiseBuffer) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const out = this.createSpatialSend(pan, 0.26, 0.22);

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = randRange(1800, 4200);
    bp.Q.value = randRange(3.5, 7.5);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(randRange(0.015, 0.036), now + 0.003);
    env.gain.exponentialRampToValueAtTime(0.0001, now + randRange(0.018, 0.042));

    src.connect(bp);
    bp.connect(env);
    env.connect(out);
    src.start(now, randRange(0, 1.5), 0.06);
  }

  // =========================================================================
  // Piece Selection & Subtle Board Interaction
  // =========================================================================
  public playPieceSelect(
    pieceType: PieceKind = 'pawn',
    color: PieceColor = 'w',
    pan = 0
  ): void {
    this.recordEvent('select', `${color}_${pieceType}`);
    if (!this.canPlay()) return;
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    const profile = PIECE_ACOUSTICS[pieceType] || PIECE_ACOUSTICS.pawn;
    const colorBright = color === 'w' ? 1.08 : 0.90;

    const out = this.createSpatialSend(pan, 0.65, 0.42);

    // Crisp carved stone tap
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    const base = profile.baseFreq * colorBright * randRange(0.97, 1.03);
    osc.frequency.setValueAtTime(base * 1.45, now);
    osc.frequency.exponentialRampToValueAtTime(base * 0.72, now + 0.055);

    const tapGain = ctx.createGain();
    tapGain.gain.setValueAtTime(0.0001, now);
    tapGain.gain.linearRampToValueAtTime(0.11, now + 0.004);
    tapGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);

    osc.connect(tapGain);
    tapGain.connect(out);
    osc.start(now);
    osc.stop(now + 0.085);

    // Subtle harmonic marble chime overtone
    const chime = ctx.createOscillator();
    chime.type = 'sine';
    chime.frequency.setValueAtTime(base * 2.12, now);
    const chimeGain = ctx.createGain();
    chimeGain.gain.setValueAtTime(0.0001, now);
    chimeGain.gain.linearRampToValueAtTime(0.035, now + 0.006);
    chimeGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

    chime.connect(chimeGain);
    chimeGain.connect(out);
    chime.start(now);
    chime.stop(now + 0.18);
  }

  // =========================================================================
  // Sculpted Stone Piece Movement (Slide / Scrape / Knight Vault / Landing)
  // =========================================================================
  public stopAllSlides(): void {
    while (this.activeSlideStops.length > 0) {
      const stopFn = this.activeSlideStops.pop();
      try {
        stopFn?.();
      } catch {
        // ignore
      }
    }
  }

  /**
   * Plays heavy stone-on-marble scraping friction scaled to piece weight & move duration,
   * or a stone-steed vault takeoff if a Knight leaps over blocking statues.
   */
  public startPieceMove(options: {
    pieceType: PieceKind;
    color: PieceColor;
    duration: number;
    pan?: number;
    isKnightVault?: boolean;
    isCaptureApproach?: boolean;
  }): () => void {
    const {
      pieceType,
      color,
      duration,
      pan = 0,
      isKnightVault = false,
      isCaptureApproach = false,
    } = options;

    this.recordEvent(
      isKnightVault ? 'knight_vault' : 'stone_slide',
      `${color}_${pieceType}_${duration.toFixed(2)}s`
    );

    if (!this.canPlay()) return () => {};
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    const dur = clamp(duration, 0.28, 2.4);
    const profile = PIECE_ACOUSTICS[pieceType] || PIECE_ACOUSTICS.pawn;
    const colorShift = color === 'w' ? 1.07 : 0.89;

    const out = this.createSpatialSend(pan, 0.78, 0.62);

    // Initial stone break-free micro-clack when the statue starts moving
    this.triggerStoneBreakaway(now, out, profile, colorShift);

    if (isKnightVault) {
      // Vaulting stone knight: heavy hoof push-off + stone air whoosh
      const pushOsc = ctx.createOscillator();
      pushOsc.type = 'sine';
      pushOsc.frequency.setValueAtTime(128, now);
      pushOsc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
      const pushGain = ctx.createGain();
      pushGain.gain.setValueAtTime(0.0001, now);
      pushGain.gain.linearRampToValueAtTime(0.28, now + 0.012);
      pushGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      pushOsc.connect(pushGain);
      pushGain.connect(out);
      pushOsc.start(now);
      pushOsc.stop(now + 0.2);

      // Swept air displacement of a heavy carved stone steed vaulting overhead
      const whooshSrc = ctx.createBufferSource();
      whooshSrc.buffer = this.pinkNoiseBuffer!;
      whooshSrc.loop = true;
      const whooshBp = ctx.createBiquadFilter();
      whooshBp.type = 'bandpass';
      whooshBp.Q.value = 1.4;
      whooshBp.frequency.setValueAtTime(160, now);
      whooshBp.frequency.exponentialRampToValueAtTime(520, now + dur * 0.45);
      whooshBp.frequency.exponentialRampToValueAtTime(180, now + dur);

      const whooshGain = ctx.createGain();
      whooshGain.gain.setValueAtTime(0.0001, now);
      whooshGain.gain.linearRampToValueAtTime(0.22, now + dur * 0.42);
      whooshGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      whooshSrc.connect(whooshBp);
      whooshBp.connect(whooshGain);
      whooshGain.connect(out);
      whooshSrc.start(now, randRange(0, 1.2));
      whooshSrc.stop(now + dur + 0.05);

      const stopVault = () => {
        try {
          whooshGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.025);
          whooshSrc.stop(ctx.currentTime + 0.08);
        } catch {
          // ignore
        }
      };
      this.activeSlideStops.push(stopVault);
      return stopVault;
    }

    // Continuous Stone-on-Marble Dragging Scrape (3-layer friction synthesis)
    const intensity = isCaptureApproach ? 1.18 : 1.0;

    // Layer A: Coarse limestone pedestal grinding (low-mid rumble + textured noise)
    const coarseSrc = ctx.createBufferSource();
    coarseSrc.buffer = this.pinkNoiseBuffer!;
    coarseSrc.loop = true;

    const coarseBp = ctx.createBiquadFilter();
    coarseBp.type = 'bandpass';
    coarseBp.frequency.setValueAtTime(profile.scrapeFreq * colorShift * 0.85, now);
    coarseBp.frequency.linearRampToValueAtTime(profile.scrapeFreq * colorShift * 1.18, now + dur * 0.5);
    coarseBp.frequency.linearRampToValueAtTime(profile.scrapeFreq * colorShift * 0.78, now + dur);
    coarseBp.Q.value = 2.4;

    // Subtle stone-grain tremor modulation (simulates tile seams & chiseled stone surface)
    const gritLfo = ctx.createOscillator();
    gritLfo.type = 'triangle';
    gritLfo.frequency.value = randRange(13, 21);
    const gritDepth = ctx.createGain();
    gritDepth.gain.value = 65;
    gritLfo.connect(gritDepth);
    gritDepth.connect(coarseBp.frequency);

    const coarseEnv = ctx.createGain();
    const peakCoarse = 0.24 * profile.scrapeGain * intensity;
    coarseEnv.gain.setValueAtTime(0.0001, now);
    coarseEnv.gain.linearRampToValueAtTime(peakCoarse, now + dur * 0.24);
    coarseEnv.gain.setValueAtTime(peakCoarse * 0.92, now + dur * 0.68);
    coarseEnv.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    coarseSrc.connect(coarseBp);
    coarseBp.connect(coarseEnv);
    coarseEnv.connect(out);

    // Layer B: Fine marble grit hiss (high-mid mineral grain)
    const gritSrc = ctx.createBufferSource();
    gritSrc.buffer = this.crackleBuffer!;
    gritSrc.loop = true;

    const gritBp = ctx.createBiquadFilter();
    gritBp.type = 'bandpass';
    gritBp.frequency.value = randRange(1450, 2350) * colorShift;
    gritBp.Q.value = 1.8;

    const gritEnv = ctx.createGain();
    const peakGrit = 0.085 * profile.scrapeGain * intensity;
    gritEnv.gain.setValueAtTime(0.0001, now);
    gritEnv.gain.linearRampToValueAtTime(peakGrit, now + dur * 0.28);
    gritEnv.gain.exponentialRampToValueAtTime(0.0001, now + dur * 0.96);

    gritSrc.connect(gritBp);
    gritBp.connect(gritEnv);
    gritEnv.connect(out);

    // Layer C: Deep resonant altar stone floor rumble
    const subSrc = ctx.createBufferSource();
    subSrc.buffer = this.pinkNoiseBuffer!;
    subSrc.loop = true;

    const subLp = ctx.createBiquadFilter();
    subLp.type = 'lowpass';
    subLp.frequency.value = 118;

    const subEnv = ctx.createGain();
    const peakSub = 0.26 * profile.mass * intensity;
    subEnv.gain.setValueAtTime(0.0001, now);
    subEnv.gain.linearRampToValueAtTime(peakSub, now + dur * 0.22);
    subEnv.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    subSrc.connect(subLp);
    subLp.connect(subEnv);
    subEnv.connect(out);

    const randOffset = randRange(0, 1.4);
    coarseSrc.start(now, randOffset);
    gritSrc.start(now, randRange(0, 1.0));
    subSrc.start(now, randOffset * 0.5);
    gritLfo.start(now);

    const stopAt = now + dur + 0.05;
    coarseSrc.stop(stopAt);
    gritSrc.stop(stopAt);
    subSrc.stop(stopAt);
    gritLfo.stop(stopAt);

    let stopped = false;
    const stopSlide = () => {
      if (stopped) return;
      stopped = true;
      try {
        const t = ctx.currentTime;
        coarseEnv.gain.cancelScheduledValues(t);
        gritEnv.gain.cancelScheduledValues(t);
        subEnv.gain.cancelScheduledValues(t);
        coarseEnv.gain.setTargetAtTime(0.0001, t, 0.025);
        gritEnv.gain.setTargetAtTime(0.0001, t, 0.02);
        subEnv.gain.setTargetAtTime(0.0001, t, 0.025);
        coarseSrc.stop(t + 0.09);
        gritSrc.stop(t + 0.09);
        subSrc.stop(t + 0.09);
        gritLfo.stop(t + 0.09);
      } catch {
        // ignore if already stopped
      }
    };

    this.activeSlideStops.push(stopSlide);
    return stopSlide;
  }

  private triggerStoneBreakaway(
    now: number,
    out: AudioNode,
    profile: PieceAcousticProfile,
    colorShift: number
  ): void {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer!;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = profile.baseFreq * colorShift * 0.88;
    bp.Q.value = 3.2;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.11 * profile.mass, now + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

    src.connect(bp);
    bp.connect(env);
    env.connect(out);
    src.start(now, randRange(0, 1.5), 0.07);
  }

  /**
   * Authoritative stone pedestal settling thud onto the chessboard altar.
   */
  public playPieceLand(
    pieceType: PieceKind = 'pawn',
    color: PieceColor = 'w',
    pan = 0,
    intensity = 1.0
  ): void {
    this.recordEvent('stone_land', `${color}_${pieceType}`);
    if (!this.canPlay()) return;
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    const profile = PIECE_ACOUSTICS[pieceType] || PIECE_ACOUSTICS.pawn;
    const colorShift = color === 'w' ? 1.07 : 0.90;
    const scale = clamp(intensity, 0.35, 1.6);

    const out = this.createSpatialSend(pan, 0.85, 0.72);

    // 1. Deep marble altar thud (pitch-dropping sub body)
    const body = ctx.createOscillator();
    body.type = 'sine';
    body.frequency.setValueAtTime(profile.thudStartHz * randRange(0.96, 1.04), now);
    body.frequency.exponentialRampToValueAtTime(profile.thudEndHz, now + 0.14);

    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(0.0001, now);
    bodyGain.gain.linearRampToValueAtTime(0.38 * profile.mass * scale, now + 0.005);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

    body.connect(bodyGain);
    bodyGain.connect(out);
    body.start(now);
    body.stop(now + 0.24);

    // 2. Sculpted stone-on-stone contact clack (dual modal stone resonances)
    const modalRatios = [1.0, 1.63, 2.47];
    modalRatios.forEach((ratio, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(
        profile.baseFreq * colorShift * ratio * randRange(0.96, 1.04),
        now
      );
      const g = ctx.createGain();
      const amp = (idx === 0 ? 0.14 : idx === 1 ? 0.075 : 0.04) * scale;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(amp, now + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, now + (0.065 - idx * 0.015));
      osc.connect(g);
      g.connect(out);
      osc.start(now);
      osc.stop(now + 0.08);
    });

    // 3. Brief stone-grit impact transient
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer!;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 920 * colorShift;
    bp.Q.value = 1.5;

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.linearRampToValueAtTime(0.22 * scale, now + 0.003);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.068);

    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(out);
    noise.start(now, randRange(0, 1.5), 0.08);
  }

  // =========================================================================
  // Cinematic Capture Melee & Stone Shatter Audio
  // =========================================================================

  /**
   * Forged-steel / heavy stone weapon windup & cleave through cathedral air.
   */
  public playAttackSwing(pieceType: PieceKind = 'queen', pan = 0): void {
    this.recordEvent('attack_swing', pieceType);
    if (!this.canPlay()) return;
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    const profile = PIECE_ACOUSTICS[pieceType] || PIECE_ACOUSTICS.queen;

    const out = this.createSpatialSend(pan, 0.80, 0.65);

    // Swept heavy cleave air whoosh
    const src = ctx.createBufferSource();
    src.buffer = this.pinkNoiseBuffer!;
    src.loop = true;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 2.2;
    bp.frequency.setValueAtTime(220 * profile.weaponPitch, now);
    bp.frequency.exponentialRampToValueAtTime(1480 * profile.weaponPitch, now + 0.24);
    bp.frequency.exponentialRampToValueAtTime(340 * profile.weaponPitch, now + 0.44);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.26 * profile.mass, now + 0.16);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.46);

    src.connect(bp);
    bp.connect(env);
    env.connect(out);
    src.start(now, randRange(0, 1.0));
    src.stop(now + 0.48);

    // Subtle steel blade unsheathe/draw metallic ring
    const ring = ctx.createOscillator();
    ring.type = 'sine';
    ring.frequency.setValueAtTime(2150 * profile.weaponPitch, now + 0.04);
    ring.frequency.exponentialRampToValueAtTime(1680 * profile.weaponPitch, now + 0.34);

    const ringGain = ctx.createGain();
    ringGain.gain.setValueAtTime(0.0001, now + 0.04);
    ringGain.gain.linearRampToValueAtTime(0.042, now + 0.12);
    ringGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);

    ring.connect(ringGain);
    ringGain.connect(out);
    ring.start(now + 0.04);
    ring.stop(now + 0.38);
  }

  /**
   * Physical weapon-on-stone contact clash right before the defender explodes.
   */
  public playWeaponContact(
    attackerType: PieceKind = 'queen',
    defenderType: PieceKind = 'pawn',
    defenderColor: PieceColor = 'b',
    pan = 0
  ): void {
    this.recordEvent('weapon_contact', `${attackerType}_hits_${defenderColor}_${defenderType}`);
    if (!this.canPlay()) return;
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    const atk = PIECE_ACOUSTICS[attackerType] || PIECE_ACOUSTICS.queen;
    const def = PIECE_ACOUSTICS[defenderType] || PIECE_ACOUSTICS.pawn;
    const colorShift = defenderColor === 'w' ? 1.08 : 0.90;

    const out = this.createSpatialSend(pan, 0.92, 0.84);

    // 1. Forged-steel metallic clash partials (inharmonic sword-strike ring)
    const clangPartials = [1240, 1895, 2940, 4120];
    clangPartials.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = i % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq * atk.weaponPitch * randRange(0.97, 1.03), now);
      osc.frequency.exponentialRampToValueAtTime(freq * atk.weaponPitch * 0.94, now + 0.24);

      const g = ctx.createGain();
      const amp = (0.11 / (i + 1)) * (0.8 + atk.mass * 0.2);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(amp, now + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18 + i * 0.04);

      osc.connect(g);
      g.connect(out);
      osc.start(now);
      osc.stop(now + 0.34);
    });

    // 2. Sharp stone fracture crack (initial fissure splitting the statue)
    const crackSrc = ctx.createBufferSource();
    crackSrc.buffer = this.noiseBuffer!;
    const crackHp = ctx.createBiquadFilter();
    crackHp.type = 'bandpass';
    crackHp.frequency.value = 1850 * colorShift;
    crackHp.Q.value = 1.2;

    const crackGain = ctx.createGain();
    crackGain.gain.setValueAtTime(0.0001, now);
    crackGain.gain.linearRampToValueAtTime(0.42, now + 0.002);
    crackGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);

    crackSrc.connect(crackHp);
    crackHp.connect(crackGain);
    crackGain.connect(out);
    crackSrc.start(now, randRange(0, 1.4), 0.09);

    // 3. Impact chest punch
    const punch = ctx.createOscillator();
    punch.type = 'sine';
    punch.frequency.setValueAtTime(165, now);
    punch.frequency.exponentialRampToValueAtTime(48, now + 0.11);
    const punchGain = ctx.createGain();
    punchGain.gain.setValueAtTime(0.0001, now);
    punchGain.gain.linearRampToValueAtTime(0.36 * def.mass, now + 0.003);
    punchGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    punch.connect(punchGain);
    punchGain.connect(out);
    punch.start(now);
    punch.stop(now + 0.16);
  }

  /**
   * Monumental stone statue explosion & cathedral reverberation.
   */
  public playStoneShatter(
    defenderType: PieceKind = 'pawn',
    defenderColor: PieceColor = 'b',
    pan = 0,
    intensity = 1.0
  ): void {
    this.recordEvent('stone_shatter', `${defenderColor}_${defenderType}`);
    if (!this.canPlay()) return;
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    const def = PIECE_ACOUSTICS[defenderType] || PIECE_ACOUSTICS.pawn;
    const colorBright = defenderColor === 'w' ? 1.10 : 0.92;
    const scale = clamp(intensity, 0.5, 1.5) * (0.82 + def.mass * 0.24);

    // Generous wet reverb send so the stone explosion booms down the Gothic nave
    const out = this.createSpatialSend(pan, 0.95, 1.08);

    // Layer 1: Sub-bass structural stone implosion boom
    const subOsc = ctx.createOscillator();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(104 * randRange(0.95, 1.05), now);
    subOsc.frequency.exponentialRampToValueAtTime(26, now + 0.34);

    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.0001, now);
    subGain.gain.linearRampToValueAtTime(0.58 * scale, now + 0.005);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

    subOsc.connect(subGain);
    subGain.connect(out);
    subOsc.start(now);
    subOsc.stop(now + 0.45);

    // Layer 2: Explosive broadband rock-blast transient
    const blastSrc = ctx.createBufferSource();
    blastSrc.buffer = this.noiseBuffer!;

    const blastLp = ctx.createBiquadFilter();
    blastLp.type = 'lowpass';
    blastLp.frequency.setValueAtTime(6200 * colorBright, now);
    blastLp.frequency.exponentialRampToValueAtTime(420, now + 0.32);

    const blastGain = ctx.createGain();
    blastGain.gain.setValueAtTime(0.0001, now);
    blastGain.gain.linearRampToValueAtTime(0.52 * scale, now + 0.003);
    blastGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);

    blastSrc.connect(blastLp);
    blastLp.connect(blastGain);
    blastGain.connect(out);
    blastSrc.start(now, randRange(0, 1.2), 0.38);

    // Layer 3: Sharp crystalline / marble high-frequency snap
    const snapSrc = ctx.createBufferSource();
    snapSrc.buffer = this.noiseBuffer!;
    const snapHp = ctx.createBiquadFilter();
    snapHp.type = 'highpass';
    snapHp.frequency.value = 2800 * colorBright;

    const snapGain = ctx.createGain();
    snapGain.gain.setValueAtTime(0.0001, now);
    snapGain.gain.linearRampToValueAtTime(0.36 * scale, now + 0.002);
    snapGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);

    snapSrc.connect(snapHp);
    snapHp.connect(snapGain);
    snapGain.connect(out);
    snapSrc.start(now, randRange(0, 1.2), 0.11);

    // Layer 4: Cascading micro-fracture rock chunks splitting apart (staggered 15–160ms)
    const crackCount = 7;
    for (let i = 0; i < crackCount; i++) {
      const delay = 0.012 + i * randRange(0.014, 0.026);
      const t = now + delay;
      const chunkPan = clamp(pan + randRange(-0.24, 0.24), -0.88, 0.88);
      const chunkOut = this.createSpatialSend(chunkPan, 0.72, 0.76);

      const cSrc = ctx.createBufferSource();
      cSrc.buffer = this.crackleBuffer!;
      const cBp = ctx.createBiquadFilter();
      cBp.type = 'bandpass';
      cBp.frequency.value = randRange(650, 3200) * colorBright;
      cBp.Q.value = randRange(2.4, 6.2);

      const cGain = ctx.createGain();
      const peak = randRange(0.14, 0.28) * scale * (1 - i * 0.08);
      cGain.gain.setValueAtTime(0.0001, t);
      cGain.gain.linearRampToValueAtTime(peak, t + 0.003);
      cGain.gain.exponentialRampToValueAtTime(0.0001, t + randRange(0.035, 0.095));

      cSrc.connect(cBp);
      cBp.connect(cGain);
      cGain.connect(chunkOut);
      cSrc.start(t, randRange(0, 1.2), 0.12);

      // Modal stone shard ping for heavier fragments
      if (i < 4) {
        const ping = ctx.createOscillator();
        ping.type = 'triangle';
        const f = randRange(720, 2100) * colorBright;
        ping.frequency.setValueAtTime(f, t);
        ping.frequency.exponentialRampToValueAtTime(f * 0.82, t + 0.045);
        const pGain = ctx.createGain();
        pGain.gain.setValueAtTime(0.0001, t);
        pGain.gain.linearRampToValueAtTime(0.065 * scale, t + 0.002);
        pGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.052);
        ping.connect(pGain);
        pGain.connect(chunkOut);
        ping.start(t);
        ping.stop(t + 0.06);
      }
    }
  }

  /**
   * Real-time physics-driven stone shard bounce & ricochet clink.
   * Voice-throttled so 32 flying fragments produce crisp, realistic tumbling marble/obsidian clatter.
   */
  public playShardBounce(options: {
    pan?: number;
    speed: number;
    size: number;
    color?: PieceColor;
    hitStatue?: boolean;
  }): void {
    if (!this.canPlay()) return;
    const { pan = 0, speed, size, color = 'w', hitStatue = false } = options;
    if (speed < 0.32) return;

    const nowMs = performance.now();
    // Sliding window voice cap: max 14 bounce grains per 350ms, min 22ms spacing
    if (nowMs - this.shardWindowStartMs > 350) {
      this.shardWindowStartMs = nowMs;
      this.shardBurstCount = 0;
    }
    if (this.shardBurstCount >= 14 || nowMs - this.lastShardSoundMs < 22) {
      return;
    }
    this.lastShardSoundMs = nowMs;
    this.shardBurstCount += 1;

    const ctx = this.ctx!;
    const now = ctx.currentTime;
    const normSpeed = clamp((speed - 0.25) / 3.4, 0.08, 1.0);
    // Smaller shards ring higher; larger chunks sound deeper
    const sizeNorm = clamp((size - 0.015) / 0.058, 0, 1);
    const colorBright = color === 'w' ? 1.12 : 0.94;
    const baseHz = (2450 - sizeNorm * 1450) * colorBright * randRange(0.90, 1.12);

    const out = this.createSpatialSend(pan, 0.62, 0.52);

    // Modal stone clink (2 inharmonic rock partials)
    const freqs = hitStatue ? [baseHz, baseHz * 1.48] : [baseHz, baseHz * 1.71];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.91, now + 0.032);

      const g = ctx.createGain();
      const amp = (idx === 0 ? 0.075 : 0.042) * normSpeed * (hitStatue ? 1.2 : 1.0);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(amp, now + 0.0018);
      g.gain.exponentialRampToValueAtTime(0.0001, now + (0.028 + sizeNorm * 0.024));

      osc.connect(g);
      g.connect(out);
      osc.start(now);
      osc.stop(now + 0.06);
    });

    // Tiny stone tick noise burst
    const tick = ctx.createBufferSource();
    tick.buffer = this.noiseBuffer!;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = baseHz * 1.15;
    bp.Q.value = 3.5;

    const tGain = ctx.createGain();
    tGain.gain.setValueAtTime(0.0001, now);
    tGain.gain.linearRampToValueAtTime(0.068 * normSpeed, now + 0.0015);
    tGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);

    tick.connect(bp);
    bp.connect(tGain);
    tGain.connect(out);
    tick.start(now, randRange(0, 1.5), 0.03);
  }

  // =========================================================================
  // Gothic Cathedral Bells & Royal Ceremonial Cues (Check, Checkmate, Promotion)
  // =========================================================================

  /**
   * Procedural Gothic cast-bronze cathedral bell toll using authentic minor-third bell partials:
   * Hum (0.5x), Prime (1.0x), Tierce (1.2x), Quint (1.5x), Nominal (2.0x)
   */
  private triggerCathedralBell(
    fundamentalHz: number,
    volume: number,
    decaySeconds: number,
    pan = 0
  ): void {
    if (!this.canPlay()) return;
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    const out = this.createSpatialSend(pan, 0.55, 1.15);

    const partials: Array<{ ratio: number; amp: number; decayMul: number }> = [
      { ratio: 0.5, amp: 0.48, decayMul: 1.35 },   // Deep Hum
      { ratio: 1.0, amp: 0.55, decayMul: 1.0 },    // Prime
      { ratio: 1.189, amp: 0.34, decayMul: 0.85 }, // Minor-third Tierce (Gothic sombre tone)
      { ratio: 1.498, amp: 0.22, decayMul: 0.65 }, // Quint
      { ratio: 2.0, amp: 0.26, decayMul: 0.55 },   // Nominal
      { ratio: 2.756, amp: 0.12, decayMul: 0.32 }, // Shimmer overtone
    ];

    for (const p of partials) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(fundamentalHz * p.ratio, now);

      const g = ctx.createGain();
      const peak = volume * p.amp;
      const tail = decaySeconds * p.decayMul;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(peak, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + tail);

      osc.connect(g);
      g.connect(out);
      osc.start(now);
      osc.stop(now + tail + 0.05);
    }

    // Iron clapper strike transient
    const clapper = ctx.createBufferSource();
    clapper.buffer = this.noiseBuffer!;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = fundamentalHz * 4.5;
    bp.Q.value = 4.0;
    const cGain = ctx.createGain();
    cGain.gain.setValueAtTime(0.0001, now);
    cGain.gain.linearRampToValueAtTime(volume * 0.24, now + 0.003);
    cGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
    clapper.connect(bp);
    bp.connect(cGain);
    cGain.connect(out);
    clapper.start(now, randRange(0, 1.0), 0.07);
  }

  public playCheckWarning(): void {
    this.recordEvent('check_bell');
    // Sombre Gothic bell (D3 = 146.8 Hz) echoing through the nave
    this.triggerCathedralBell(146.83, 0.26, 2.8, 0);
  }

  public playPromotionFanfare(pan = 0): void {
    this.recordEvent('promotion');
    if (!this.canPlay()) return;
    // Ascending radiant Gothic sanctum chimes (D4 -> A4)
    this.triggerCathedralBell(293.66, 0.16, 2.2, pan * 0.5);
    setTimeout(() => {
      this.triggerCathedralBell(440.0, 0.18, 2.6, pan * 0.5);
    }, 150);
  }

  public playKingStagger(pan = 0): void {
    this.recordEvent('king_stagger');
    if (!this.canPlay()) return;
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    const out = this.createSpatialSend(pan, 0.72, 0.90);

    // Deep monumental stone creak & fracture groan as the defeated King loses balance
    const src = ctx.createBufferSource();
    src.buffer = this.pinkNoiseBuffer!;
    src.loop = true;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(195, now);
    bp.frequency.exponentialRampToValueAtTime(88, now + 0.65);
    bp.Q.value = 3.2;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.28, now + 0.12);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);

    src.connect(bp);
    bp.connect(env);
    env.connect(out);
    src.start(now, 0.2);
    src.stop(now + 0.76);

    // Initial deep doom bell toll (A2 = 110 Hz)
    this.triggerCathedralBell(110.0, 0.30, 4.2, pan * 0.4);
  }

  public playKingFallImpact(color: PieceColor = 'b', pan = 0): void {
    this.recordEvent('king_fall_impact', color);
    if (!this.canPlay()) return;
    // Heavy stone statue crash + crown stone chips
    this.playStoneShatter('king', color, pan, 1.18);
    // Secondary metallic crown ring clattering on marble
    const ctx = this.ctx!;
    const now = ctx.currentTime + 0.04;
    const out = this.createSpatialSend(pan, 0.75, 0.85);
    [1380, 2190, 3260].forEach((hz, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(hz, now);
      osc.frequency.exponentialRampToValueAtTime(hz * 0.96, now + 0.45);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.065 / (i + 1), now + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
      osc.connect(g);
      g.connect(out);
      osc.start(now);
      osc.stop(now + 0.52);
    });
    // Solemn low sanctum judgment bell
    setTimeout(() => {
      this.triggerCathedralBell(82.41, 0.28, 4.6, 0);
    }, 180);
  }

  /**
   * Adapts acoustic reverberation balance across all 4 monumental venues:
   * Cathedral (deep vaulted stone), Acropolis (open colonnade), Red Fort (courtyard sandstone),
   * and Olympic Stadium (vast open-air amphitheater).
   */
  public setArenaAcoustics(arena: 'cathedral' | 'monument' | 'redfort' | 'olympic'): void {
    this.recordEvent('arena_acoustics', arena);
    if (!this.ctx || !this.reverbWetGain) return;
    const now = this.ctx.currentTime;
    const wetByArena: Record<string, number> = {
      cathedral: 0.58,
      monument: 0.38,
      redfort: 0.44,
      olympic: 0.48,
    };
    const targetWet = wetByArena[arena] ?? 0.48;
    this.reverbWetGain.gain.setTargetAtTime(targetWet, now, 0.25);
  }

  public playHintChime(pan = 0): void {
    this.recordEvent('hint_chime');
    if (!this.canPlay()) return;
    this.triggerCathedralBell(587.33, 0.11, 1.4, pan);
  }

  public playArenaTransition(): void {
    this.recordEvent('arena_transition');
    if (!this.canPlay()) return;
    this.triggerCathedralBell(220.0, 0.14, 2.2, -0.3);
    setTimeout(() => {
      this.triggerCathedralBell(329.63, 0.12, 2.4, 0.3);
    }, 120);
  }

  public playClockTick(urgent = false): void {
    if (!this.canPlay()) return;
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    const out = this.createSpatialSend(0, 0.45, 0.15);
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(urgent ? 980 : 720, now);
    osc.frequency.exponentialRampToValueAtTime(urgent ? 520 : 380, now + 0.03);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(urgent ? 0.09 : 0.04, now + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.038);
    osc.connect(g);
    g.connect(out);
    osc.start(now);
    osc.stop(now + 0.045);
  }
}

export const cathedralAudio = new CathedralAudioEngine();
