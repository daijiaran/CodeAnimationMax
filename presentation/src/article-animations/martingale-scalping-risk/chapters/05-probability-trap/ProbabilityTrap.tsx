import type { ChapterStepProps } from "../../../../registry/types";
import "./ProbabilityTrap.css";

const profitRecords = Array.from({ length: 36 }, (_, index) => {
  const amount = 10 + ((index * 7) % 11);
  return {
    id: `round-${index + 1}`,
    round: index + 1,
    amount,
  };
});

const riskTriggers = [
  { label: "单边下跌", left: 12, top: 12, rotate: -5 },
  { label: "突发消息", left: 57, top: 10, rotate: 4 },
  { label: "流动性变差", left: 31, top: 33, rotate: 2 },
  { label: "点差扩大", left: 70, top: 40, rotate: -4 },
  { label: "杠杆过高", left: 9, top: 62, rotate: 3 },
  { label: "没有最大加仓层数", left: 43, top: 67, rotate: -2 },
];

const coinFlips = ["逆", "逆", "逆", "逆", "逆"];

const roundCells = Array.from({ length: 200 }, (_, index) => index);

export default function ProbabilityTrap({ step }: ChapterStepProps) {
  const showRisks = step >= 1;
  const showSingleOdds = step >= 2;
  const showFrequency = step >= 3;
  const showConclusion = step >= 4;

  return (
    <section className="msr-pt-scene scene-pad">
      <header className="masthead">
        <span className="brand">Risk Ledger</span>
        <span className="issue">Probability Trap · Chapter 05</span>
      </header>
      <hr className="rule msr-pt-rule" />

      <div className="msr-pt-grid">
        <div className="msr-pt-left">
          <span className="kicker">高频会放大尾部风险</span>
          <h2 className="msr-pt-title serif-cn">
            记录墙越漂亮，
            <span>越容易低估下一次。</span>
          </h2>

          <section className="msr-pt-wall card" aria-label="震荡小赚记录墙">
            <div className="msr-pt-wall-head">
              <span className="label-mono">RANGE LOG</span>
              <strong>震荡小赚记录墙</strong>
              <small>每轮 10 到 20 USDT</small>
            </div>

            <div className="msr-pt-records">
              {profitRecords.map((record) => (
                <span className="msr-pt-record" key={record.id}>
                  <b className="mono">{String(record.round).padStart(2, "0")}</b>
                  +{record.amount} USDT
                </span>
              ))}
            </div>

            <div className={["msr-pt-risk-layer", showRisks ? "is-visible" : ""].join(" ")}>
              {riskTriggers.map((trigger) => (
                <span
                  className="msr-pt-risk-tag"
                  key={trigger.label}
                  style={{
                    left: `${trigger.left}%`,
                    top: `${trigger.top}%`,
                    transform: `rotate(${trigger.rotate}deg)`,
                  }}
                >
                  {trigger.label}
                </span>
              ))}
            </div>
          </section>
        </div>

        <aside className="msr-pt-right">
          <section
            className={[
              "msr-pt-odds card",
              showSingleOdds ? "is-active" : "",
              showFrequency ? "is-compressed" : "",
            ].join(" ")}
          >
            <div className="msr-pt-odds-copy">
              <span className="label-mono">SINGLE RUN</span>
              <strong>连续 5 次不利波动</strong>
              <p>每次不利方向按 50% 简化估算。</p>
            </div>

            <div className="msr-pt-flips" aria-label="五次连续不利波动">
              {coinFlips.map((item, index) => (
                <span
                  className={["msr-pt-flip", showSingleOdds ? "is-lit" : ""].join(" ")}
                  key={`${item}-${index}`}
                >
                  {item}
                </span>
              ))}
            </div>

            <div className="msr-pt-dial" aria-label="3.125% probability dial">
              <svg viewBox="0 0 220 220" role="img">
                <circle className="msr-pt-dial-track" cx="110" cy="110" r="86" />
                <circle
                  className={[
                    "msr-pt-dial-fill",
                    showSingleOdds ? "is-filled" : "",
                  ].join(" ")}
                  cx="110"
                  cy="110"
                  r="86"
                />
              </svg>
              <div className="msr-pt-dial-number">
                <span className="hero-num">3.125%</span>
                <small>0.5<sup>5</sup></small>
              </div>
            </div>
          </section>

          <section className={["msr-pt-frequency card", showFrequency ? "is-active" : ""].join(" ")}>
            <div className="msr-pt-frequency-head">
              <span className="label-mono">200 ROUNDS</span>
              <strong>重复交易会重算风险</strong>
            </div>

            <div className="msr-pt-round-grid" aria-label="200 rounds probability grid">
              {roundCells.map((cell) => (
                <span
                  className={[
                    "msr-pt-round-cell",
                    cell < 40 ? "is-marked" : "",
                    cell === 187 ? "is-tail" : "",
                  ].join(" ")}
                  key={cell}
                />
              ))}
            </div>

            <div className="msr-pt-formula">
              <span>1 - (1 - 3.125%)<sup>200</sup></span>
              <b>≈ 99.8%</b>
            </div>
          </section>
        </aside>
      </div>

      <div
        className={["msr-pt-close", showConclusion ? "is-visible" : ""].join(" ")}
        data-collision-item="true"
        data-collision-id="msr-pt-close"
        data-collision-priority="high"
        data-collision-mode="shift scale"
        data-collision-anchor="bottom"
        data-collision-directions="up left right"
        data-collision-max-shift="200"
        data-collision-min-scale="0.92"
      >
        单看一次不高；做到 200 轮，高频会把尾部风险推到眼前。
      </div>
    </section>
  );
}
