/**
 * Easing functions and seamless, beat-locked timeline interpolation helpers.
 *
 * Every step `i` occupies an exact equal slot `[i * stepDuration, (i + 1) * stepDuration)`:
 *   - Hold phase `[0, holdDuration)`: settled cleanly on step `i` while Beat 1 & Beat 2 sound.
 *   - Glide phase `[holdDuration, stepDuration)`: smooth cubic ease-in-out glide from step `i`
 *     into the next step `(i + 1) % numSteps`, landing right on Beat 1 of the next step.
 *
 * When `loopWrap` is true, the final step glides seamlessly back to step 0 right before
 * `t` wraps to `0`, guaranteeing zero visual jump and sample-accurate rhythmic continuity.
 */

export function clamp01(x: number): number {
  return x < 0 ? 0 : x > 1 ? 1 : x;
}

export function easeInOutCubic(t: number): number {
  const c = clamp01(t);
  if (c < 0.5) {
    return 4 * c * c * c;
  }
  const u = -2 * c + 2;
  return 1 - (u * u * u) / 2;
}

export function easeOutCubic(t: number): number {
  const c = clamp01(t);
  const u = 1 - c;
  return 1 - u * u * u;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export interface StepState {
  stepIndex: number;
  prevIndex: number;
  transitionT: number;
  easedT: number;
  holdT: number;
  inTransition: boolean;
  globalT: number;
  currentTime: number;
}

export class WalkTimeline {
  readonly numSteps: number;
  readonly stepDuration: number;
  readonly fps: number;
  readonly transitionRatio: number;
  readonly transitionDuration: number;
  readonly holdDuration: number;
  readonly loopWrap: boolean;
  readonly totalDuration: number;
  readonly totalFrames: number;

  constructor(
    numSteps: number,
    stepDuration = 1.25,
    fps = 30,
    transitionRatio = 0.3,
    loopWrap = true,
  ) {
    if (numSteps < 1) {
      throw new Error('Timeline requires at least 1 step.');
    }
    this.numSteps = numSteps;
    this.stepDuration = Math.max(0.3, stepDuration);
    this.fps = Math.round(fps);
    this.transitionRatio = Math.max(0.1, Math.min(0.75, transitionRatio));
    this.transitionDuration = this.stepDuration * this.transitionRatio;
    this.holdDuration = Math.max(0.05, this.stepDuration - this.transitionDuration);
    this.loopWrap = loopWrap;
    this.totalDuration = this.numSteps * this.stepDuration;
    this.totalFrames = Math.max(1, Math.round(this.totalDuration * this.fps));
  }

  /** Time in seconds when step `idx` is cleanly settled at Beat 1 (for jumping/previewing). */
  settledTimeForStep(stepIdx: number): number {
    const clamped = Math.max(0, Math.min(this.numSteps - 1, stepIdx));
    return clamped * this.stepDuration;
  }

  /** Onset time in seconds when Beat 1 of step `idx` sounds (strictly periodic across loops). */
  strumOnsetForStep(stepIdx: number): number {
    return stepIdx * this.stepDuration + 0.008;
  }

  stateAtFrame(frameIdx: number): StepState {
    return this.stateAtTime(frameIdx / this.fps);
  }

  stateAtTime(tRaw: number): StepState {
    const t = Math.max(0, Math.min(this.totalDuration, tRaw));
    const globalT = clamp01(t / Math.max(1e-6, this.totalDuration));

    let stepIdx = Math.floor(t / this.stepDuration);
    let stepT: number;

    if (stepIdx >= this.numSteps) {
      stepIdx = this.numSteps - 1;
      stepT = this.stepDuration;
    } else {
      stepT = t - stepIdx * this.stepDuration;
    }

    const prevOfCurrent =
      stepIdx > 0
        ? stepIdx - 1
        : this.loopWrap && this.numSteps > 1
          ? this.numSteps - 1
          : 0;

    // 1. Hold phase on `stepIdx`
    if (stepT < this.holdDuration) {
      return {
        stepIndex: stepIdx,
        prevIndex: prevOfCurrent,
        transitionT: 1,
        easedT: 1,
        holdT: clamp01(stepT / Math.max(1e-6, this.holdDuration)),
        inTransition: false,
        globalT,
        currentTime: t,
      };
    }

    // 2. Final step of a non-looping one-shot export stays settled on the final chord
    const isLastStep = stepIdx === this.numSteps - 1;
    if (isLastStep && (!this.loopWrap || this.numSteps === 1)) {
      return {
        stepIndex: stepIdx,
        prevIndex: prevOfCurrent,
        transitionT: 1,
        easedT: 1,
        holdT: 1,
        inTransition: false,
        globalT,
        currentTime: t,
      };
    }

    // 3. Pre-arrival glide from `stepIdx` into `nextIdx` (wrapping seamlessly to 0 on last step)
    const nextIdx = (stepIdx + 1) % this.numSteps;
    const raw = clamp01((stepT - this.holdDuration) / Math.max(1e-6, this.transitionDuration));
    return {
      stepIndex: nextIdx,
      prevIndex: stepIdx,
      transitionT: raw,
      easedT: easeInOutCubic(raw),
      holdT: 0,
      inTransition: true,
      globalT,
      currentTime: t,
    };
  }
}
