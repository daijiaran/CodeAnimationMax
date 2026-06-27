import type { CSSProperties } from "react";
import type { ChapterStepProps } from "../../registry/types";
import "./Mechanism.css";

const ladder = [1, 2, 4, 8];

export default function Mechanism({ step }: ChapterStepProps) {
  const visibleCount = Math.min(4, Math.max(1, step + 1));
  const showTradeMap = step >= 4;

  return (
    <section className="me-scene scene-pad">
      <div className="me-topline">
        <div>
          <div className="kicker">Martingale</div>
          <h2 className="me-title serif-cn">亏了，就把下一次投入加大。</h2>
        </div>
        <div className="me-definition card">
          <span className="label-mono">CORE IDEA</span>
          <p>只要后面赢一次，就试图覆盖前面的亏损。</p>
        </div>
      </div>

      <div className="me-body">
        <div className="me-ladder" aria-label="stake ladder">
          {ladder.map((value, index) => {
            const visible = index < visibleCount;
            return (
              <div
                className={["me-step-card", visible ? "is-visible" : ""].join(" ")}
                key={value}
                style={{ "--stake-scale": String(value / 8) } as CSSProperties}
                data-collision-item="true"
                data-collision-id={`me-step-card-${index + 1}`}
                data-collision-priority={index >= 2 ? "medium" : "low"}
                data-collision-mode="shift scale"
                data-collision-anchor="bottom"
                data-collision-directions="up left right"
                data-collision-max-shift={index >= 2 ? "150" : "220"}
                data-collision-min-scale="0.88"
              >
                <span className="label-mono">BUY {index + 1}</span>
                <strong>{value}</strong>
                <small>份</small>
              </div>
            );
          })}
        </div>

        <div className={["me-trade-map", showTradeMap ? "is-visible" : ""].join(" ")}>
          <div className="me-chart">
            <svg viewBox="0 0 760 360" role="img" aria-label="falling then rebounding price path">
              <path className="me-grid-line" d="M40 74 H720" />
              <path className="me-grid-line" d="M40 170 H720" />
              <path className="me-grid-line" d="M40 266 H720" />
              <path className="me-price-line" d="M58 78 C182 120 196 186 298 218 C402 250 448 282 546 230 C622 190 660 134 712 98" />
              <path className="me-cost-line" d="M92 205 H678" />
              <circle className="me-buy-dot" cx="128" cy="118" r="10" />
              <circle className="me-buy-dot" cx="300" cy="218" r="14" />
              <circle className="me-buy-dot" cx="472" cy="264" r="20" />
              <circle className="me-exit-dot" cx="654" cy="136" r="16" />
            </svg>
            <div className="me-chart-label me-chart-label-a">越跌越买</div>
            <div className="me-chart-label me-chart-label-b">平均成本</div>
            <div className="me-chart-label me-chart-label-c">反弹止盈</div>
          </div>
          <div className="me-map-note">
            <span className="label-mono">COMMON FORM</span>
            <p>每跌一段，加一层仓；回到平均成本上方，再统一止盈。</p>
          </div>
        </div>
      </div>
    </section>
  );
}
