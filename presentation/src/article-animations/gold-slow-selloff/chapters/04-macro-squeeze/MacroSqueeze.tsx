import type { ChapterStepProps } from "../../../../registry/types";
import "./MacroSqueeze.css";

const supportForces = [
  "慢增长",
  "降息预期",
  "实际利率回落",
  "避险与央行买盘",
];

const pressureForces = [
  "强增长",
  "强美元",
  "更高利率",
  "资金回流美元资产",
];

export default function MacroSqueeze({ step }: ChapterStepProps) {
  const safeStep = Math.min(Math.max(step, 0), 3);

  return (
    <section
      className={`gss-msq-scene scene gss-msq-step-${safeStep}`}
      data-chapter-id="macro-squeeze"
    >
      <div className="gss-msq-outer gss-msq-outer-left" aria-hidden="true" />
      <div className="gss-msq-outer gss-msq-outer-right" aria-hidden="true" />

      <div className="gss-msq-core">
        <header className="gss-msq-masthead">
          <span className="gss-msq-brand">Gold Macro Brief</span>
          <span className="gss-msq-issue">Chapter 04 / WGC 2026</span>
        </header>
        <hr className="rule gss-msq-rule" />

        <main className="gss-msq-board" aria-label="WGC 2026 黄金宏观情景图">
          <section className="gss-msq-hero">
            <span className="kicker">MACRO SQUEEZE</span>
            <h1>
              黄金不是单线预测，
              <span>而是被两种宏观剧本挤压。</span>
            </h1>
          </section>

          <section className="gss-msq-scenarios" aria-label="黄金的双向宏观压力">
            <article
              className={[
                "gss-msq-scenario",
                "gss-msq-support",
                safeStep >= 1 ? "is-active" : "",
              ].join(" ")}
            >
              <div className="gss-msq-scenario-head">
                <span className="label-mono">SUPPORT PATH</span>
                <strong>慢增长 / 降息</strong>
              </div>
              <div className="gss-msq-force-list">
                {supportForces.map((item, index) => (
                  <span
                    className={safeStep >= 1 && index <= safeStep + 1 ? "is-lit" : ""}
                    key={item}
                  >
                    {item}
                  </span>
                ))}
              </div>
              <p>经济放慢时，降息预期会减轻持有黄金的机会成本。</p>
            </article>

            <div className="gss-msq-price-engine" aria-label="黄金价格受力示意">
              <svg className="gss-msq-engine-svg" viewBox="0 0 420 420" role="img">
                <path className="gss-msq-grid-ring" d="M210 36A174 174 0 1 1 209.8 36" />
                <path className="gss-msq-grid-ring gss-msq-grid-ring-small" d="M210 92A118 118 0 1 1 209.8 92" />
                <path className="gss-msq-axis" d="M210 34V386" />
                <path className="gss-msq-axis" d="M34 210H386" />
                <path
                  className={[
                    "gss-msq-vector",
                    "gss-msq-vector-up",
                    safeStep >= 1 ? "is-on" : "",
                  ].join(" ")}
                  d="M210 210C164 164 152 122 150 72"
                />
                <path
                  className={[
                    "gss-msq-vector",
                    "gss-msq-vector-down",
                    safeStep >= 2 ? "is-on" : "",
                  ].join(" ")}
                  d="M210 210C260 166 280 124 288 72"
                />
                <path
                  className={[
                    "gss-msq-squeeze-bar",
                    safeStep >= 3 ? "is-on" : "",
                  ].join(" ")}
                  d="M126 300H294"
                />
                <circle className="gss-msq-gold-core" cx="210" cy="210" r="58" />
                <text className="gss-msq-gold-label" x="210" y="205" textAnchor="middle">
                  GOLD
                </text>
                <text className="gss-msq-gold-sub" x="210" y="238" textAnchor="middle">
                  2026 情景
                </text>
              </svg>
              <div className="gss-msq-dial-caption">
                <span>托底</span>
                <b>宏观挤压</b>
                <span>压顶</span>
              </div>
            </div>

            <article
              className={[
                "gss-msq-scenario",
                "gss-msq-pressure",
                safeStep >= 2 ? "is-active" : "",
              ].join(" ")}
            >
              <div className="gss-msq-scenario-head">
                <span className="label-mono">PRESSURE PATH</span>
                <strong>强增长 / 强美元</strong>
              </div>
              <div className="gss-msq-force-list">
                {pressureForces.map((item, index) => (
                  <span
                    className={safeStep >= 2 && index <= safeStep ? "is-lit" : ""}
                    key={item}
                  >
                    {item}
                  </span>
                ))}
              </div>
              <p>增长和利率都偏强时，美元资产的吸引力会压低黄金估值。</p>
            </article>
          </section>

          <section className="gss-msq-tape" aria-label="情景方向进度">
            <span className={safeStep >= 0 ? "is-current" : ""}>WGC 2026</span>
            <span className={safeStep >= 1 ? "is-current" : ""}>托底变量</span>
            <span className={safeStep >= 2 ? "is-current" : ""}>压顶变量</span>
            <span className={safeStep >= 3 ? "is-current" : ""}>哪边占上风</span>
          </section>
        </main>

        <aside
          className={["gss-msq-verdict", safeStep >= 3 ? "is-visible" : ""].join(" ")}
          data-collision-item="true"
          data-collision-id="gss-msq-verdict"
          data-collision-priority="high"
          data-collision-mode="shift scale"
          data-collision-anchor="bottom"
          data-collision-directions="up left right"
          data-collision-max-shift="180"
          data-collision-min-scale="0.92"
        >
          <span className="label-mono">READING THE SETUP</span>
          <strong>慢增长和降息托底；强增长、强美元和高利率压顶。</strong>
        </aside>
      </div>
    </section>
  );
}
