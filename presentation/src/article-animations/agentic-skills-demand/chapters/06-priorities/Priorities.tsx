import type { CSSProperties } from "react";
import type { ChapterStepProps } from "../../../../registry/types";
import "./Priorities.css";

const criteria = [
  { label: "高频", x: 76, y: 72 },
  { label: "可量化", x: 132, y: 118 },
  { label: "低不可逆风险", x: 88, y: 184 },
  { label: "数据可得", x: 156, y: 238 },
];

const traditionalSkills = [
  { title: "设备维护", detail: "报警、手册、步骤、工单" },
  { title: "售后客服", detail: "问题类型、订单、保修、方案" },
  { title: "合规审查", detail: "合同、票据、报表风险点" },
  { title: "供应链预警", detail: "库存、交期、价格波动" },
  { title: "培训陪练", detail: "经验问答、模拟任务" },
];

const emergingSkills = [
  { title: "研发协作", detail: "需求、代码、测试、审查、文档" },
  { title: "客服增长", detail: "回复、退款退货、分层、复购" },
  { title: "市场运营", detail: "活动方案、A/B 测试、投放复盘" },
  { title: "数据分析", detail: "取数、洞察、触发动作" },
  { title: "合规安全", detail: "隐私、版权、金融或医疗合规" },
];

const gapItems = ["流程拆清楚", "Skill 做稳定", "人机边界明确"];

export default function Priorities({ step }: ChapterStepProps) {
  const showTraditional = step >= 1;
  const showEmerging = step >= 2;
  const showExpert = step >= 3;
  const showGap = step >= 4;
  const showFinal = step >= 5;

  return (
    <section
      className={[
        "asd-pr-scene",
        "scene-pad",
        showFinal ? "is-final" : "",
        showGap ? "has-gap" : "",
      ].join(" ")}
      data-chapter-id="priorities"
    >
      <header className="masthead">
        <span className="brand">Agentic Workflow Review</span>
        <span className="issue">Chapter 06 · Priorities</span>
      </header>
      <hr className="rule asd-pr-rule" />

      <div className="asd-pr-layout">
        <section className="asd-pr-left">
          <div className="kicker">先做哪些 Skill</div>
          <h1 className="asd-pr-title">
            先筛选，
            <span>再制作。</span>
          </h1>
          <p className="asd-pr-lede">
            优先级不是看哪个最热，而是看哪个流程更高频、更可量化、更低不可逆风险，并且数据拿得到。
          </p>

          <div className="asd-pr-matrix" aria-label="优先级筛选矩阵">
            <svg viewBox="0 0 420 330" role="img" aria-label="高频可量化低风险数据可得筛选矩阵">
              <path className="asd-pr-axis" d="M66 266H366M66 266V46" />
              <path className="asd-pr-grid-line" d="M66 156H366" />
              <path className="asd-pr-grid-line" d="M216 46V266" />
              <text className="asd-pr-axis-label" x="368" y="296" textAnchor="end">
                可量化
              </text>
              <text className="asd-pr-axis-label" x="34" y="54" textAnchor="start">
                高频
              </text>
              <rect className="asd-pr-priority-zone" x="216" y="46" width="150" height="110" />
              {criteria.map((item, index) => (
                <g
                  className="asd-pr-dot"
                  key={item.label}
                  style={{ "--asd-pr-index": index } as CSSProperties}
                >
                  <circle cx={item.x} cy={item.y} r="12" />
                  <text x={item.x + 18} y={item.y + 6}>
                    {item.label}
                  </text>
                </g>
              ))}
              <path className="asd-pr-score-line" d="M76 72L132 118L88 184L156 238L278 104" />
              <circle className="asd-pr-priority-dot" cx="278" cy="104" r="18" />
              <text className="asd-pr-priority-label" x="278" y="76" textAnchor="middle">
                优先做
              </text>
            </svg>
          </div>
        </section>

        <section className="asd-pr-right" aria-label="传统和新兴 Skill 清单">
          <div className={["asd-pr-skill-list", "asd-pr-traditional", showTraditional ? "is-visible" : ""].join(" ")}>
            <div className="asd-pr-list-head">
              <span className="label-mono">TRADITIONAL PRIORITIES</span>
              <strong>把不稳定的人类经验，变成组织能力</strong>
            </div>
            <div className="asd-pr-list-grid">
              {traditionalSkills.map((skill, index) => (
                <article
                  className="asd-pr-skill-item"
                  key={skill.title}
                  style={{ "--asd-pr-index": index } as CSSProperties}
                >
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  <strong>{skill.title}</strong>
                  <p>{skill.detail}</p>
                </article>
              ))}
            </div>
          </div>

          <div className={["asd-pr-skill-list", "asd-pr-emerging", showEmerging ? "is-visible" : ""].join(" ")}>
            <div className="asd-pr-list-head">
              <span className="label-mono">EMERGING PRIORITIES</span>
              <strong>让自动化直接影响增长速度</strong>
            </div>
            <div className="asd-pr-list-grid">
              {emergingSkills.map((skill, index) => (
                <article
                  className="asd-pr-skill-item"
                  key={skill.title}
                  style={{ "--asd-pr-index": index } as CSSProperties}
                >
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  <strong>{skill.title}</strong>
                  <p>{skill.detail}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      </div>

      <section className={["asd-pr-expert", showExpert ? "is-visible" : ""].join(" ")}>
        <span className="label-mono">COMMON DEMAND</span>
        <strong>企业真正想复制的，是专家能力。</strong>
        <p>传统行业补人、稳流程、接住经验断层；新兴行业提速、降边际成本、把 AI 能力产品化。</p>
      </section>

      <section className={["asd-pr-gap", showGap ? "is-visible" : ""].join(" ")}>
        <span className="label-mono">WHAT CREATES THE GAP</span>
        <div>
          {gapItems.map((item, index) => (
            <b key={item} style={{ "--asd-pr-index": index } as CSSProperties}>
              {item}
            </b>
          ))}
        </div>
      </section>

      <section
        className={["asd-pr-final", showFinal ? "is-visible" : ""].join(" ")}
      >
        <span>AI 的红利</span>
        <strong>不在提示框里，</strong>
        <b>在工作流里。</b>
      </section>
    </section>
  );
}
