import type { CSSProperties } from "react";
import type { ChapterStepProps } from "../../../../registry/types";
import "./Mechanism.css";

type FillStep = {
  id: string;
  label: string;
  price: string;
  amount: string;
  cumulative: string;
  point: { x: number; y: number };
  bar: number;
};

const fills: FillStep[] = [
  {
    id: "l1",
    label: "Layer 01",
    price: "60,000",
    amount: "1,000",
    cumulative: "1,000",
    point: { x: 96, y: 92 },
    bar: 82,
  },
  {
    id: "l2",
    label: "Layer 02",
    price: "59,880",
    amount: "2,000",
    cumulative: "3,000",
    point: { x: 236, y: 164 },
    bar: 142,
  },
  {
    id: "l3",
    label: "Layer 03",
    price: "59,760.24",
    amount: "4,000",
    cumulative: "7,000",
    point: { x: 376, y: 236 },
    bar: 244,
  },
];

const costPoints = {
  start: { x1: 86, y1: 92, x2: 416, y2: 92 },
  dragged: { x1: 86, y1: 158, x2: 416, y2: 158 },
};

export default function Mechanism({ step }: ChapterStepProps) {
  const activeLayers = step >= 2 ? 3 : step >= 1 ? 2 : 1;
  const costLine = step >= 3 ? costPoints.dragged : costPoints.start;
  const showBounce = step >= 4;

  return (
    <section className="msr-me-scene scene-pad">
      <header className="masthead">
        <span className="brand">Risk Ledger</span>
        <span className="issue">Mechanism · BTC/USDT</span>
      </header>
      <hr className="rule msr-me-rule" />

      <div className="msr-me-grid">
        <div className="msr-me-copy">
          <div className="kicker">它到底怎么运行</div>
          <h1 className="msr-me-title serif-cn">
            {step < 3 ? "跌了不认输，" : "均价被拖低，"}
            <span>{step < 3 ? "继续补仓。" : "等小回抽。"}</span>
          </h1>
          <p className="msr-me-sub">
            {step < 1
              ? "先设一个很朴素的场景：做多 BTC/USDT，账户 10,000 USDT，第一笔只放 1,000。"
              : step < 3
                ? "价格向下走，策略没有立刻止损，而是把下一笔买在更低的位置。"
                : step < 4
                  ? "仓位越补越重，加权平均成本线被新的低价成交往下拉。"
                  : "最后它不等价格回到起点，只等价格反弹到均价上方一点点。"}
          </p>

          <div className="msr-me-conditions">
            <span className="msr-me-condition">
              <b>ACCOUNT</b>
              10,000 USDT
            </span>
            <span className="msr-me-condition">
              <b>PAIR</b>
              BTC/USDT
            </span>
            <span className="msr-me-condition">
              <b>START</b>
              60,000
            </span>
            <span className="msr-me-condition">
              <b>FIRST</b>
              1,000
            </span>
          </div>
        </div>

        <div className="msr-me-board card">
          <div className="msr-me-board-head">
            <span>Price path</span>
            <strong>long BTC/USDT</strong>
          </div>

          <svg
            className={[
              "msr-me-chart",
              step >= 1 ? "msr-me-is-dropping" : "",
              step >= 3 ? "msr-me-is-cost-dragged" : "",
              showBounce ? "msr-me-is-bouncing" : "",
            ].join(" ")}
            viewBox="0 0 520 330"
            role="img"
            aria-label="BTC price drops, fills grow, weighted average cost moves lower, then price bounces above average cost."
          >
            <line className="msr-me-axis" x1="48" y1="282" x2="474" y2="282" />
            <line className="msr-me-axis" x1="48" y1="38" x2="48" y2="282" />
            <path
              className="msr-me-price-path"
              d="M 66 90 C 112 86 140 92 182 112 C 218 130 232 154 262 164 C 314 184 338 218 394 236"
            />
            {showBounce ? (
              <path
                className="msr-me-bounce-path"
                d="M 394 236 C 422 220 438 192 462 168 C 472 158 480 154 490 150"
              />
            ) : null}

            <line
              className="msr-me-cost-line"
              x1={costLine.x1}
              y1={costLine.y1}
              x2={costLine.x2}
              y2={costLine.y2}
            />
            <text className="msr-me-cost-label" x="278" y={costLine.y1 - 12}>
              avg cost
            </text>

            {fills.map((fill, index) => (
              <g
                className={[
                  "msr-me-fill",
                  index < activeLayers ? "msr-me-is-active" : "",
                ].join(" ")}
                key={fill.id}
              >
                <circle cx={fill.point.x} cy={fill.point.y} r="12" />
                <text x={fill.point.x + 16} y={fill.point.y + 5}>
                  {fill.amount}
                </text>
              </g>
            ))}

            {showBounce ? (
              <g className="msr-me-exit">
                <path d="M 462 168 L 488 150 L 474 181" />
                <text x="318" y="132">
                  exit above avg
                </text>
              </g>
            ) : null}
          </svg>

          <div className="msr-me-price-tags">
            <span>60,000</span>
            <span>59,880</span>
            <span>59,760.24</span>
            <span>small rebound</span>
          </div>
        </div>
      </div>

      <div className="msr-me-ledger">
        {fills.map((fill, index) => (
          <article
            className={[
              "msr-me-layer card",
              index < activeLayers ? "msr-me-is-active" : "",
            ].join(" ")}
            key={fill.id}
            style={{ "--msr-me-bar": `${fill.bar}px` } as CSSProperties}
          >
            <div>
              <span className="label-mono">{fill.label}</span>
              <strong>{fill.amount} USDT</strong>
            </div>
            <div className="msr-me-bar" aria-hidden="true" />
            <dl>
              <div>
                <dt>Buy</dt>
                <dd>{fill.price}</dd>
              </div>
              <div>
                <dt>Total</dt>
                <dd>{fill.cumulative}</dd>
              </div>
            </dl>
          </article>
        ))}
      </div>

      <div
        className={["msr-me-close", step >= 5 ? "msr-me-is-visible" : ""].join(" ")}
        data-collision-item="true"
        data-collision-id="msr-me-close"
        data-collision-priority="high"
        data-collision-mode="shift scale"
        data-collision-anchor="bottom"
        data-collision-directions="up left right"
        data-collision-max-shift="220"
        data-collision-min-scale="0.9"
      >
        看对方向，变成了等待一点点回抽；真正交换出去的是越来越重的仓位。
      </div>
    </section>
  );
}
