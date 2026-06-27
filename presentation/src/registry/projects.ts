import martingaleTimeline from "../../public/generated/martingale/timeline.json";
import martingaleScalpingTimeline from "../../public/generated/martingale-scalping/timeline.json";
import martingaleScalpingRiskTimeline from "../../public/generated/martingale-scalping-risk/timeline.json";
import agenticSkillsDemandTimeline from "../../public/generated/agentic-skills-demand/timeline.json";
import goldSlowSelloffTimeline from "../../public/generated/gold-slow-selloff/timeline.json";
import { AGENTIC_SKILLS_DEMAND_CHAPTERS } from "../article-animations/agentic-skills-demand/chapters";
import { GOLD_SLOW_SELLOFF_CHAPTERS } from "../article-animations/gold-slow-selloff/chapters";
import { MARTINGALE_SCALPING_RISK_CHAPTERS } from "../article-animations/martingale-scalping-risk/chapters";
import { MARTINGALE_SCALPING_CHAPTERS } from "../article-animations/martingale-scalping/chapters";
import type { TimelineData } from "../types/timeline";
import type { StageConfig } from "../components/Stage";
import { CHAPTERS as MARTINGALE_CHAPTERS } from "./chapters";
import type { ChapterDef } from "./types";

export interface PresentationProject {
  id: string;
  title: string;
  sourceArticle: string;
  chapters: ChapterDef[];
  timeline?: TimelineData;
  stage?: StageConfig;
}

export const PROJECTS = {
  martingale: {
    id: "martingale",
    title: "量化交易入门：不同策略适合不同行情",
    sourceArticle: "Airtical/1.md",
    chapters: MARTINGALE_CHAPTERS,
    timeline: martingaleTimeline as TimelineData,
  },
  "martingale-scalping": {
    id: "martingale-scalping",
    title: "马丁剥头皮策略",
    sourceArticle: "Airtical/2.md",
    chapters: MARTINGALE_SCALPING_CHAPTERS,
    timeline: martingaleScalpingTimeline as TimelineData,
  },
  "martingale-scalping-risk": {
    id: "martingale-scalping-risk",
    title: "马丁剥头皮策略的收益错觉",
    sourceArticle: "Airtical/3.md",
    chapters: MARTINGALE_SCALPING_RISK_CHAPTERS,
    timeline: martingaleScalpingRiskTimeline as TimelineData,
    stage: {
      layoutProfile: "desktop_video",
      width: 2560,
      height: 1300,
      fit: "contain",
      captionReserve: 140,
      subtitleSafeBottom: 110,
      subtitleFontSize: 68,
      stagePadX: 140,
      stagePadY: 86,
    },
  },
  "agentic-skills-demand": {
    id: "agentic-skills-demand",
    title: "智能体工作流与 Skill 制作需求分析",
    sourceArticle: "Airtical/4.md",
    chapters: AGENTIC_SKILLS_DEMAND_CHAPTERS,
    timeline: agenticSkillsDemandTimeline as TimelineData,
    stage: {
      layoutProfile: "desktop_video",
      width: 2560,
      height: 1300,
      fit: "contain",
      captionReserve: 140,
      subtitleSafeBottom: 110,
      subtitleFontSize: 45,
      stagePadX: 140,
      stagePadY: 86,
    },
  },
  "gold-slow-selloff": {
    id: "gold-slow-selloff",
    title: "黄金天天阴跌100点，你们爆仓了吗？",
    sourceArticle: "Airtical/5.md",
    chapters: GOLD_SLOW_SELLOFF_CHAPTERS,
    timeline: goldSlowSelloffTimeline as TimelineData,
    stage: {
      layoutProfile: "mobile_video",
      width: 1080,
      height: 1920,
      fit: "contain",
      captionReserve: 0,
      subtitleSafeBottom: 170,
      subtitleFontSize: 45,
      stagePadX: 60,
      stagePadY: 74,
      contentWindow: {
        x: 60,
        y: 272,
        width: 960,
        height: 1280,
        aspectRatio: "3:4",
      },
    },
  },
} satisfies Record<string, PresentationProject>;

export type ProjectId = keyof typeof PROJECTS;

export const DEFAULT_PROJECT_ID: ProjectId = "gold-slow-selloff";

function isProjectId(value: string | null): value is ProjectId {
  return Boolean(value && value in PROJECTS);
}

export function getProjectIdFromSearch(search: string): ProjectId {
  const params = new URLSearchParams(search);
  const requested =
    params.get("article") ?? params.get("project") ?? params.get("animation");
  return isProjectId(requested) ? requested : DEFAULT_PROJECT_ID;
}

export function getProjectById(projectId: ProjectId): PresentationProject {
  return PROJECTS[projectId];
}
