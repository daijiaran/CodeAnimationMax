import type { CSSProperties } from "react";
import type { ChapterStepProps } from "../../../../registry/types";
import "./ContractLeverage.css";

const scenarios = [
  { move: "-10", one: "-1,000", three: "-3,000", five: "-5,000", visibleAt: 1 },
  { move: "-100", one: "-10,000", three: "-30,000", five: "-50,000", visibleAt: 2 },
];

function barStyle(value: number) {
  return { "--gss-lev-fill": value } as CSSProperties;
}

export default function ContractLeverage({ step }: ChapterStepProps) {
  return (
    <section className="gss-lev-scene scene-pad">
      <div className="gss-lev-window">
        <header className="gss-mini-mast">
          <span>CONTRACT MULTIPLIER</span>
          <b>CME GC · 100 OZ</b>
        </header>

        <div className="gss-lev-contract">
          <span className="label-mono">STANDARD GOLD FUTURES</span>
          <strong className="hero-num">100</strong>
          <em>盎司 / 手</em>
        </div>

        <div className="gss-lev-ledger">
          {scenarios.map((item) => (
            <article
              className={["gss-lev-row card", step >= item.visibleAt ? "is-visible" : ""].join(" ")}
              key={item.move}
            >
              <span className="label-mono">金价 {item.move} 美元</span>
              <div>
                <b>1手</b>
                <strong>{item.one}</strong>
              </div>
              <div>
                <b>3手</b>
                <strong>{item.three}</strong>
              </div>
              <div>
                <b>5手</b>
                <strong>{item.five}</strong>
              </div>
            </article>
          ))}
        </div>

        <div className={["gss-lev-pressure", step >= 3 ? "is-visible" : ""].join(" ")}>
          {[
            { label: "1手", fill: 0.32 },
            { label: "3手", fill: 0.68 },
            { label: "5手", fill: 0.95 },
          ].map((item) => (
            <div className="gss-lev-pressure-row" key={item.label}>
              <span>{item.label}</span>
              <i style={barStyle(item.fill)} />
            </div>
          ))}
        </div>

        <div
          className={["gss-lev-close", step >= 4 ? "is-visible" : ""].join(" ")}
          data-collision-item="true"
          data-collision-id="gss-lev-close"
          data-collision-priority="high"
          data-collision-mode="shift scale"
          data-collision-anchor="bottom"
          data-collision-directions="up"
          data-collision-max-shift="150"
          data-collision-min-scale="0.92"
        >
          慢慢阴跌，最容易把高杠杆账户磨爆。
        </div>
      </div>
    </section>
  );
}
