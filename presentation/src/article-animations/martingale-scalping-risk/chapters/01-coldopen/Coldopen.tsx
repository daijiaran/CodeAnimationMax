import { MaskReveal } from "../../../../components/MaskReveal";
import type { ChapterStepProps } from "../../../../registry/types";
import "./Coldopen.css";

const concepts = [
  {
    id: "martingale",
    label: "MARTINGALE",
    title: "亏了不认输",
    detail: "方向错了，继续在更低位置加仓。",
    visibleAt: 1,
  },
  {
    id: "scalping",
    label: "SCALPING",
    title: "只吃小波动",
    detail: "目标是 0.1%、0.2% 的短线回抽。",
    visibleAt: 2,
  },
];

const formula = ["加仓摊低成本", "等待小反弹", "整体平仓"];

export default function Coldopen({ step }: ChapterStepProps) {
  return (
    <section className="msr-co-scene scene-pad">
      <header className="masthead">
        <span className="brand">Risk Ledger</span>
        <span className="issue">Martingale Scalping · Article 03</span>
      </header>
      <hr className="rule msr-co-rule" />

      <div className="msr-co-layout">
        <div className="msr-co-lead">
          <div className="kicker">收益错觉</div>
          <h1 className="msr-co-title serif-cn">
            <MaskReveal show duration={900}>
              <span>马丁剥头皮，</span>
            </MaskReveal>
            <MaskReveal show delay={220} duration={900}>
              <span className="msr-co-accent">亏得太晚。</span>
            </MaskReveal>
          </h1>
          <p className="msr-co-sub">
            {step < 3
              ? "它看起来像很稳的短线技巧，但风险被推迟到了仓位变重之后。"
              : "它把“及时认亏”，改造成“继续补仓，等一小段反弹”。"}
          </p>
        </div>

        <aside className="msr-co-cards">
          {concepts.map((concept) => (
            <article
              className={[
                "msr-co-card card",
                step >= concept.visibleAt ? "is-active" : "",
              ].join(" ")}
              key={concept.id}
            >
              <span className="label-mono">{concept.label}</span>
              <strong>{concept.title}</strong>
              <p>{concept.detail}</p>
            </article>
          ))}
        </aside>
      </div>

      <div className={["msr-co-formula", step >= 3 ? "is-visible" : ""].join(" ")}>
        {formula.map((item, index) => (
          <span className="msr-co-chip" key={item}>
            <b className="mono">{String(index + 1).padStart(2, "0")}</b>
            {item}
          </span>
        ))}
      </div>

      <div
        className={["msr-co-close", step >= 4 ? "is-visible" : ""].join(" ")}
        data-collision-item="true"
        data-collision-id="msr-co-close"
        data-collision-priority="high"
        data-collision-mode="shift scale"
        data-collision-anchor="bottom"
        data-collision-directions="up left right"
        data-collision-max-shift="200"
        data-collision-min-scale="0.92"
      >
        普通剥头皮是小止盈、小止损；马丁剥头皮更像是小止盈、大扛单。
      </div>
    </section>
  );
}
