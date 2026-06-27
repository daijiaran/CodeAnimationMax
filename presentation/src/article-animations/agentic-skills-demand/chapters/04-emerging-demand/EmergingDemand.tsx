import type { CSSProperties } from "react";
import type { ChapterStepProps } from "../../../../registry/types";
import "./EmergingDemand.css";

const industries = [
  "AI 原生应用",
  "金融科技",
  "SaaS",
  "跨境电商",
  "数字内容",
  "生物科技",
  "新能源",
  "智能硬件",
];

const klarnaScale = [
  { value: "230 万", label: "首月对话", sub: "AI assistant handled chats" },
  { value: "2/3", label: "客服聊天量", sub: "covered by the assistant" },
  { value: "700 名", label: "全职客服工作量", sub: "equivalent capacity" },
];

const klarnaOutcomes = [
  { value: "25%", label: "重复咨询下降", width: 25 },
  { value: "11→2", label: "解决时间分钟级压缩", width: 82 },
  { value: "4000 万美元", label: "2024 年利润改善预期", width: 72 },
];

const rdSkills = [
  "需求拆解",
  "代码审查",
  "测试生成",
  "文档同步",
  "发布检查",
  "安全扫描",
];

const pwcBars = [
  { value: 66, label: "生产力提升" },
  { value: 57, label: "成本节省" },
  { value: 55, label: "决策加快" },
  { value: 54, label: "客户体验改善" },
];

export default function EmergingDemand({ step }: ChapterStepProps) {
  const curveStep = Math.min(step, 5);

  return (
    <section className="asd-ed-scene scene-pad" data-chapter-id="emerging-demand">
      <header className="masthead">
        <span className="brand">Agentic Workflow Review</span>
        <span className="issue">Chapter 04 · Emerging Demand</span>
      </header>
      <hr className="rule asd-ed-rule" />

      <div className="asd-ed-layout">
        <section className="asd-ed-hero">
          <div className="kicker">新兴产业的核心需求</div>
          <h1 className="asd-ed-title">
            Skill 不只提效，
            <span>还能产品化。</span>
          </h1>
          <p className="asd-ed-lede">
            AI 原生、金融科技、SaaS 和跨境电商关注的是迭代速度、客户规模和产品差异化。
          </p>

          <div className="asd-ed-industries" aria-label="新兴产业范围">
            {industries.map((industry, index) => (
              <span
                className={step >= 0 && index <= Math.min(industries.length - 1, step + 2) ? "is-lit" : ""}
                key={industry}
              >
                {industry}
              </span>
            ))}
          </div>
        </section>

        <section className="asd-ed-dashboard" aria-label="产品化增长仪表盘">
          <div className="asd-ed-dashboard-head">
            <span className="label-mono">PRODUCTIZED GROWTH DASHBOARD</span>
            <strong>从后台工具，到用户买单的能力</strong>
          </div>

          <div className="asd-ed-curve-wrap">
            <svg
              className={`asd-ed-curve is-step-${curveStep}`}
              viewBox="0 0 760 330"
              role="img"
              aria-label="智能体工作流产品化速度曲线"
            >
              <path className="asd-ed-grid-line" d="M72 276H704" />
              <path className="asd-ed-grid-line" d="M72 214H704" />
              <path className="asd-ed-grid-line" d="M72 152H704" />
              <path className="asd-ed-grid-line" d="M72 90H704" />
              <path className="asd-ed-axis" d="M72 40V276H714" />
              <path
                className="asd-ed-curve-base"
                d="M82 256C154 248 188 230 236 210C304 182 332 190 392 146C456 100 506 114 572 80C622 54 664 44 704 36"
              />
              <path
                className="asd-ed-curve-line"
                d="M82 256C154 248 188 230 236 210C304 182 332 190 392 146C456 100 506 114 572 80C622 54 664 44 704 36"
              />
              {[
                [82, 256, "产业入口"],
                [236, 210, "Klarna"],
                [392, 146, "效率"],
                [572, 80, "研发"],
                [704, 36, "预算"],
              ].map(([x, y, label], index) => (
                <g className={`asd-ed-curve-point is-point-${index}`} key={label}>
                  <circle cx={x} cy={y} r="10" />
                  <text x={x} y={Number(y) - 22} textAnchor="middle">
                    {label}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        </section>
      </div>

      <section className="asd-ed-panels" aria-label="增长证据面板">
        <div className={["asd-ed-klarna-scale", step >= 1 ? "is-visible" : ""].join(" ")}>
          <div className="asd-ed-panel-title">
            <span className="label-mono">KLARNA · MONTH ONE</span>
            <strong>客服智能体先证明规模</strong>
          </div>
          <div className="asd-ed-scale-cards">
            {klarnaScale.map((item) => (
              <article className="asd-ed-stat-card card" key={item.label}>
                <span>{item.sub}</span>
                <strong>{item.value}</strong>
                <b>{item.label}</b>
              </article>
            ))}
          </div>
        </div>

        <div className={["asd-ed-klarna-outcome", step >= 2 ? "is-visible" : ""].join(" ")}>
          <div className="asd-ed-panel-title">
            <span className="label-mono">KLARNA · OPERATING EFFECT</span>
            <strong>规模之后，看效率和利润</strong>
          </div>
          <div className="asd-ed-outcome-bars">
            {klarnaOutcomes.map((item) => (
              <article
                className="asd-ed-outcome-row"
                key={item.label}
                style={{ "--asd-ed-outcome": `${item.width}%` } as CSSProperties}
              >
                <strong>{item.value}</strong>
                <span>{item.label}</span>
                <i aria-hidden="true" />
              </article>
            ))}
          </div>
        </div>

        <div className={["asd-ed-copilot", step >= 3 ? "is-visible" : ""].join(" ")}>
          <span className="label-mono">GITHUB COPILOT STUDY</span>
          <strong>55.8%</strong>
          <p>开发任务完成速度提升，代码补全开始走向研发智能体。</p>
        </div>

        <div className={["asd-ed-rd-chain", step >= 4 ? "is-visible" : ""].join(" ")}>
          <div className="asd-ed-panel-title">
            <span className="label-mono">R&D SKILL CHAIN</span>
            <strong>从一次提示词，沉淀为研发流程能力</strong>
          </div>
          <div className="asd-ed-chain-track">
            {rdSkills.map((skill, index) => (
              <span
                className={step >= 4 && index <= Math.min(rdSkills.length - 1, step + 1) ? "is-lit" : ""}
                key={skill}
              >
                {skill}
              </span>
            ))}
          </div>
        </div>

        <div className={["asd-ed-pwc", step >= 5 ? "is-visible" : ""].join(" ")}>
          <div className="asd-ed-panel-title">
            <span className="label-mono">PWC · AI AGENT SURVEY 2025</span>
            <strong>钱会流向能证明价值的流程</strong>
          </div>
          <div className="asd-ed-pwc-grid">
            {pwcBars.map((item) => (
              <article
                className="asd-ed-pwc-bar"
                key={item.label}
                style={{ "--asd-ed-pwc": `${item.value}%` } as CSSProperties}
              >
                <strong>{item.value}%</strong>
                <span>{item.label}</span>
                <i aria-hidden="true" />
              </article>
            ))}
            <article className="asd-ed-budget-card">
              <span className="label-mono">BUDGET SIGNAL</span>
              <strong>88%</strong>
              <b>高管计划增加 AI 相关预算</b>
            </article>
          </div>
        </div>
      </section>
    </section>
  );
}
