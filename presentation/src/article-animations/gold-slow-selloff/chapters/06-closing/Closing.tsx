import type { ChapterStepProps } from "../../../../registry/types";
import "./Closing.css";

const riskNotes = [
  "市场价格会波动",
  "宏观情景会切换",
  "仓位管理先于观点",
  "不构成投资建议",
];

export default function Closing({ step }: ChapterStepProps) {
  const safeStep = Math.min(Math.max(step, 0), 2);
  const showQuote = safeStep >= 1;
  const showRisk = safeStep >= 2;

  return (
    <section className={`gss-cl-scene scene gss-cl-step-${safeStep}`} data-chapter-id="closing">
      <div className="gss-cl-outer-copy" aria-hidden="true">
        <span>GOLD</span>
        <span>SLOW</span>
        <span>SELLOFF</span>
      </div>

      <div className="gss-cl-core">
        <header className="gss-cl-masthead">
          <span className="gss-cl-brand">Closing Bell</span>
          <span className="gss-cl-issue">Chapter 06 / Final Note</span>
        </header>
        <hr className="rule gss-cl-rule" />

        <main className="gss-cl-body">
          <section className="gss-cl-chart" aria-label="大阴线与整段阴跌对比">
            <div className="gss-cl-candle gss-cl-candle-crash" aria-label="一根大阴线">
              <span className="label-mono">ONE-DAY DROP</span>
              <i aria-hidden="true" />
              <strong>一根大阴线</strong>
            </div>
            <div className="gss-cl-candle gss-cl-candle-grind" aria-label="一整段阴跌">
              <span className="label-mono">SLOW SELLOFF</span>
              <svg viewBox="0 0 420 260" role="img">
                <path className="gss-cl-grid" d="M28 54H392M28 106H392M28 158H392M28 210H392" />
                <path
                  className="gss-cl-grind-line"
                  d="M34 48C74 58 84 78 116 82C154 88 160 112 196 116C232 120 242 146 274 150C320 158 336 188 386 210"
                />
                <path
                  className={["gss-cl-hope-line", showQuote ? "is-visible" : ""].join(" ")}
                  d="M40 76C92 54 138 48 190 70C250 94 294 76 382 42"
                />
              </svg>
              <strong>一整段阴跌</strong>
            </div>
          </section>

          <section className={["gss-cl-quote", showQuote ? "is-visible" : ""].join(" ")}>
            <span className="kicker">FINAL LINE</span>
            <h1>
              真正让人爆仓的，
              <span>不是一根大阴线。</span>
            </h1>
            <p>而是以为还会涨的一整段阴跌。</p>
          </section>

          <section className={["gss-cl-risk", showRisk ? "is-visible" : ""].join(" ")} aria-label="投资风险提示">
            <div className="gss-cl-risk-head">
              <span className="label-mono">RISK DISCLOSURE</span>
              <strong>投资风险提示</strong>
            </div>
            <div className="gss-cl-risk-grid">
              {riskNotes.map((note, index) => (
                <span className={showRisk && index <= 3 ? "is-lit" : ""} key={note}>
                  {note}
                </span>
              ))}
            </div>
          </section>
        </main>

        <aside
          className={["gss-cl-disclaimer", showRisk ? "is-visible" : ""].join(" ")}
          data-collision-item="true"
          data-collision-id="gss-cl-disclaimer"
          data-collision-priority="high"
          data-collision-mode="shift scale"
          data-collision-anchor="bottom"
          data-collision-directions="up left right"
          data-collision-max-shift="180"
          data-collision-min-scale="0.9"
        >
          <span className="label-mono">NOTICE</span>
          <strong>以上内容仅用于市场情景讨论，不构成任何投资建议。交易前请评估风险、仓位和止损能力。</strong>
        </aside>
      </div>
    </section>
  );
}
