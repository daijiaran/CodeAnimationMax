import type { CSSProperties } from "react";
import type { ChapterStepProps } from "../../../../registry/types";
import "./LossAsymmetry.css";

const profit = {
  value: "12.39 USDT",
  label: "上一章留下的净利",
};

const lossRows = [
  {
    id: "drop-02",
    drop: "再跌 0.2%",
    price: "59,402.40",
    loss: "-138.59",
    visibleAt: 1,
    ratio: 138.59 / 1004.79,
  },
  {
    id: "drop-1",
    drop: "再跌 1%",
    price: "58,926.22",
    loss: "-386.07",
    visibleAt: 2,
    ratio: 386.07 / 1004.79,
  },
  {
    id: "drop-2",
    drop: "再跌 2%",
    price: "58,331.01",
    loss: "-695.43",
    visibleAt: 3,
    ratio: 695.43 / 1004.79,
  },
  {
    id: "drop-3",
    drop: "再跌 3%",
    price: "57,735.79",
    loss: "-1,004.79",
    visibleAt: 3,
    ratio: 1,
  },
];

const ticketCount = 18;
const ticketOffsets = Array.from({ length: ticketCount }, (_, index) => ({
  id: `ticket-${index}`,
  x: 34 + (index % 6) * 62,
  y: 42 + Math.floor(index / 6) * 46,
}));

export default function LossAsymmetry({ step }: ChapterStepProps) {
  const visibleLosses = lossRows.filter((row) => step >= row.visibleAt);
  const activeLoss = visibleLosses[visibleLosses.length - 1] ?? null;
  const showSummary = step >= 5;
  const showTickets = step >= 4 && !showSummary;

  return (
    <section
      className={["msr-la-scene scene-pad", showSummary ? "is-summary" : ""].join(" ")}
      data-chapter-id="loss-asymmetry"
    >
      <header className="masthead">
        <span className="brand">Risk Ledger</span>
        <span className="issue">Loss Asymmetry · Chapter 04</span>
      </header>
      <hr className="rule msr-la-rule" />

      <div className="msr-la-layout">
        <section className="msr-la-left">
          <div className="kicker">小赢和大亏不是一个量级</div>
          <h1 className="msr-la-title">
            小赢
            <span>不是</span>
            大亏的对手
          </h1>

          <article className="msr-la-profit-slip card" aria-label={profit.label}>
            <span className="label-mono">NET PROFIT</span>
            <strong>{profit.value}</strong>
            <p>{profit.label}</p>
          </article>

          <div className={["msr-la-ratio-callout", activeLoss ? "is-visible" : ""].join(" ")}>
            <span className="label-mono">ACTIVE LOSS</span>
            <strong>{activeLoss?.loss ?? "0.00"}</strong>
            <p>{activeLoss ? `${activeLoss.drop} 后，亏损条开始拉开尺度。` : "等待下一步下跌。"}</p>
          </div>
        </section>

        <section className="msr-la-board card" aria-label="继续下跌亏损对比">
          <div className="msr-la-board-head">
            <div>
              <span className="label-mono">AFTER FIFTH ENTRY</span>
              <h2>价格不反弹，账本换一面</h2>
            </div>
            <div className="msr-la-profit-pin">
              <span>小赢基准</span>
              <strong>{profit.value}</strong>
            </div>
          </div>

          <div className="msr-la-zero-row">
            <span>继续下跌幅度</span>
            <span>价格</span>
            <span>平仓后约亏损</span>
          </div>

          <div className="msr-la-loss-list">
            {lossRows.map((row) => (
              <article
                className={[
                  "msr-la-loss-row",
                  step >= row.visibleAt ? "is-visible" : "",
                  activeLoss?.id === row.id ? "is-current" : "",
                ].join(" ")}
                key={row.id}
                style={{ "--msr-la-loss-ratio": row.ratio.toFixed(3) } as CSSProperties}
              >
                <div className="msr-la-loss-meta">
                  <strong>{row.drop}</strong>
                  <span>{row.price}</span>
                </div>
                <div className="msr-la-loss-meter" aria-hidden="true">
                  <span className="msr-la-loss-bar" />
                </div>
                <b className="msr-la-loss-value mono">{row.loss}</b>
              </article>
            ))}
          </div>

          <div className={["msr-la-ticket-eater", showTickets ? "is-visible" : ""].join(" ")}>
            <div className="msr-la-ticket-copy">
              <span className="label-mono">ONE BAD EXIT</span>
              <strong>-1,004.79</strong>
              <p>约等于 81 次 12.39 USDT 的小赢。</p>
            </div>
            <svg viewBox="0 0 760 240" role="img" aria-label="利润小票被亏损柱吞掉">
              <g className="msr-la-ticket-stream">
                {ticketOffsets.map((ticket, index) => (
                  <g
                    className="msr-la-mini-ticket"
                    key={ticket.id}
                    style={{ "--msr-la-ticket-index": String(index) } as CSSProperties}
                  >
                    <rect x={ticket.x} y={ticket.y} width="96" height="34" />
                    <line x1={ticket.x + 12} x2={ticket.x + 84} y1={ticket.y + 17} y2={ticket.y + 17} />
                  </g>
                ))}
              </g>
              <g className="msr-la-loss-column">
                <rect x="506" y="24" width="198" height="192" />
                <text x="605" y="116" textAnchor="middle">
                  -1,004.79
                </text>
                <text x="605" y="152" textAnchor="middle">
                  LOSS
                </text>
              </g>
              <path className="msr-la-swallow-line" d="M426 40 L504 120 L426 200" />
            </svg>
          </div>
        </section>
      </div>

      <div
        className={["msr-la-summary", showSummary ? "is-visible" : ""].join(" ")}
        data-collision-item="true"
        data-collision-id="msr-la-summary"
        data-collision-priority="high"
        data-collision-mode="shift scale"
        data-collision-anchor="bottom"
        data-collision-directions="up left right"
        data-collision-max-shift="220"
        data-collision-min-scale="0.9"
      >
        它不是没有亏损，而是把很多小亏损延后，最后集中成一次大亏损。
      </div>
    </section>
  );
}
