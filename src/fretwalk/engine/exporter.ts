/**
 * Client-side exporters for full-resolution 1080x1920 PNG frames, 44.1kHz WAV audio,
 * and synchronized 9:16 vertical video with Karplus-Strong pattern & pulse audio via MediaRecorder.
 */

import {
  AudioPerformanceOptions,
  buildWalkPerformanceEvents,
  encodeWavBlob,
  synthesizeWalkSamples,
} from './audio';
import { StepState, WalkTimeline } from './easing';
import { ChordWalk } from './music';
import { ChordWalkCanvasRenderer, RenderStyleOptions } from './renderer';

export interface VideoExportOptions {
  width: number;
  height: number;
  fps: number;
  includeAudio: boolean;
  audioOptions: AudioPerformanceOptions;
  style: RenderStyleOptions;
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function safeSlug(walk: ChordWalk): string {
  return `${walk.chordName}_${walk.voicingType}_${walk.stringGroupName}`
    .toLowerCase()
    .replace(/#/g, 'sharp')
    .replace(/[^a-z0-9_-]+/g, '_');
}

export async function exportFramePng(
  walk: ChordWalk,
  state: StepState,
  style: RenderStyleOptions,
  width = 1080,
  height = 1920,
): Promise<void> {
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable.');

  const renderer = new ChordWalkCanvasRenderer(walk, width, height, style);
  renderer.renderFrame(ctx, state);

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Failed to encode PNG frame.');

  const stepNum = state.stepIndex + 1;
  triggerDownload(blob, `${safeSlug(walk)}_step${stepNum}.png`);
}

export function exportWalkWav(
  walk: ChordWalk,
  timeline: WalkTimeline,
  audioOptions: AudioPerformanceOptions,
): void {
  const samples = synthesizeWalkSamples(walk, timeline, 44100, audioOptions);
  const blob = encodeWavBlob(samples, 44100);
  triggerDownload(blob, `${safeSlug(walk)}_${audioOptions.pattern}.wav`);
}

function pickBestVideoMimeType(): { mimeType: string; ext: string } {
  const candidates = [
    { mimeType: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4' },
    { mimeType: 'video/mp4', ext: 'mp4' },
    { mimeType: 'video/webm;codecs=vp9,opus', ext: 'webm' },
    { mimeType: 'video/webm;codecs=vp8,opus', ext: 'webm' },
    { mimeType: 'video/webm', ext: 'webm' },
  ];
  for (const c of candidates) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(c.mimeType)) {
      return c;
    }
  }
  return { mimeType: '', ext: 'webm' };
}

export async function exportWalkVideo(
  walk: ChordWalk,
  timeline: WalkTimeline,
  options: VideoExportOptions,
  onProgress: (progress01: number) => void,
  signal?: AbortSignal,
): Promise<{ filename: string; mimeType: string }> {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Video recording is not supported in this browser.');
  }
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  const canvas = document.createElement('canvas');
  canvas.width = options.width;
  canvas.height = options.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable.');

  const performanceEvents = buildWalkPerformanceEvents(walk, timeline, options.audioOptions);
  const perfContext = {
    events: performanceEvents,
    pattern: options.audioOptions.pattern,
    animateArpeggio: true,
  };
  const renderer = new ChordWalkCanvasRenderer(walk, options.width, options.height, options.style);
  renderer.renderFrame(ctx, timeline.stateAtTime(0), perfContext);

  const videoStream = canvas.captureStream(options.fps);
  let audioCtx: AudioContext | null = null;
  let audioSource: AudioBufferSourceNode | null = null;
  const combinedTracks: MediaStreamTrack[] = [...videoStream.getVideoTracks()];

  if (options.includeAudio) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    audioCtx = new AudioCtx();
    if (audioCtx.state === 'suspended') {
      await audioCtx.resume();
    }
    const samples = synthesizeWalkSamples(walk, timeline, audioCtx.sampleRate, options.audioOptions);
    const buffer = audioCtx.createBuffer(1, samples.length, audioCtx.sampleRate);
    buffer.getChannelData(0).set(samples);

    const dest = audioCtx.createMediaStreamDestination();
    audioSource = audioCtx.createBufferSource();
    audioSource.buffer = buffer;
    audioSource.connect(dest);
    combinedTracks.push(...dest.stream.getAudioTracks());
  }

  const combinedStream = new MediaStream(combinedTracks);
  const { mimeType, ext } = pickBestVideoMimeType();
  const recorderOptions: MediaRecorderOptions = {
    videoBitsPerSecond: options.width >= 1080 ? 8_000_000 : 4_500_000,
    ...(mimeType ? { mimeType } : {}),
  };

  const recorder = new MediaRecorder(combinedStream, recorderOptions);
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const stopped = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => {
      resolve(new Blob(chunks, { type: mimeType || 'video/webm' }));
    };
    recorder.onerror = () => reject(new Error('MediaRecorder encountered an encoding error.'));
  });

  recorder.start(200);
  if (audioSource) {
    audioSource.start();
  }

  const startMs = performance.now();
  const totalMs = timeline.totalDuration * 1000;

  await new Promise<void>((resolve, reject) => {
    let rafId = 0;
    const step = (now: number) => {
      if (signal?.aborted) {
        cancelAnimationFrame(rafId);
        reject(new Error('Export cancelled.'));
        return;
      }
      const elapsedSec = (now - startMs) / 1000;
      const clampedSec = Math.min(timeline.totalDuration, Math.max(0, elapsedSec));
      renderer.renderFrame(ctx, timeline.stateAtTime(clampedSec), perfContext);
      onProgress(Math.min(1, clampedSec / Math.max(0.001, timeline.totalDuration)));

      if (now - startMs >= totalMs + 80) {
        resolve();
      } else {
        rafId = requestAnimationFrame(step);
      }
    };
    rafId = requestAnimationFrame(step);
  }).catch((err) => {
    if (recorder.state !== 'inactive') recorder.stop();
    if (audioSource) {
      try {
        audioSource.stop();
      } catch {
        // ignore
      }
    }
    if (audioCtx) {
      audioCtx.close().catch(() => {});
    }
    throw err;
  });

  if (recorder.state !== 'inactive') {
    recorder.stop();
  }
  if (audioSource) {
    try {
      audioSource.stop();
    } catch {
      // ignore
    }
  }

  const blob = await stopped;
  if (audioCtx) {
    audioCtx.close().catch(() => {});
  }
  videoStream.getTracks().forEach((t) => t.stop());

  const filename = `${safeSlug(walk)}_${options.audioOptions.pattern}_${options.width}x${options.height}.${ext}`;
  triggerDownload(blob, filename);
  return { filename, mimeType: mimeType || 'video/webm' };
}
