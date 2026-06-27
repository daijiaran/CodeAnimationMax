import type { CSSProperties } from "react";
import type { ChapterStepProps } from "../../../../registry/types";
import "./PositionWarning.css";

const ledgerRows = [
  { day: "D1", price: "轻微反抽", damage: 18 },
  { day: "D2", price: "继续走弱", damage: 34 },
  { day: "D3", price: "横盘下压", damage: 51 },
  { day: "D4", price: "慢跌确认", damage: 70 },
  { day: "D5", price: "保证金吃紧", damage: 88 },
];

const stanceBlocks = ["方向判断", "入场节奏", "仓位上限", "止损纪律"];

export default function PositionWarning({ step }: ChapterStepProps) {
  const safeStep = Math.min(Math.max(step, 0), 4);
  const showSkew = safeStep >= 1;
  const showAllocation = safeStep >= 2;
  const showGrind = safeStep >= 3;
  const showClose = safeStep >= 4;

  return (
    <section
      className={`gss-pw-scene scene gss-pw-step-${safeStep}`}
      data-chapter-id="position-warning"
    >
      <div className="gss-pw-press-bg" aria-hidden="true">
        <span>POSITION</span>
        <span>RISK</span>
        <span>WARNING</span>
      </div>

      <div className="gss-pw-core">
        <header className="gss-pw-masthead">
          <span className="gss-pw-brand">Risk Desk</span>
          <span className="gss-pw-issue">Chapter 05 / Position Warning</span>
        </header>
        <hr className="rule gss-pw-rule" />

        <main className="gss-pw-layout">
          <section className="gss-pw-hero">
            <span className="kicker">NOT JUST PRICE</span>
            <h1>
              真正危险的，
              <span>不是黄金继续跌。</span>
            </h1>
            <p>危险在于你把一个方向判断，做成了只能赢一次、输不起一段的单边赌局。</p>
          </section>

          <section className="gss-pw-exposure" aria-label="单边仓位天平">
            <div className="gss-pw-scale">
              <div className="gss-pw-beam" />
              <div className={["gss-pw-pan", "gss-pw-pan-left", showSkew ? "is-heavy" : ""].join(" ")}>
                <span className="label-mono">VIEW</span>
                <strong>看多黄金</strong>
                <b>方向</b>
              </div>
              <div className={["gss-pw-pan", "gss-pw-pan-right", showSkew ? "is-overload" : ""].join(" ")}>
                <span className="label-mono">SIZE</span>
                <strong>满仓加码</strong>
                <b>仓位</b>
              </div>
              <div className="gss-pw-pivot" />
            </div>

            <div className="gss-pw-price-strip" aria-label="方向和仓位错位">
              <svg viewBox="0 0 760 170" role="img">
                <path className="gss-pw-strip-axis" d="M32 122H728" />
                <path
                  className="gss-pw-strip-line"
                  d="M40 116C104 110 144 94 198 100C264 108 300 78 356 86C420 96 452 116 510 106C582 94 640 88 720 70"
                />
                <path
                  className={["gss-pw-strip-loss", showSkew ? "is-visible" : ""].join(" ")}
                  d="M40 116C112 126 172 132 242 124C320 116 380 138 450 130C526 122 604 140 720 132"
                />
              </svg>
              <div className="gss-pw-strip-labels">
                <span>价格方向：可能看对</span>
                <strong>账户曲线：仓位错照亏</strong>
              </div>
            </div>
          </section>

          <section className={["gss-pw-grind", showGrind ? "is-visible" : ""].join(" ")} aria-label="阴跌损耗账本">
            <div className="gss-pw-grind-head">
              <span className="label-mono">SLOW SELLOFF LEDGER</span>
              <strong>{showAllocation ? "配置可以，神话不行" : "节奏错，比大跌更磨人"}</strong>
            </div>
            <div className="gss-pw-ledger">
              {ledgerRows.map((row, index) => (
                <article
                  className={(showGrind && index <= safeStep) || (showAllocation && index < 2) ? "is-lit" : ""}
                  key={row.day}
                  style={{ "--gss-pw-damage": `${row.damage}%` } as CSSProperties}
                >
                  <span>{row.day}</span>
                  <b>{row.price}</b>
                  <i aria-hidden="true" />
                </article>
              ))}
            </div>
          </section>

          <section className={["gss-pw-controls", showClose ? "is-visible" : ""].join(" ")} aria-label="仓位控制清单">
            {stanceBlocks.map((block, index) => (
              <span className={showClose && index >= 2 ? "is-critical" : ""} key={block}>
                {block}
              </span>
            ))}
          </section>
        </main>

        <aside
          className={["gss-pw-warning", showClose ? "is-visible" : ""].join(" ")}
          data-collision-item="true"
          data-collision-id="gss-pw-warning"
          data-collision-priority="high"
          data-collision-mode="shift scale"
          data-collision-anchor="bottom"
          data-collision-directions="up left right"
          data-collision-max-shift="190"
          data-collision-min-scale="0.9"
        >
          <span className="label-mono">POSITION WARNING</span>
          <strong>方向看对，仓位错也会亏；节奏踩错，阴跌比急跌更伤。</strong>
        </aside>
      </div>
    </section>
  );
}
