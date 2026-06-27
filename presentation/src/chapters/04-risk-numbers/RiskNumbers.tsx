import type { CSSProperties } from "react";
import type { ChapterStepProps } from "../../registry/types";
import "./RiskNumbers.css";

const capitalRows = [
  { losses: "3 次", lost: 7, next: 8, total: 15, visibleAt: 1 },
  { losses: "5 次", lost: 31, next: 32, total: 63, visibleAt: 2 },
  { losses: "8 次", lost: 255, next: 256, total: 511, visibleAt: 3 },
  { losses: "10 次", lost: 1023, next: 1024, total: 2047, visibleAt: 3 },
];

const probRows = [
  { label: "5 连亏", value: 96.6 },
  { label: "6 连亏", value: 80.1 },
  { label: "8 连亏", value: 32.0 },
  { label: "10 连亏", value: 9.0 },
];

export default function RiskNumbers({ step }: ChapterStepProps) {
  return (
    <section className="rn-scene scene-pad">
      <div className="rn-head">
        <div className="kicker">Risk Math</div>
        <h2 className="rn-title serif-cn">前几层很轻，后面突然变重。</h2>
      </div>

      <div className="rn-layout">
        <div className="rn-table card">
          <div className="rn-table-row rn-table-head">
            <span>连续亏损</span>
            <span>已亏损仓位</span>
            <span>下一单仓位</span>
            <span>所需总资金</span>
          </div>
          {capitalRows.map((row) => (
            <div
              className={["rn-table-row", step >= row.visibleAt ? "is-visible" : ""].join(" ")}
              key={row.losses}
            >
              <strong>{row.losses}</strong>
              <span>{row.lost}</span>
              <span>{row.next}</span>
              <span className="rn-total">{row.total}</span>
            </div>
          ))}
        </div>

        <aside className={["rn-prob card", step >= 4 ? "is-visible" : ""].join(" ")}>
          <span className="label-mono">200 TRADES · AT LEAST ONCE</span>
          <h3>连亏并不遥远</h3>
          <div className="rn-bars">
            {probRows.map((row) => (
              <div className="rn-bar-row" key={row.label}>
                <span>{row.label}</span>
                <div className="rn-bar-track">
                  <div
                    className="rn-bar-fill"
                    style={{ "--bar-width": `${row.value}%` } as CSSProperties}
                  />
                </div>
                <strong>{row.value.toFixed(1)}%</strong>
              </div>
            ))}
          </div>
        </aside>
      </div>

      <div
        className={["rn-close", step >= 5 ? "is-visible" : ""].join(" ")}
        data-collision-item="true"
        data-collision-id="rn-close"
        data-collision-priority="high"
        data-collision-mode="shift scale"
        data-collision-anchor="bottom"
        data-collision-directions="up left right"
        data-collision-max-shift="260"
        data-collision-min-scale="0.92"
        data-avoid-caption="true"
        data-avoid-priority="high"
        data-avoid-mode="shift"
        data-avoid-max-shift="260"
      >
        <span className="label-mono">REAL TEST</span>
        <p>最坏情况来了以后，还能不能活着。</p>
      </div>
    </section>
  );
}
