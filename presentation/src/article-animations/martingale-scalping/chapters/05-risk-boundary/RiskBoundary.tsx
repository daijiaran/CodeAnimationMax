import type { ChapterStepProps } from "../../../../registry/types";
import "./RiskBoundary.css";

const controls = [
  { label: "最大加仓层数", detail: "4 层或 5 层写死", visibleAt: 1 },
  { label: "单日最大亏损", detail: "到线就停", visibleAt: 1 },
  { label: "固定止损", detail: "不要无限死扛", visibleAt: 2 },
  { label: "避开重大数据", detail: "别硬扛跳空波动", visibleAt: 2 },
];

const costs = ["点差", "滑点", "手续费"];

export default function RiskBoundary({ step }: ChapterStepProps) {
  return (
    <section className="rb-scene scene-pad">
      <div className="rb-head">
        <div className="kicker">真实问题</div>
        <h2 className="rb-title serif-cn">高胜率，不等于好盈亏结构。</h2>
      </div>

      <div className="rb-layout">
        <div className="rb-balance card">
          <span className="label-mono">ASYMMETRY</span>
          <div className="rb-scale">
            <div className="rb-small-wins">
              <span>小盈利</span>
              <i />
              <i />
              <i />
              <i />
              <i />
            </div>
            <div className={["rb-big-loss", step >= 0 ? "is-visible" : ""].join(" ")}>
              <strong>一次极端行情</strong>
              <span>可能吃掉很多次利润</span>
            </div>
          </div>
        </div>

        <aside className="rb-controls">
          {controls.map((control) => (
            <div
              className={[
                "rb-control card",
                step >= control.visibleAt ? "is-visible" : "",
              ].join(" ")}
              key={control.label}
            >
              <span>{control.label}</span>
              <strong>{control.detail}</strong>
            </div>
          ))}
        </aside>
      </div>

      <div className={["rb-costs", step >= 3 ? "is-visible" : ""].join(" ")}>
        <span className="label-mono">BACKTEST MUST INCLUDE</span>
        {costs.map((cost) => (
          <strong key={cost}>{cost}</strong>
        ))}
      </div>

      <div
        className={["rb-close", step >= 4 ? "is-visible" : ""].join(" ")}
        data-collision-item="true"
        data-collision-id="rb-close"
        data-collision-priority="high"
        data-collision-mode="shift scale"
        data-collision-anchor="bottom"
        data-collision-directions="up left right"
        data-collision-max-shift="240"
        data-collision-min-scale="0.92"
      >
        赚小波动的钱，承担单边行情的尾部风险。
      </div>
    </section>
  );
}
