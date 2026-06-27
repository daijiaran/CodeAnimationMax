import type { CSSProperties } from "react";
import type { ChapterStepProps } from "../../../../registry/types";
import "./PositionStack.css";

const parameters = [
  { label: "账户资金", value: "10,000 USDT" },
  { label: "初始价格", value: "60,000" },
  { label: "加仓间隔", value: "0.2%" },
  { label: "加仓倍数", value: "2 倍" },
  { label: "最大层数", value: "5 层" },
];

const layers = [
  {
    level: 1,
    price: "60,000.00",
    amount: "1,000",
    cumulative: "1,000",
    numericPrice: 60000,
    numericAmount: 1000,
    visibleAt: 1,
  },
  {
    level: 2,
    price: "59,880.00",
    amount: "2,000",
    cumulative: "3,000",
    numericPrice: 59880,
    numericAmount: 2000,
    visibleAt: 1,
  },
  {
    level: 3,
    price: "59,760.24",
    amount: "4,000",
    cumulative: "7,000",
    numericPrice: 59760.24,
    numericAmount: 4000,
    visibleAt: 1,
  },
  {
    level: 4,
    price: "59,640.72",
    amount: "8,000",
    cumulative: "15,000",
    numericPrice: 59640.72,
    numericAmount: 8000,
    visibleAt: 2,
  },
  {
    level: 5,
    price: "59,521.44",
    amount: "16,000",
    cumulative: "31,000",
    numericPrice: 59521.44,
    numericAmount: 16000,
    visibleAt: 2,
  },
];

const ledger = [
  { label: "毛利润", value: "37.20", unit: "USDT", kind: "credit" },
  { label: "手续费", value: "24.81", unit: "USDT", kind: "debit" },
  { label: "净利润", value: "12.39", unit: "USDT", kind: "net" },
];

const priceMax = 60040;
const priceMin = 59480;
const chartTop = 66;
const chartHeight = 382;

function priceToY(price: number) {
  return chartTop + ((priceMax - price) / (priceMax - priceMin)) * chartHeight;
}

function layerStyle(amount: number) {
  return { "--msr-ps-bar": amount / 16000 } as CSSProperties;
}

function pathPoints(step: number) {
  const visibleLayers = layers.filter((layer) => step >= layer.visibleAt);
  if (visibleLayers.length === 0) return "";

  return visibleLayers
    .map((layer, index) => {
      const x = 86 + index * 154;
      return `${x},${priceToY(layer.numericPrice).toFixed(1)}`;
    })
    .join(" ");
}

export default function PositionStack({ step }: ChapterStepProps) {
  const heavyStep = step >= 2;
  const totalStep = step >= 3;
  const lineStep = step >= 4;
  const ledgerStep = step >= 5;
  const conclusionStep = step >= 6;

  return (
    <section className="msr-ps-scene scene-pad" data-chapter-id="position-stack">
      <header className="masthead">
        <span className="brand">Risk Ledger</span>
        <span className="issue">Position Stack · Chapter 03</span>
      </header>
      <hr className="rule msr-ps-rule" />

      <div className="msr-ps-topline">
        <div>
          <div className="kicker">POSITION STACK</div>
          <h2 className="msr-ps-title serif-cn">
            31,000 仓位，只为 12.39。
          </h2>
        </div>
        <aside className={["msr-ps-total", totalStep ? "is-visible" : ""].join(" ")}>
          <span className="label-mono">NOTIONAL AFTER LAYER 05</span>
          <strong className="hero-num">31,000</strong>
          <span>USDT · 本金 3.1 倍</span>
        </aside>
      </div>

      <div className="msr-ps-layout">
        <aside className="msr-ps-params card">
          <span className="label-mono">CASE SETUP</span>
          <div className="msr-ps-param-grid">
            {parameters.map((item) => (
              <div className="msr-ps-param" key={item.label}>
                <span>{item.label}</span>
                <strong>{item.value}</strong>
              </div>
            ))}
          </div>
          <p className="msr-ps-param-note">
            止盈在加权均价上方 0.12%，手续费按单边 0.04% 计。
          </p>
        </aside>

        <main className="msr-ps-board card">
          <div className="msr-ps-board-head">
            <span className="label-mono">BTC/USDT LADDER</span>
            <span className="msr-ps-board-caption">
              每跌 0.2% 加一层，仓位按 2 倍扩张
            </span>
          </div>

          <div className="msr-ps-chart">
            <svg
              className="msr-ps-svg"
              viewBox="0 0 820 520"
              role="img"
              aria-label="五层仓位价格路径与加权均价、止盈线"
            >
              <line className="msr-ps-svg-rule" x1="54" y1="66" x2="54" y2="448" />
              <line className="msr-ps-svg-rule" x1="54" y1="448" x2="746" y2="448" />
              {[60000, 59880, 59760.24, 59640.72, 59521.44].map((price) => (
                <line
                  className="msr-ps-svg-grid"
                  key={price}
                  x1="54"
                  y1={priceToY(price)}
                  x2="746"
                  y2={priceToY(price)}
                />
              ))}
              {pathPoints(step) && (
                <polyline className="msr-ps-price-path" points={pathPoints(step)} />
              )}
              {layers.map((layer, index) => (
                <g
                  className={[
                    "msr-ps-svg-node",
                    step >= layer.visibleAt ? "is-visible" : "",
                    heavyStep && layer.level >= 4 ? "is-heavy" : "",
                  ].join(" ")}
                  key={layer.level}
                >
                  <circle
                    cx={86 + index * 154}
                    cy={priceToY(layer.numericPrice)}
                    r={layer.level >= 4 ? 15 : 11}
                  />
                  <text x={86 + index * 154} y={priceToY(layer.numericPrice) - 28}>
                    L{layer.level}
                  </text>
                </g>
              ))}
              <g className={["msr-ps-line-group", lineStep ? "is-visible" : ""].join(" ")}>
                <line
                  className="msr-ps-avg-line"
                  x1="54"
                  y1={priceToY(59621.33)}
                  x2="746"
                  y2={priceToY(59621.33)}
                />
                <text className="msr-ps-line-text" x="574" y={priceToY(59621.33) - 12}>
                  加权均价 59,621.33
                </text>
                <line
                  className="msr-ps-tp-line"
                  x1="54"
                  y1={priceToY(59692.87)}
                  x2="746"
                  y2={priceToY(59692.87)}
                />
                <text className="msr-ps-line-text" x="574" y={priceToY(59692.87) - 12}>
                  止盈价 59,692.87
                </text>
              </g>
            </svg>
          </div>

          <div className="msr-ps-layers">
            {layers.map((layer) => (
              <article
                className={[
                  "msr-ps-layer",
                  step >= layer.visibleAt ? "is-visible" : "",
                  heavyStep && layer.level >= 4 ? "is-heavy" : "",
                ].join(" ")}
                key={layer.level}
                style={layerStyle(layer.numericAmount)}
              >
                <span className="msr-ps-layer-no mono">L{layer.level}</span>
                <strong>{layer.price}</strong>
                <span>{layer.amount} USDT</span>
                <em>累计 {layer.cumulative}</em>
                <i className="msr-ps-layer-bar" />
              </article>
            ))}
          </div>
        </main>

        <aside className={["msr-ps-ledger card", ledgerStep ? "is-visible" : ""].join(" ")}>
          <span className="label-mono">PROFIT LEDGER</span>
          {ledger.map((item, index) => (
            <div
              className={[
                "msr-ps-ledger-row",
                `is-${item.kind}`,
                ledgerStep ? "is-visible" : "",
              ].join(" ")}
              key={item.label}
              style={{ "--msr-ps-row-delay": index } as CSSProperties}
            >
              <span>{item.label}</span>
              <strong>{item.value}</strong>
              <em>{item.unit}</em>
            </div>
          ))}
          <div className="msr-ps-ledger-note">31,000 名义仓位的账，最后只留下 12.39。</div>
        </aside>
      </div>

      <div
        className={["msr-ps-close", conclusionStep ? "is-visible" : ""].join(" ")}
        data-collision-item="true"
        data-collision-id="msr-ps-close"
        data-collision-priority="high"
        data-collision-mode="shift scale"
        data-collision-anchor="bottom"
        data-collision-directions="up left right"
        data-collision-max-shift="220"
        data-collision-min-scale="0.92"
      >
        <span>31,000 USDT 仓位</span>
        <strong>只为赚 12.39 USDT</strong>
      </div>
    </section>
  );
}
