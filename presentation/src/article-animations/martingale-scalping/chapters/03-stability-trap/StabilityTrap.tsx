import type { ChapterStepProps } from "../../../../registry/types";
import "./StabilityTrap.css";

const metrics = [
  { label: "第 8 单", value: "2.55", sub: "累计手数", visibleAt: 1 },
  { label: "单边反向", value: "70", sub: "点", visibleAt: 1 },
  { label: "浮亏约", value: "247", sub: "美元", visibleAt: 1 },
  { label: "保证金约", value: "2805", sub: "美元", visibleAt: 1 },
];

const frictions = ["点差", "滑点", "隔夜费", "保证金"];

export default function StabilityTrap({ step }: ChapterStepProps) {
  return (
    <section className="st-scene scene-pad">
      <div className="st-head">
        <div className="kicker">为什么看起来稳</div>
        <h2 className="st-title serif-cn">只要一点点反弹？</h2>
      </div>

      <div className="st-main">
        <div className="st-chart card" aria-label="price path">
          <div className="st-chart-top">
            <span className="label-mono">PRICE PATH</span>
            <strong>不到 10 点</strong>
          </div>
          <div className="st-path">
            <div className="st-drop" />
            <div className={["st-rebound", step >= 2 ? "is-visible" : ""].join(" ")}>
              <span>小幅反弹</span>
            </div>
            <div className={["st-extra-drop", step >= 3 ? "is-visible" : ""].join(" ")}>
              <span>再反向 10 点</span>
            </div>
          </div>
          <p className="st-chart-note">
            {step < 3
              ? "表面上，它把大方向判断变成了小幅回撤等待。"
              : "同样的 10 点，在重仓以后完全不是同一种压力。"}
          </p>
        </div>

        <aside className="st-metrics">
          {metrics.map((metric) => (
            <div
              className={[
                "st-metric card",
                step >= metric.visibleAt ? "is-visible" : "",
              ].join(" ")}
              key={metric.label}
            >
              <span className="label-mono">{metric.label}</span>
              <strong className="hero-num">{metric.value}</strong>
              <span>{metric.sub}</span>
            </div>
          ))}
        </aside>
      </div>

      <div className={["st-risk card", step >= 3 ? "is-visible" : ""].join(" ")}>
        <span className="label-mono">NEXT 10 PIPS</span>
        <strong>约 25.5 美元波动</strong>
      </div>

      <div className={["st-frictions", step >= 4 ? "is-visible" : ""].join(" ")}>
        {frictions.map((item) => (
          <span key={item}>{item}</span>
        ))}
      </div>

      <div
        className={["st-close", step >= 5 ? "is-visible" : ""].join(" ")}
        data-collision-item="true"
        data-collision-id="st-close"
        data-collision-priority="high"
        data-collision-mode="shift scale"
        data-collision-anchor="bottom"
        data-collision-directions="up left right"
        data-collision-max-shift="230"
        data-collision-min-scale="0.92"
      >
        风险不是慢慢变大，是突然跳出来。
      </div>
    </section>
  );
}
