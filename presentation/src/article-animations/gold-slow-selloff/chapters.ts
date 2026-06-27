import type { ChapterDef } from "../../registry/types";
import Coldopen from "./chapters/01-coldopen/Coldopen";
import { steps as coldopenSteps } from "./chapters/01-coldopen/steps";
import PriceBoard from "./chapters/02-price-board/PriceBoard";
import { steps as priceBoardSteps } from "./chapters/02-price-board/steps";
import ContractLeverage from "./chapters/03-contract-leverage/ContractLeverage";
import { steps as contractLeverageSteps } from "./chapters/03-contract-leverage/steps";
import MacroSqueeze from "./chapters/04-macro-squeeze/MacroSqueeze";
import { steps as macroSqueezeSteps } from "./chapters/04-macro-squeeze/steps";
import PositionWarning from "./chapters/05-position-warning/PositionWarning";
import { steps as positionWarningSteps } from "./chapters/05-position-warning/steps";
import Closing from "./chapters/06-closing/Closing";
import { steps as closingSteps } from "./chapters/06-closing/steps";

export const GOLD_SLOW_SELLOFF_CHAPTERS: ChapterDef[] = [
  {
    id: "coldopen",
    title: "阴跌比暴跌更磨人",
    steps: coldopenSteps,
    Component: Coldopen,
  },
  {
    id: "price-board",
    title: "盘面数据先摆出来",
    steps: priceBoardSteps,
    Component: PriceBoard,
  },
  {
    id: "contract-leverage",
    title: "一手100盎司的杠杆账",
    steps: contractLeverageSteps,
    Component: ContractLeverage,
  },
  {
    id: "macro-squeeze",
    title: "宏观背景在压估值",
    steps: macroSqueezeSteps,
    Component: MacroSqueeze,
  },
  {
    id: "position-warning",
    title: "别把仓位做成单边赌局",
    steps: positionWarningSteps,
    Component: PositionWarning,
  },
  {
    id: "closing",
    title: "收尾金句和风险提示",
    steps: closingSteps,
    Component: Closing,
  },
];
