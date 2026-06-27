import type { StepNote } from "../../registry/types";

/**
 * Per-step notes for this chapter.
 *
 * Length === number of steps the chapter component renders.
 * Index i === the screen rendered for `step === i` in `Example.tsx`.
 * These strings are not displayed by the runtime; they make the chapter
 * structure reviewable and keep the stepper from drifting out of range.
 */
export const steps: StepNote[] = [
  // step 0 — magazine cover
  "Magazine cover: headline, kicker, and click cue.",
  // step 1 — split layout
  "Split layout: hero number plus explanatory body.",
  // step 2 — pull-quote close
  "Pull-quote close: final statement and docs pointer.",
];
