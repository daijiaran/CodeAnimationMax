import type { ChapterDef } from "./types";
import ExampleChapter from "../chapters/01-example/Example";
import { steps as exampleSteps } from "../chapters/01-example/steps";

/**
 * Order = order of presentation.
 *
 * Each chapter MUST provide a `steps: StepNote[]` array. Its length
 * is the chapter's step count — there is no `totalSteps` to maintain
 * separately. This keeps the runtime stepper and the chapter `.tsx`
 * switch on `step` from drifting apart.
 *
 * Visual styling (color, fonts) comes entirely from the active theme —
 * chapters never hard-code palette / font names. See THEMES.md.
 */
export const CHAPTERS: ChapterDef[] = [
  {
    id: "example",
    title: "示例章节",
    steps: exampleSteps,
    Component: ExampleChapter,
  },
];
