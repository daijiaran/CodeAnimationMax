import type { ComponentType } from "react";

export interface ChapterStepProps {
  step: number; // 0..(steps.length - 1)
}

/**
 * One developer-facing note for a visual step.
 * The text is not rendered by the runtime; it exists to make step counts
 * explicit and readable in code review.
 */
export type StepNote = string;

export interface ChapterDef {
  id: string;
  title: string;
  /**
   * Per-step notes. **Length === total steps in this chapter.**
   * This is the single source of truth for the runtime step count.
   */
  steps: StepNote[];
  Component: ComponentType<ChapterStepProps>;
}
