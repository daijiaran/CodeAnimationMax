import { MaskReveal } from "../../../../components/MaskReveal";
import type { ChapterStepProps } from "../../../../registry/types";
import "./ScalpingFrame.css";

const formula = ["短线频繁进出", "亏损后递增加仓", "等待小幅回撤"];

export default function ScalpingFrame({ step }: ChapterStepProps) {
  return (
    <section className="sf-scene scene-pad">
      <header className="masthead">
        <span className="brand">Risk Notes</span>
        <span className="issue">Martingale Scalping · Article 02</span>
      </header>
      <hr className="rule sf-rule" />

      <div className="sf-layout">
        <div className="sf-lead">
          <div className="kicker">交易黑话拆解</div>
          <h1 className="sf-title serif-cn">
            <MaskReveal show duration={900}>
              <span>马丁剥头皮，</span>
            </MaskReveal>
            <MaskReveal show delay={220} duration={900}>
              <span className="sf-accent">不是魔法。</span>
            </MaskReveal>
          </h1>
          <p className="sf-sub">
            {step < 4
              ? "它就是两个机制叠在一起：亏了加仓，再去等很小的价格回撤。"
              : "它把“看对大方向”，换成了“等一点点反弹”。"}
          </p>
        </div>

        <aside className="sf-terms">
          <div className={["sf-term card", step >= 1 ? "is-active" : ""].join(" ")}>
            <span className="label-mono">MARTINGALE</span>
            <strong>错了以后继续加仓</strong>
            <p>用 2 倍、1.5 倍等倍数，把平均成本拉近。</p>
          </div>
          <div className={["sf-term card", step >= 2 ? "is-active" : ""].join(" ")}>
            <span className="label-mono">SCALPING</span>
            <strong>只吃几个点的小波动</strong>
            <p>进出很快，目标不是一大段趋势。</p>
          </div>
        </aside>
      </div>

      <div
        className={["sf-formula", step >= 3 ? "is-visible" : ""].join(" ")}
        data-collision-item="true"
        data-collision-id="sf-formula"
        data-collision-priority="high"
        data-collision-mode="shift scale"
        data-collision-anchor="bottom"
        data-collision-directions="up left right"
        data-collision-max-shift="170"
        data-collision-min-scale="0.92"
      >
        {formula.map((item, index) => (
          <span className="sf-chip" key={item}>
            <span className="sf-chip-index mono">{String(index + 1).padStart(2, "0")}</span>
            {item}
          </span>
        ))}
      </div>
    </section>
  );
}
