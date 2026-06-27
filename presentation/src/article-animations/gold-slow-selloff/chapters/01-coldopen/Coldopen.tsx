import type { ChapterStepProps } from "../../../../registry/types";
import "./Coldopen.css";

const priceTicks = ["5405", "5200", "5000", "4800", "4600", "4400", "4200"];

export default function Coldopen({ step }: ChapterStepProps) {
  return (
    <section className="gss-co-scene scene-pad">
      <div className="gss-co-window">
        <header className="gss-mini-mast">
          <span>GOLD RISK DESK</span>
          <b>COMEX · MOBILE BRIEF</b>
        </header>

        <div className="gss-co-hero">
          <p className="kicker">慢跌行情</p>
          <h1 className="gss-co-title serif-cn">
            黄金天天阴跌
            <span>100点</span>
          </h1>
          <strong className={["gss-co-question", step >= 1 ? "is-hot" : ""].join(" ")}>
            你们爆仓了吗？
          </strong>
        </div>

        <div className={["gss-co-tape", step >= 1 ? "is-visible" : ""].join(" ")}>
          <span>不是一根大阴线</span>
          <i />
          <span>是每天一点点</span>
        </div>

        <div className={["gss-co-margin card", step >= 2 ? "is-active" : ""].join(" ")}>
          <div className="gss-co-margin-head">
            <span className="label-mono">MARGIN BUFFER</span>
            <strong>{step >= 3 ? "告急" : "消耗中"}</strong>
          </div>
          <div className="gss-co-bars">
            {[0, 1, 2, 3, 4].map((bar) => (
              <span
                className={step >= 2 && bar > 1 ? "is-drained" : ""}
                key={bar}
              />
            ))}
          </div>
          <p>{step >= 3 ? "等回本的时间，正在变成保证金压力。" : "阴跌不吓人，持续阴跌才伤人。"}</p>
        </div>
      </div>

      <svg className="gss-co-chart" viewBox="0 0 1080 1920" aria-hidden="true">
        <polyline
          className="gss-co-line"
          points="88,304 205,382 322,510 438,612 555,775 672,920 788,1054 920,1214 1008,1390"
        />
        {priceTicks.map((tick, index) => (
          <g className="gss-co-tick" key={tick}>
            <line x1="70" x2="1010" y1={300 + index * 168} y2={300 + index * 168} />
            <text x="84" y={286 + index * 168}>{tick}</text>
          </g>
        ))}
      </svg>

      <div
        className={["gss-co-close", step >= 3 ? "is-visible" : ""].join(" ")}
        data-collision-item="true"
        data-collision-id="gss-co-close"
        data-collision-priority="high"
        data-collision-mode="shift scale"
        data-collision-anchor="bottom"
        data-collision-directions="up"
        data-collision-max-shift="150"
        data-collision-min-scale="0.92"
      >
        不是暴跌把人打穿，是阴跌把仓位磨穿。
      </div>
    </section>
  );
}
