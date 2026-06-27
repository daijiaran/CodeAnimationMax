import type { ChapterStepProps } from "../../registry/types";
import "./Guardrails.css";

const guardrails = [
  ["别当稳赚", "它是用更大的风险，换更高的回本概率。"],
  ["别急着 2 倍", "1.2、1.3、1.5 倍能明显减轻账户压力。"],
  ["别裸回测", "手续费、滑点、资金费率都要算进去。"],
];

const routes = [
  ["震荡", "马丁型 / 网格型"],
  ["趋势明显", "趋势跟踪 / 突破"],
  ["高波动不明", "先休息"],
];

export default function Guardrails({ step }: ChapterStepProps) {
  if (step === 2) {
    return (
      <section className="gr-scene gr-close scene-pad">
        <span className="kicker">Final Note</span>
        <h2 className="gr-final serif-cn">
          马丁不是印钞机。
          <span>它是“吃震荡、怕单边”的仓位管理方法。</span>
        </h2>
        <p>知道什么时候进场，也知道什么时候让软件休息。</p>
      </section>
    );
  }

  return (
    <section className="gr-scene scene-pad">
      <div className="gr-head">
        <span className="kicker">Guardrails</span>
        <h2 className="gr-title serif-cn">新手先把边界写清楚。</h2>
      </div>

      <div className="gr-layout">
        <div className="gr-cards">
          {guardrails.map(([title, body], index) => (
            <article className="gr-card card" key={title}>
              <span className="gr-number hero-num">{index + 1}</span>
              <div>
                <h3>{title}</h3>
                <p>{body}</p>
              </div>
            </article>
          ))}
        </div>

        <div className={["gr-routes card", step >= 1 ? "is-visible" : ""].join(" ")}>
          <span className="label-mono">OPEN OR REST</span>
          <h3>先判断行情，再开策略。</h3>
          <div className="gr-route-list">
            {routes.map(([market, action]) => (
              <div className="gr-route" key={market}>
                <strong>{market}</strong>
                <span>{action}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
