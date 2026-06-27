import type { CSSProperties } from "react";
import type { ChapterStepProps } from "../../../../registry/types";
import "./TraditionalDemand.css";

const traits = [
  { label: "长流程", detail: "跨岗位、跨系统流转" },
  { label: "旧系统", detail: "接口散、数据分层" },
  { label: "高合规", detail: "结果要留痕可审" },
  { label: "线下多", detail: "设备、门店、现场交织" },
];

const industries = [
  { id: "manufacturing", label: "制造", x: 112, y: 132 },
  { id: "hotel", label: "酒店", x: 452, y: 104 },
  { id: "finance", label: "金融", x: 572, y: 260 },
  { id: "retail", label: "零售", x: 238, y: 312 },
  { id: "logistics", label: "物流", x: 368, y: 394 },
  { id: "energy", label: "能源", x: 92, y: 396 },
];

const needs = ["降本", "补人", "稳流程"];

const manufacturingStats = [
  { value: "380万", label: "2024-2033 新增员工需求" },
  { value: "190万", label: "可能填不上的岗位" },
  { value: "65%", label: "首要挑战：吸引和留住人才" },
];

const manufacturingSkills = ["故障诊断", "PLC 代码", "维修工单", "质检异常", "供应链预警"];

const hotelStats = [
  { value: "94%", label: "品牌标准变更审核时间减少" },
  { value: "30%-50%", label: "平均通话处理时间下降" },
  { value: "28%", label: "来电由 AI agents 处理" },
];

const hotelFlow = ["知识库检索", "任务执行", "审批流", "客服系统", "人工兜底"];
const financeFlow = ["附来源", "分事实与建议", "进 CRM/会议", "留审计记录"];

const chapterCopy = [
  {
    lead: "传统产业先是一张",
    accent: "复杂地图。",
    sub: "制造、金融、酒店、零售、物流、能源的共同点，不是缺一个聊天框，而是流程长、系统旧、合规高、线下场景多。",
  },
  {
    lead: "最急的需求，",
    accent: "很朴素。",
    sub: "降本、补人、稳流程。智能体工作流要先把稳定执行这件事做扎实。",
  },
  {
    lead: "制造业缺人，",
    accent: "也缺可复制经验。",
    sub: "380 万新增员工需求、190 万岗位缺口和 65% 人才挑战，把 Skill 从锦上添花推成刚需。",
  },
  {
    lead: "制造 Skill，",
    accent: "必须落到工序。",
    sub: "设备诊断、PLC 代码、维修工单、质检异常和供应链预警，都是专家能力被封装的入口。",
  },
  {
    lead: "案例开始证明，",
    accent: "时间尺度能被压短。",
    sub: "Industrial Copilot 把过去数周的仿真任务压到数分钟，维护试点还节省 25% 反应式维护时间。",
  },
  {
    lead: "酒店服务，",
    accent: "不是单点问答。",
    sub: "Wyndham 的变化来自知识库、任务执行、审批流、客服系统和人工兜底之间的连续编排。",
  },
  {
    lead: "金融行业，",
    accent: "要可审计的知识流。",
    sub: "Morgan Stanley 的 AI Assistant 被 98% 财富管理顾问团队采用，关键是来源、事实边界、流程接入和审计记录。",
  },
  {
    lead: "传统产业要把经验",
    accent: "沉淀成 SOP。",
    sub: "真正的 Skill 不是替代老师傅，而是把老师傅的判断、步骤和交接边界变成组织能力。",
  },
];

function activeIndustry(step: number) {
  if (step >= 6) return "finance";
  if (step >= 5) return "hotel";
  if (step >= 2) return "manufacturing";
  return "";
}

export default function TraditionalDemand({ step }: ChapterStepProps) {
  const currentStep = Math.min(Math.max(step, 0), 7);
  const copy = chapterCopy[currentStep];
  const active = activeIndustry(currentStep);
  const showNeeds = currentStep >= 1;
  const showManufacturing = currentStep >= 2;
  const showManufacturingSkills = currentStep >= 3;
  const showCopilot = currentStep >= 4;
  const showHotel = currentStep >= 5;
  const showFinance = currentStep >= 6;
  const showConclusion = currentStep >= 7;

  return (
    <section className="asd-td-scene scene-pad">
      <header className="masthead">
        <span className="brand">Agentic Workflow Review</span>
        <span className="issue">Traditional Demand · Chapter 03</span>
      </header>
      <hr className="rule asd-td-rule" />

      <div className="asd-td-headline">
        <div>
          <div className="kicker">传统产业需求地图</div>
          <h1 className="asd-td-title serif-cn">
            {copy.lead}
            <span>{copy.accent}</span>
          </h1>
          <p className="asd-td-sub">{copy.sub}</p>
        </div>

        <div className={["asd-td-needs", showNeeds ? "asd-td-is-visible" : ""].join(" ")}>
          {needs.map((need) => (
            <span key={need}>{need}</span>
          ))}
        </div>
      </div>

      <div className="asd-td-main">
        <section className="asd-td-map card">
          <div className="asd-td-map-head">
            <span className="label-mono">industry operating map</span>
            <strong>流程不是一条线，是一张网</strong>
          </div>

          <svg
            className={[
              "asd-td-map-svg",
              showNeeds ? "asd-td-is-networked" : "",
            ].join(" ")}
            viewBox="0 0 690 450"
            role="img"
            aria-label="传统产业地图，展示制造、酒店、金融、零售、物流、能源等场景连接在长流程中"
          >
            <path
              className="asd-td-map-route"
              d="M 82 132 C 168 72 296 94 360 146 C 452 220 556 176 604 258 C 640 320 536 396 378 396 C 248 396 178 344 238 312"
            />
            <path
              className="asd-td-map-secondary"
              d="M 92 396 C 148 306 208 226 112 132 M 452 104 C 430 176 460 236 572 260"
            />
            {industries.map((industry) => (
              <g
                className={[
                  "asd-td-map-node",
                  active === industry.id ? "asd-td-is-active" : "",
                ].join(" ")}
                key={industry.id}
              >
                <circle cx={industry.x} cy={industry.y} r="18" />
                <text x={industry.x + 26} y={industry.y + 7}>
                  {industry.label}
                </text>
              </g>
            ))}
          </svg>

          <div className={["asd-td-traits", showNeeds ? "asd-td-is-context" : ""].join(" ")}>
            {traits.map((trait) => (
              <article className="asd-td-trait" key={trait.label}>
                <strong>{trait.label}</strong>
                <span>{trait.detail}</span>
              </article>
            ))}
          </div>
        </section>

        <section className="asd-td-cases">
          <article
            className={[
              "asd-td-case",
              "card",
              "asd-td-case-manufacturing",
              showManufacturing ? "asd-td-is-visible" : "",
              active === "manufacturing" ? "asd-td-is-current" : "",
            ].join(" ")}
          >
            <div className="asd-td-case-head">
              <span className="label-mono">manufacturing case</span>
              <strong>制造业：补专家缺口</strong>
            </div>

            <div className="asd-td-stat-grid">
              {manufacturingStats.map((stat) => (
                <div className="asd-td-stat" key={stat.value}>
                  <strong className="hero-num">{stat.value}</strong>
                  <span>{stat.label}</span>
                </div>
              ))}
            </div>

            <div
              className={[
                "asd-td-skill-rail",
                showManufacturingSkills ? "asd-td-is-visible" : "",
              ].join(" ")}
            >
              {manufacturingSkills.map((skill, index) => (
                <span
                  key={skill}
                  style={{ "--asd-td-index": index } as CSSProperties}
                >
                  {skill}
                </span>
              ))}
            </div>

            <div className={["asd-td-copilot", showCopilot ? "asd-td-is-visible" : ""].join(" ")}>
              <div>
                <span>仿真任务</span>
                <strong>数周到数分钟</strong>
              </div>
              <div>
                <span>维护试点</span>
                <strong className="hero-num">25%</strong>
              </div>
            </div>
          </article>

          <article
            className={[
              "asd-td-case",
              "card",
              "asd-td-case-hotel",
              showHotel ? "asd-td-is-visible" : "",
              active === "hotel" ? "asd-td-is-current" : "",
            ].join(" ")}
          >
            <div className="asd-td-case-head">
              <span className="label-mono">hotel case</span>
              <strong>Wyndham：加盟商支持流程</strong>
            </div>

            <div className="asd-td-stat-grid">
              {hotelStats.map((stat) => (
                <div className="asd-td-stat" key={stat.value}>
                  <strong className="hero-num">{stat.value}</strong>
                  <span>{stat.label}</span>
                </div>
              ))}
            </div>

            <div className="asd-td-flow">
              {hotelFlow.map((item) => (
                <span key={item}>{item}</span>
              ))}
            </div>
          </article>

          <article
            className={[
              "asd-td-case",
              "card",
              "asd-td-case-finance",
              showFinance ? "asd-td-is-visible" : "",
              active === "finance" ? "asd-td-is-current" : "",
            ].join(" ")}
          >
            <div className="asd-td-case-head">
              <span className="label-mono">finance case</span>
              <strong>Morgan Stanley：合规知识流</strong>
            </div>

            <div className="asd-td-finance-main">
              <strong className="hero-num">98%</strong>
              <span>财富管理顾问团队采用 AI Assistant</span>
            </div>

            <div className="asd-td-flow">
              {financeFlow.map((item) => (
                <span key={item}>{item}</span>
              ))}
            </div>
          </article>
        </section>
      </div>

      <div
        className={["asd-td-close", showConclusion ? "asd-td-is-visible" : ""].join(" ")}
        data-collision-item="true"
        data-collision-id="asd-td-close"
        data-collision-priority="high"
        data-collision-mode="shift scale"
        data-collision-anchor="bottom"
        data-collision-directions="up left right"
        data-collision-max-shift="220"
        data-collision-min-scale="0.9"
      >
        <span>老师傅经验</span>
        <i aria-hidden="true" />
        <strong>可复用 SOP Skill</strong>
        <p>把判断、步骤、权限和交接边界沉淀下来。</p>
      </div>
    </section>
  );
}
