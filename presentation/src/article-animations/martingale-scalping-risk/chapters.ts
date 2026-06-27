import type { ChapterDef } from "../../registry/types";
import Coldopen from "./chapters/01-coldopen/Coldopen";
import { steps as coldopenSteps } from "./chapters/01-coldopen/steps";
import Mechanism from "./chapters/02-mechanism/Mechanism";
import { steps as mechanismSteps } from "./chapters/02-mechanism/steps";
import PositionStack from "./chapters/03-position-stack/PositionStack";
import { steps as positionStackSteps } from "./chapters/03-position-stack/steps";
import LossAsymmetry from "./chapters/04-loss-asymmetry/LossAsymmetry";
import { steps as lossAsymmetrySteps } from "./chapters/04-loss-asymmetry/steps";
import ProbabilityTrap from "./chapters/05-probability-trap/ProbabilityTrap";
import { steps as probabilityTrapSteps } from "./chapters/05-probability-trap/steps";
import Guardrails from "./chapters/06-guardrails/Guardrails";
import { steps as guardrailsSteps } from "./chapters/06-guardrails/steps";

export const MARTINGALE_SCALPING_RISK_CHAPTERS: ChapterDef[] = [
  {
    id: "coldopen",
    title: "收益错觉先打破",
    steps: coldopenSteps,
    Component: Coldopen,
  },
  {
    id: "mechanism",
    title: "它到底怎么运行",
    steps: mechanismSteps,
    Component: Mechanism,
  },
  {
    id: "position-stack",
    title: "31,000 仓位只为 12.39",
    steps: positionStackSteps,
    Component: PositionStack,
  },
  {
    id: "loss-asymmetry",
    title: "小赢和大亏不是一个量级",
    steps: lossAsymmetrySteps,
    Component: LossAsymmetry,
  },
  {
    id: "probability-trap",
    title: "高频会放大尾部风险",
    steps: probabilityTrapSteps,
    Component: ProbabilityTrap,
  },
  {
    id: "guardrails",
    title: "能不能用，先看边界",
    steps: guardrailsSteps,
    Component: Guardrails,
  },
];
