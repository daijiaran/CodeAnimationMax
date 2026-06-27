import type { ChapterStepProps } from "../../../../registry/types";
import "./Coldopen.css";

const skillParts = [
  "业务规则",
  "提示词",
  "工具/API",
  "数据权限",
  "输出格式",
  "结果校验",
  "人工交接",
];

export default function Coldopen({ step }: ChapterStepProps) {
  return (
    <section className="asd-co-scene scene-pad">
      <header className="masthead">
        <span className="brand">Agentic Workflow Review</span>
        <span className="issue">Article 04 · Skill Demand</span>
      </header>
      <hr className="rule asd-co-rule" />

      <div className="asd-co-grid">
        <div className="asd-co-left">
          <div className="kicker">市场问题切换</div>
          <h1 className="asd-co-title serif-cn">
            企业用 AI 的问题，
            <span>已经换了。</span>
          </h1>
          <p className="asd-co-lede">
            从“要不要用大模型”，转向“哪些流程值得智能体化”。
          </p>
        </div>

        <div className="asd-co-right">
          <div className="asd-co-question-stack" aria-label="问题切换">
            <article className="asd-co-question card is-old">
              <span className="label-mono">2023-2024</span>
              <strong>要不要用大模型？</strong>
            </article>
            <article
              className={[
                "asd-co-question",
                "card",
                "is-new",
                step >= 1 ? "is-active" : "",
              ].join(" ")}
            >
              <span className="label-mono">2025+</span>
              <strong>哪些流程值得智能体化？</strong>
            </article>
          </div>
        </div>
      </div>

      <div
        className={["asd-co-skill", step >= 2 ? "is-visible" : ""].join(" ")}
      >
        <div className="asd-co-skill-head">
          <span className="label-mono">Skill is not a prompt</span>
          <strong>一个可调用的标准化能力包</strong>
        </div>
        <div className="asd-co-parts">
          {skillParts.map((part, index) => (
            <span
              className={step >= 2 && index <= Math.min(6, step + 1) ? "is-lit" : ""}
              key={part}
            >
              {part}
            </span>
          ))}
        </div>
      </div>

      <div className={["asd-co-close", step >= 3 ? "is-visible" : ""].join(" ")}>
        <span>聊天框只是入口。</span>
        <b>真正的红利在工作流里。</b>
      </div>
    </section>
  );
}
