import type { CSSProperties } from "react";
import type { ChapterStepProps } from "../../../../registry/types";
import "./MarketShift.css";

const funnelMetrics = [
  {
    value: "88%",
    label: "定期使用 AI",
    detail: "至少一个业务职能",
    source: "McKinsey 2025",
    ratio: 0.88,
  },
  {
    value: "62%",
    label: "实验 AI agents",
    detail: "至少开始试点",
    source: "McKinsey 2025",
    ratio: 0.62,
  },
  {
    value: "23%",
    label: "规模化部署",
    detail: "真正进入部署",
    source: "McKinsey 2025",
    ratio: 0.23,
  },
];

const forecastCards = [
  {
    value: "33%",
    label: "企业软件应用",
    detail: "将包含 agentic AI",
  },
  {
    value: "15%",
    label: "日常工作决策",
    detail: "由 agentic AI 自主完成",
  },
];

const riskReasons = ["成本上升", "价值不清", "风控不足"];
const workflowParts = ["流程定义", "权限边界", "审计记录", "结果指标"];

const chapterCopy = [
  {
    lead: "AI 已经普及，",
    accent: "规模化还很窄。",
    sub: "先把 88%、62%、23% 放在同一张报表里看：会用 AI 不难，嵌进流程才难。",
  },
  {
    lead: "漏斗收窄处，",
    accent: "才是需求。",
    sub: "采用率、试点率、规模化部署之间的断层，指向可编排、可审计、可复用的 Skill。",
  },
  {
    lead: "2028 年，",
    accent: "智能体进入软件。",
    sub: "Gartner 的预测不是“多装一个聊天框”，而是软件应用和日常决策开始被 agentic AI 改写。",
  },
  {
    lead: "2027 年底前，",
    accent: "风险会筛掉项目。",
    sub: "超过 40% 的智能体项目可能因成本、价值或风控问题取消，热度会被现实校准。",
  },
  {
    lead: "真正值钱的，",
    accent: "是工作流。",
    sub: "钱会继续进来，但会流向能证明价值、能被约束、能留下结果证据的流程。",
  },
];

export default function MarketShift({ step }: ChapterStepProps) {
  const currentStep = Math.min(Math.max(step, 0), 4);
  const copy = chapterCopy[currentStep];
  const showFunnel = currentStep >= 1;
  const showForecast = currentStep >= 2;
  const showRisk = currentStep >= 3;
  const showConclusion = currentStep >= 4;

  return (
    <section className="asd-ms-scene scene-pad">
      <header className="masthead">
        <span className="brand">Agentic Workflow Review</span>
        <span className="issue">Market Shift · Chapter 02</span>
      </header>
      <hr className="rule asd-ms-rule" />

      <div className="asd-ms-layout">
        <aside className="asd-ms-copy">
          <div className="kicker">从工具试用到流程重构</div>
          <h1 className="asd-ms-title serif-cn">
            {copy.lead}
            <span>{copy.accent}</span>
          </h1>
          <p className="asd-ms-sub">{copy.sub}</p>

          <div className={["asd-ms-gap", showFunnel ? "asd-ms-is-visible" : ""].join(" ")}>
            <span className="label-mono">adoption gap</span>
            <strong>88% 到 23%</strong>
            <p>从“定期使用”到“规模化部署”，中间差的是流程、权限、校验和交接。</p>
          </div>
        </aside>

        <main className="asd-ms-evidence">
          <section className="asd-ms-adoption card">
            <div className="asd-ms-panel-head">
              <span className="label-mono">McKinsey 2025</span>
              <strong>AI 采用漏斗</strong>
            </div>

            <div
              className={[
                "asd-ms-snapshot",
                currentStep === 0 ? "asd-ms-is-primary" : "",
              ].join(" ")}
            >
              {funnelMetrics.map((metric) => (
                <article className="asd-ms-snapshot-card" key={metric.value}>
                  <strong className="hero-num">{metric.value}</strong>
                  <span>{metric.label}</span>
                  <em>{metric.detail}</em>
                </article>
              ))}
            </div>

            <div className={["asd-ms-funnel", showFunnel ? "asd-ms-is-visible" : ""].join(" ")}>
              {funnelMetrics.map((metric, index) => (
                <article
                  className={[
                    "asd-ms-funnel-row",
                    index === 2 && showFunnel ? "asd-ms-is-narrow" : "",
                  ].join(" ")}
                  key={metric.value}
                  style={
                    {
                      "--asd-ms-scale": showFunnel ? metric.ratio : 1,
                      "--asd-ms-row": index,
                    } as CSSProperties
                  }
                >
                  <strong className="hero-num">{metric.value}</strong>
                  <div className="asd-ms-row-copy">
                    <span>{metric.label}</span>
                    <em>{metric.detail}</em>
                  </div>
                  <div className="asd-ms-meter" aria-hidden="true">
                    <i />
                  </div>
                  <small>{metric.source}</small>
                </article>
              ))}
            </div>
          </section>

          <section className="asd-ms-gartner">
            <div className={["asd-ms-forecast-deck", showForecast ? "asd-ms-is-visible" : ""].join(" ")}>
              <div className="asd-ms-deck-label">
                <span className="label-mono">Gartner forecast card</span>
                <strong>2028</strong>
              </div>
              {forecastCards.map((card) => (
                <article className="asd-ms-forecast-card card" key={card.value}>
                  <strong className="hero-num">{card.value}</strong>
                  <span>{card.label}</span>
                  <em>{card.detail}</em>
                </article>
              ))}
            </div>

            <article className={["asd-ms-risk-card card", showRisk ? "asd-ms-is-visible" : ""].join(" ")}>
              <span className="label-mono">Gartner risk card</span>
              <div className="asd-ms-risk-main">
                <strong className="hero-num">2027</strong>
                <div>
                  <b>&gt;40%</b>
                  <span>智能体项目可能取消</span>
                </div>
              </div>
              <div className="asd-ms-risk-reasons">
                {riskReasons.map((reason) => (
                  <span key={reason}>{reason}</span>
                ))}
              </div>
            </article>
          </section>
        </main>
      </div>

      <div
        className={["asd-ms-close", showConclusion ? "asd-ms-is-visible" : ""].join(" ")}
        data-collision-item="true"
        data-collision-id="asd-ms-close"
        data-collision-priority="high"
        data-collision-mode="shift scale"
        data-collision-anchor="bottom"
        data-collision-directions="up left right"
        data-collision-max-shift="220"
        data-collision-min-scale="0.9"
      >
        <div className="asd-ms-close-line">
          <span>不是更多智能体</span>
          <strong>是可证明价值的工作流</strong>
        </div>
        <div className="asd-ms-workflow">
          {workflowParts.map((part) => (
            <span key={part}>{part}</span>
          ))}
        </div>
      </div>
    </section>
  );
}
