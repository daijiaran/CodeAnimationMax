import type { CSSProperties } from "react";
import type { ChapterStepProps } from "../../../../registry/types";
import "./Divergence.css";

const stableNeeds = ["接旧系统", "守 SOP", "减少事故", "复制老师傅经验"];
const growthNeeds = ["迭代速度", "客户规模", "研发效率", "产品差异化"];

const stableEntrances = ["售后", "维修", "质检", "采购", "客服", "财务审核"];
const growthEntrances = ["AI 客服", "AI 投研", "AI 编程", "AI 数据分析", "AI 运营", "AI 内容生成"];

const checklist = [
  "业务触发条件",
  "输入数据规范",
  "可调用工具",
  "权限边界",
  "结果校验方式",
  "人工介入节点",
];

function visibleClass(isVisible: boolean) {
  return isVisible ? "is-visible" : "";
}

export default function Divergence({ step }: ChapterStepProps) {
  const showStable = step >= 1;
  const showGrowth = step >= 2;
  const showEntrances = step >= 3;
  const showBaseline = step >= 4;
  const showChecklist = step >= 5;

  return (
    <section
      className={[
        "asd-dv-scene",
        "scene-pad",
        showChecklist ? "is-checklist" : "",
        showBaseline ? "has-baseline" : "",
      ].join(" ")}
      data-chapter-id="divergence"
    >
      <header className="masthead">
        <span className="brand">Agentic Workflow Review</span>
        <span className="issue">Chapter 05 · Divergence</span>
      </header>
      <hr className="rule asd-dv-rule" />

      <div className="asd-dv-stage">
        <section className="asd-dv-headline">
          <div className="kicker">需求差异</div>
          <h1 className="asd-dv-title">
            一边要稳，
            <span>一边要长。</span>
          </h1>
          <p className="asd-dv-lede">
            传统行业和新兴行业的入口不同，但最后都要回到可落地的 Skill 结构。
          </p>
        </section>

        <section className="asd-dv-comparison" aria-label="传统稳定型和新兴增长型 Skill 对照">
          <article className={["asd-dv-column", "asd-dv-stable", showStable ? "is-lit" : ""].join(" ")}>
            <div className="asd-dv-column-head">
              <span className="label-mono">TRADITIONAL</span>
              <strong>稳定型 Skill</strong>
            </div>
            <div className="asd-dv-big-word">稳</div>
            <div className="asd-dv-need-grid">
              {stableNeeds.map((item, index) => (
                <span
                  className={showStable && index <= Math.min(stableNeeds.length - 1, step) ? "is-lit" : ""}
                  key={item}
                >
                  {item}
                </span>
              ))}
            </div>
            <div className={["asd-dv-entrance-list", showEntrances ? "is-visible" : ""].join(" ")}>
              <span className="label-mono">START FROM BACK OFFICE</span>
              <div>
                {stableEntrances.map((item) => (
                  <b key={item}>{item}</b>
                ))}
              </div>
            </div>
          </article>

          <div className="asd-dv-divider" aria-hidden="true">
            <svg viewBox="0 0 180 620">
              <path className="asd-dv-split-line" d="M90 20V250" />
              <path className={["asd-dv-merge-line", showBaseline ? "is-visible" : ""].join(" ")} d="M90 250C90 338 36 386 36 476H144C144 386 90 338 90 250Z" />
              <circle className="asd-dv-joint" cx="90" cy="250" r="16" />
              <text x="90" y="572" textAnchor="middle">
                PROMPT IS NOT ENOUGH
              </text>
            </svg>
          </div>

          <article className={["asd-dv-column", "asd-dv-growth", showGrowth ? "is-lit" : ""].join(" ")}>
            <div className="asd-dv-column-head">
              <span className="label-mono">EMERGING</span>
              <strong>增长型 Skill</strong>
            </div>
            <div className="asd-dv-big-word">长</div>
            <div className="asd-dv-need-grid">
              {growthNeeds.map((item, index) => (
                <span
                  className={showGrowth && index <= Math.min(growthNeeds.length - 1, step - 1) ? "is-lit" : ""}
                  key={item}
                >
                  {item}
                </span>
              ))}
            </div>
            <div className={["asd-dv-entrance-list", showEntrances ? "is-visible" : ""].join(" ")}>
              <span className="label-mono">ENTER CORE PRODUCT</span>
              <div>
                {growthEntrances.map((item) => (
                  <b key={item}>{item}</b>
                ))}
              </div>
            </div>
          </article>
        </section>
      </div>

      <section className={["asd-dv-baseline", visibleClass(showBaseline)].join(" ")}>
        <span>共同底线</span>
        <strong>不能只靠提示词</strong>
        <p>模型越聪明，流程边界越要清楚。</p>
      </section>

      <section
        className={["asd-dv-checklist", visibleClass(showChecklist)].join(" ")}
        data-collision-item="true"
        data-collision-id="asd-dv-checklist"
        data-collision-priority="high"
        data-collision-mode="shift scale"
        data-collision-anchor="bottom"
        data-collision-directions="up left right"
        data-collision-max-shift="180"
        data-collision-min-scale="0.9"
        aria-label="Skill 六要素检查表"
      >
        <div className="asd-dv-check-title">
          <span className="label-mono">LANDING CHECKLIST</span>
          <strong>可落地 Skill 的六个要素</strong>
        </div>
        <div className="asd-dv-check-grid">
          {checklist.map((item, index) => (
            <article
              className="asd-dv-check-item"
              key={item}
              style={{ "--asd-dv-index": index } as CSSProperties}
            >
              <span>{String(index + 1).padStart(2, "0")}</span>
              <b>{item}</b>
            </article>
          ))}
        </div>
      </section>
    </section>
  );
}
