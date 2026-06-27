import { MaskReveal } from "../../components/MaskReveal";
import type { ChapterStepProps } from "../../registry/types";
import "./Coldopen.css";

const tools = ["趋势", "网格", "均值回归", "马丁型"];

export default function Coldopen({ step }: ChapterStepProps) {
  return (
    <section className="co-scene scene-pad">
      <header className="masthead">
        <span className="brand">Quant Brief</span>
        <span className="issue">Martingale · Risk Notes</span>
      </header>
      <hr className="rule co-rule" />

      <div className="co-grid">
        <div className="co-lead">
          <div className="kicker">量化交易入门</div>
          <h1 className="co-title serif-cn">
            <MaskReveal show duration={900}>
              <span>短期赚钱，</span>
            </MaskReveal>
            <MaskReveal show={step >= 0} delay={240} duration={900}>
              <span className="co-accent">不等于</span>
            </MaskReveal>
            <MaskReveal show={step >= 0} delay={480} duration={900}>
              <span>全场通用。</span>
            </MaskReveal>
          </h1>
          <p className="co-sub">
            {step < 3
              ? "策略有自己的天气。看见收益曲线向上，不代表所有行情都能跑。"
              : "今天只问一件事：马丁型策略到底吃哪种行情，又怕哪种行情？"}
          </p>
        </div>

        <aside className="co-board card" aria-label="strategy toolbox">
          <div className="co-board-head">
            <span className="label-mono">TOOLBOX</span>
            <span className="co-board-mark">01</span>
          </div>
          <div className="co-tools">
            {tools.map((tool, index) => {
              const active = step >= 2 && tool === "马丁型";
              const visible = step >= 1 || index === 3;
              return (
                <div
                  className={[
                    "co-tool",
                    visible ? "is-visible" : "",
                    active ? "is-active" : "",
                  ].join(" ")}
                  key={tool}
                >
                  <span className="co-tool-index mono">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span>{tool}</span>
                </div>
              );
            })}
          </div>
        </aside>
      </div>

      <div
        className={["co-question", step >= 3 ? "is-visible" : ""].join(" ")}
        data-collision-item="true"
        data-collision-id="co-question"
        data-collision-priority="high"
        data-collision-mode="shift scale"
        data-collision-anchor="bottom"
        data-collision-directions="up left right"
        data-collision-max-shift="170"
        data-collision-min-scale="0.92"
      >
        <span>适合什么行情</span>
        <span className="co-question-dot" />
        <span>又怕什么行情</span>
      </div>
    </section>
  );
}
