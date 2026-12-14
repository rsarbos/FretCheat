import { getAudioContext } from './audioSynth';

export type SongStemId = 'drums' | 'bass' | 'harmony' | 'vocals';

export interface SongStemLevels {
  drums: number;
  bass: number;
  harmony: number;
  vocals: number;
}

export interface SynthStemLevels {
  drums: number;
  bass: number;
  chords: number;
}

export const DEFAULT_SONG_STEMS: SongStemLevels = {
  drums: 1,
  bass: 1,
  harmony: 1,
  vocals: 1,
};

export const BACKING_PRESET_STEMS: SongStemLevels = {
  drums: 1.12,
  bass: 1.08,
  harmony: 1.15,
  vocals: 0,
};

export const DEFAULT_SYNTH_STEMS: SynthStemLevels = {
  drums: 1,
  bass: 1,
  chords: 1,
};

/**
 * Real-time Web Audio 4-Stem DSP Splitter & Player.
 * Separates an uploaded MP3/WAV/OGG AudioBuffer into Drums, Bass, Harmony/Chords,
 * and Center Vocals/Lead using complementary Mid-Side matrixing & crossover filters.
 */
export class SongStemPlayer {
  private buffer: AudioBuffer | null = null;
  private sourceNode: AudioBufferSourceNode | null = null;
  private playing = false;
  private playbackRate = 1;
  private offsetSec = 0;
  private startedAtCtxTime = 0;
  private onEndedCb: (() => void) | null = null;

  private levels: SongStemLevels = { ...DEFAULT_SONG_STEMS };
  private muted: Record<SongStemId, boolean> = {
    drums: false,
    bass: false,
    harmony: false,
    vocals: false,
  };
  private soloStem: SongStemId | null = null;

  private drumsGain: GainNode | null = null;
  private bassGain: GainNode | null = null;
  private harmonyGain: GainNode | null = null;
  private vocalsGain: GainNode | null = null;
  private masterGain: GainNode | null = null;

  public loadBuffer(buffer: AudioBuffer) {
    this.stopInternal(false);
    this.buffer = buffer;
    this.offsetSec = 0;
  }

  public setOnEnded(cb: () => void) {
    this.onEndedCb = cb;
  }

  public isPlaying(): boolean {
    return this.playing;
  }

  public getDuration(): number {
    return this.buffer?.duration ?? 0;
  }

  public getCurrentTime(): number {
    if (!this.buffer) return 0;
    if (!this.playing) return this.offsetSec;
    const ctx = getAudioContext();
    const elapsed = (ctx.currentTime - this.startedAtCtxTime) * this.playbackRate;
    return Math.min(this.buffer.duration, Math.max(0, this.offsetSec + elapsed));
  }

  public setPlaybackRate(rate: number) {
    const clamped = Math.max(0.5, Math.min(1.5, rate));
    if (this.playing) {
      this.offsetSec = this.getCurrentTime();
      this.startedAtCtxTime = getAudioContext().currentTime;
      if (this.sourceNode) {
        this.sourceNode.playbackRate.setValueAtTime(clamped, getAudioContext().currentTime);
      }
    }
    this.playbackRate = clamped;
  }

  public setStemControls(
    levels: SongStemLevels,
    muted: Record<SongStemId, boolean>,
    soloStem: SongStemId | null
  ) {
    this.levels = { ...levels };
    this.muted = { ...muted };
    this.soloStem = soloStem;
    this.applyEffectiveGains();
  }

  private getEffectiveGain(stem: SongStemId): number {
    if (this.soloStem !== null) {
      return this.soloStem === stem && !this.muted[stem] ? this.levels[stem] : 0;
    }
    return this.muted[stem] ? 0 : this.levels[stem];
  }

  private applyEffectiveGains() {
    if (!this.drumsGain || !this.bassGain || !this.harmonyGain || !this.vocalsGain) return;
    const ctx = getAudioContext();
    const t = ctx.currentTime;
    this.drumsGain.gain.setTargetAtTime(this.getEffectiveGain('drums'), t, 0.02);
    this.bassGain.gain.setTargetAtTime(this.getEffectiveGain('bass'), t, 0.02);
    this.harmonyGain.gain.setTargetAtTime(this.getEffectiveGain('harmony'), t, 0.02);
    this.vocalsGain.gain.setTargetAtTime(this.getEffectiveGain('vocals'), t, 0.02);
  }

  public play(fromSec?: number) {
    if (!this.buffer) return;
    if (typeof fromSec === 'number') {
      this.offsetSec = Math.max(0, Math.min(this.buffer.duration - 0.02, fromSec));
    }
    if (this.offsetSec >= this.buffer.duration - 0.05) {
      this.offsetSec = 0;
    }

    this.stopInternal(false);

    const ctx = getAudioContext();
    const src = ctx.createBufferSource();
    src.buffer = this.buffer;
    src.playbackRate.value = this.playbackRate;

    const master = ctx.createGain();
    master.gain.value = 0.92;
    master.connect(ctx.destination);

    const drumsGain = ctx.createGain();
    const bassGain = ctx.createGain();
    const harmonyGain = ctx.createGain();
    const vocalsGain = ctx.createGain();

    this.masterGain = master;
    this.drumsGain = drumsGain;
    this.bassGain = bassGain;
    this.harmonyGain = harmonyGain;
    this.vocalsGain = vocalsGain;

    const isStereo = this.buffer.numberOfChannels >= 2;
    const splitter = ctx.createChannelSplitter(isStereo ? 2 : 1);
    src.connect(splitter);

    // Mid = 0.5 * (L + R) for stereo, or mono channel
    const midSum = ctx.createGain();
    midSum.gain.value = isStereo ? 0.5 : 1.0;

    // Side = 0.5 * (L - R) for stereo
    const sideDiff = ctx.createGain();
    sideDiff.gain.value = 0.5;

    if (isStereo) {
      splitter.connect(midSum, 0);
      splitter.connect(midSum, 1);

      const invR = ctx.createGain();
      invR.gain.value = -1;
      splitter.connect(sideDiff, 0);
      splitter.connect(invR, 1);
      invR.connect(sideDiff);
    } else {
      splitter.connect(midSum, 0);
    }

    // 1. BASS STEM: < 175 Hz from Mid
    const bassLp1 = ctx.createBiquadFilter();
    bassLp1.type = 'lowpass';
    bassLp1.frequency.value = 175;
    bassLp1.Q.value = 0.707;
    midSum.connect(bassLp1);
    bassLp1.connect(bassGain);
    bassGain.connect(master);

    // 2. DRUMS STEM: Kick punch (65–130 Hz bandpass) + Snare/Hi-hat transient top (> 4300 Hz)
    const kickBp = ctx.createBiquadFilter();
    kickBp.type = 'bandpass';
    kickBp.frequency.value = 92;
    kickBp.Q.value = 1.15;
    const kickBoost = ctx.createGain();
    kickBoost.gain.value = 1.15;
    midSum.connect(kickBp);
    kickBp.connect(kickBoost);
    kickBoost.connect(drumsGain);

    const hatHp = ctx.createBiquadFilter();
    hatHp.type = 'highpass';
    hatHp.frequency.value = 4300;
    hatHp.Q.value = 0.707;
    src.connect(hatHp);
    hatHp.connect(drumsGain);
    drumsGain.connect(master);

    // 3. HARMONY / RHYTHM BACKING STEM: Stereo Side (175–4300 Hz) + warm low-mid body
    const harmLowMid = ctx.createBiquadFilter();
    harmLowMid.type = 'bandpass';
    harmLowMid.frequency.value = 265;
    harmLowMid.Q.value = 1.1;
    const harmLowMidGain = ctx.createGain();
    harmLowMidGain.gain.value = isStereo ? 0.52 : 0.75;
    midSum.connect(harmLowMid);
    harmLowMid.connect(harmLowMidGain);
    harmLowMidGain.connect(harmonyGain);

    if (isStereo) {
      const sideHp = ctx.createBiquadFilter();
      sideHp.type = 'highpass';
      sideHp.frequency.value = 175;
      const sideLp = ctx.createBiquadFilter();
      sideLp.type = 'lowpass';
      sideLp.frequency.value = 4300;

      const merger = ctx.createChannelMerger(2);
      const sideR = ctx.createGain();
      sideR.gain.value = -1;

      sideDiff.connect(sideHp);
      sideHp.connect(sideLp);
      sideLp.connect(merger, 0, 0);
      sideLp.connect(sideR);
      sideR.connect(merger, 0, 1);

      const sideBoost = ctx.createGain();
      sideBoost.gain.value = 1.15;
      merger.connect(sideBoost);
      sideBoost.connect(harmonyGain);
    } else {
      // Mono fallback chord presence around 1.8k-3.8k
      const monoHarmBp = ctx.createBiquadFilter();
      monoHarmBp.type = 'bandpass';
      monoHarmBp.frequency.value = 2400;
      monoHarmBp.Q.value = 0.9;
      const monoHarmGain = ctx.createGain();
      monoHarmGain.gain.value = 0.55;
      midSum.connect(monoHarmBp);
      monoHarmBp.connect(monoHarmGain);
      monoHarmGain.connect(harmonyGain);
    }
    harmonyGain.connect(master);

    // 4. VOCALS / LEAD SOLO STEM: Center Mid presence (380 Hz – 4100 Hz)
    const voxHp = ctx.createBiquadFilter();
    voxHp.type = 'highpass';
    voxHp.frequency.value = 380;
    voxHp.Q.value = 0.707;
    const voxLp = ctx.createBiquadFilter();
    voxLp.type = 'lowpass';
    voxLp.frequency.value = 4100;
    voxLp.Q.value = 0.707;
    midSum.connect(voxHp);
    voxHp.connect(voxLp);
    voxLp.connect(vocalsGain);
    vocalsGain.connect(master);

    this.applyEffectiveGains();

    this.sourceNode = src;
    this.startedAtCtxTime = ctx.currentTime;
    this.playing = true;

    src.onended = () => {
      if (this.sourceNode === src && this.playing) {
        this.playing = false;
        this.offsetSec = 0;
        this.sourceNode = null;
        this.onEndedCb?.();
      }
    };

    src.start(0, this.offsetSec);
  }

  public pause() {
    if (!this.playing) return;
    this.offsetSec = this.getCurrentTime();
    this.stopInternal(false);
  }

  public seek(sec: number) {
    if (!this.buffer) return;
    const clamped = Math.max(0, Math.min(this.buffer.duration - 0.02, sec));
    this.offsetSec = clamped;
    if (this.playing) {
      this.play(clamped);
    }
  }

  public destroy() {
    this.stopInternal(true);
    this.buffer = null;
  }

  private stopInternal(clearBuffers: boolean) {
    this.playing = false;
    if (this.sourceNode) {
      const node = this.sourceNode;
      this.sourceNode = null;
      node.onended = null;
      try {
        node.stop();
        node.disconnect();
      } catch {
        // ignore if already stopped
      }
    }
    if (this.masterGain) {
      try {
        this.masterGain.disconnect();
      } catch {
        // ignore
      }
    }
    if (clearBuffers) {
      this.drumsGain = null;
      this.bassGain = null;
      this.harmonyGain = null;
      this.vocalsGain = null;
      this.masterGain = null;
    }
  }
}
