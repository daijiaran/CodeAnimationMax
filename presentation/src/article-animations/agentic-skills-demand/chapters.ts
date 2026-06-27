import type { ChapterDef } from "../../registry/types";
import Coldopen from "./chapters/01-coldopen/Coldopen";
import { steps as coldopenSteps } from "./chapters/01-coldopen/steps";
import MarketShift from "./chapters/02-market-shift/MarketShift";
import { steps as marketShiftSteps } from "./chapters/02-market-shift/steps";
import TraditionalDemand from "./chapters/03-traditional-demand/TraditionalDemand";
import { steps as traditionalDemandSteps } from "./chapters/03-traditional-demand/steps";
import EmergingDemand from "./chapters/04-emerging-demand/EmergingDemand";
import { steps as emergingDemandSteps } from "./chapters/04-emerging-demand/steps";
import Divergence from "./chapters/05-divergence/Divergence";
import { steps as divergenceSteps } from "./chapters/05-divergence/steps";
import Priorities from "./chapters/06-priorities/Priorities";
import { steps as prioritiesSteps } from "./chapters/06-priorities/steps";

export const AGENTIC_SKILLS_DEMAND_CHAPTERS: ChapterDef[] = [
  {
    id: "coldopen",
    title: "问题已经变了",
    steps: coldopenSteps,
    Component: Coldopen,
  },
  {
    id: "market-shift",
    title: "从试用到重构",
    steps: marketShiftSteps,
    Component: MarketShift,
  },
  {
    id: "traditional-demand",
    title: "传统产业要稳流程",
    steps: traditionalDemandSteps,
    Component: TraditionalDemand,
  },
  {
    id: "emerging-demand",
    title: "新兴产业要增长能力",
    steps: emergingDemandSteps,
    Component: EmergingDemand,
  },
  {
    id: "divergence",
    title: "稳定型 vs 增长型",
    steps: divergenceSteps,
    Component: Divergence,
  },
  {
    id: "priorities",
    title: "先做哪些 Skill",
    steps: prioritiesSteps,
    Component: Priorities,
  },
];
