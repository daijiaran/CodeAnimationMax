import type { ChapterDef } from "./types";
import Coldopen from "../chapters/01-coldopen/Coldopen";
import { steps as coldopenSteps } from "../chapters/01-coldopen/steps";
import Mechanism from "../chapters/02-mechanism/Mechanism";
import { steps as mechanismSteps } from "../chapters/02-mechanism/steps";
import Timing from "../chapters/03-timing/Timing";
import { steps as timingSteps } from "../chapters/03-timing/steps";
import RiskNumbers from "../chapters/04-risk-numbers/RiskNumbers";
import { steps as riskNumberSteps } from "../chapters/04-risk-numbers/steps";
import FitMap from "../chapters/05-fit-map/FitMap";
import { steps as fitMapSteps } from "../chapters/05-fit-map/steps";
import Guardrails from "../chapters/06-guardrails/Guardrails";
import { steps as guardrailSteps } from "../chapters/06-guardrails/steps";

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
    id: "coldopen",
    title: "策略不是万能钥匙",
    steps: coldopenSteps,
    Component: Coldopen,
  },
  {
    id: "mechanism",
    title: "马丁怎么运转",
    steps: mechanismSteps,
    Component: Mechanism,
  },
  {
    id: "timing",
    title: "入场时机为什么关键",
    steps: timingSteps,
    Component: Timing,
  },
  {
    id: "risk-numbers",
    title: "指数级加仓和连亏概率",
    steps: riskNumberSteps,
    Component: RiskNumbers,
  },
  {
    id: "fit-map",
    title: "适合与不适合",
    steps: fitMapSteps,
    Component: FitMap,
  },
  {
    id: "guardrails",
    title: "新手安全边界与结论",
    steps: guardrailSteps,
    Component: Guardrails,
  },
];
