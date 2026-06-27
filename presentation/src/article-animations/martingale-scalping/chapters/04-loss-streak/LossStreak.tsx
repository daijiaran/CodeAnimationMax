import type { CSSProperties } from "react";
import type { ChapterStepProps } from "../../../../registry/types";
import "./LossStreak.css";

const rows = [
  { label: "5 连亏", value: 95.9, visibleAt: 1 },
  { label: "6 连亏", value: 75.16, visibleAt: 1 },
  { label: "7 连亏", value: 45.95, visibleAt: 2 },
  { label: "8 连亏", value: 23.96, visibleAt: 3 },
  { label: "9 连亏", value: 11.52, visibleAt: 3 },
  { label: "10 连亏", value: 5.33, visibleAt: 3 },
];

export default function LossStreak({ step }: ChapterStepProps) {
  return (
    <section className="ls-scene scene-pad">
      <div className="ls-head">
        <div className="kicker">连续亏损概率</div>
        <h2 className="ls-title serif-cn">胜率 55%，仍然会遇到亏损串。</h2>
      </div>

      <div className="ls-layout">
        <aside className="ls-model card">
          <span className="label-mono">MODEL</span>
          <strong className="hero-num">300</strong>
          <p>一个月交易次数</p>
          <div className="ls-win">
            <span>单笔胜率</span>
            <b>55%</b>
          </div>
        </aside>

        <div className="ls-bars card">
          <div className="ls-bars-head">
            <span>连续亏损</span>
            <span>至少出现一次</span>
          </div>
          {rows.map((row) => (
            <div
              className={["ls-row", step >= row.visibleAt ? "is-visible" : ""].join(" ")}
              key={row.label}
            >
              <strong>{row.label}</strong>
              <div className="ls-track">
                <i
                  className="ls-fill"
                  style={{ "--bar-width": `${row.value}%` } as CSSProperties}
                />
              </div>
              <span>{row.value.toFixed(2)}%</span>
            </div>
          ))}
        </div>
      </div>

      <div className={["ls-trend", step >= 4 ? "is-visible" : ""].join(" ")}>
        <span>普通亏损</span>
        <i />
        <strong>连续单边行情</strong>
      </div>

      <div
        className={["ls-close", step >= 5 ? "is-visible" : ""].join(" ")}
        data-collision-item="true"
        data-collision-id="ls-close"
        data-collision-priority="high"
        data-collision-mode="shift scale"
        data-collision-anchor="bottom"
        data-collision-directions="up left right"
        data-collision-max-shift="240"
        data-collision-min-scale="0.92"
      >
        价格一直不回头，仓位就会一直变大。
      </div>
    </section>
  );
}
