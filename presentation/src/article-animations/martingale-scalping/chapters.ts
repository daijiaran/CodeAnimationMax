import type { ChapterDef } from "../../registry/types";
import ScalpingFrame from "./chapters/01-scalping-frame/ScalpingFrame";
import { steps as scalpingFrameSteps } from "./chapters/01-scalping-frame/steps";
import PositionLadder from "./chapters/02-position-ladder/PositionLadder";
import { steps as positionLadderSteps } from "./chapters/02-position-ladder/steps";
import StabilityTrap from "./chapters/03-stability-trap/StabilityTrap";
import { steps as stabilityTrapSteps } from "./chapters/03-stability-trap/steps";
import LossStreak from "./chapters/04-loss-streak/LossStreak";
import { steps as lossStreakSteps } from "./chapters/04-loss-streak/steps";
import RiskBoundary from "./chapters/05-risk-boundary/RiskBoundary";
import { steps as riskBoundarySteps } from "./chapters/05-risk-boundary/steps";

export const MARTINGALE_SCALPING_CHAPTERS: ChapterDef[] = [
  {
    id: "scalping-frame",
    title: "两个词拆开看",
    steps: scalpingFrameSteps,
    Component: ScalpingFrame,
  },
  {
    id: "position-ladder",
    title: "仓位阶梯怎么变重",
    steps: positionLadderSteps,
    Component: PositionLadder,
  },
  {
    id: "stability-trap",
    title: "为什么看起来稳",
    steps: stabilityTrapSteps,
    Component: StabilityTrap,
  },
  {
    id: "loss-streak",
    title: "连亏概率才是核心风险",
    steps: lossStreakSteps,
    Component: LossStreak,
  },
  {
    id: "risk-boundary",
    title: "真实问题和安全边界",
    steps: riskBoundarySteps,
    Component: RiskBoundary,
  },
];
