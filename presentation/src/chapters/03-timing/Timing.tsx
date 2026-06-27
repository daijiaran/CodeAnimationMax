import type { ChapterStepProps } from "../../registry/types";
import "./Timing.css";

const checks = ["极端趋势", "重大消息", "流动性异常", "波动率放大"];

export default function Timing({ step }: ChapterStepProps) {
  return (
    <section className="ti-scene scene-pad">
      <div className="ti-head">
        <span className="kicker">Entry Timing</span>
        <h2 className="ti-title serif-cn">马丁怕的，是方向一直错。</h2>
      </div>

      <div className="ti-paths">
        <PricePanel
          active={step >= 1}
          mode="range"
          title="震荡：100 → 98 → 101"
          caption="跌的时候摊低成本，反弹时集中止盈。"
        />
        <PricePanel
          active={step >= 2}
          mode="trend"
          title="单边：100 → 90 → 80 → 70"
          caption="没有像样反弹，仓位和浮亏一起变重。"
        />
      </div>

      <div className={["ti-outcomes", step >= 3 ? "is-visible" : ""].join(" ")}>
        <div>
          <strong>震荡里</strong>
          <span>看起来很稳</span>
        </div>
        <div>
          <strong>单边里</strong>
          <span>可能快速爆仓</span>
        </div>
        <div>
          <strong>高杠杆里</strong>
          <span>风险再放大</span>
        </div>
      </div>

      <div
        className={["ti-checklist card", step >= 4 ? "is-visible" : ""].join(" ")}
        data-collision-item="true"
        data-collision-id="ti-checklist"
        data-collision-priority="high"
        data-collision-mode="shift scale"
        data-collision-anchor="bottom"
        data-collision-directions="up left right"
        data-collision-max-shift="220"
        data-collision-min-scale="0.92"
        data-avoid-caption="true"
        data-avoid-priority="high"
        data-avoid-mode="shift"
        data-avoid-max-shift="220"
      >
        <span className="label-mono">BEFORE ENTRY</span>
        <div className="ti-check-items">
          {checks.map((check) => (
            <span key={check}>{check}</span>
          ))}
        </div>
      </div>
    </section>
  );
}

function PricePanel({
  active,
  mode,
  title,
  caption,
}: {
  active: boolean;
  mode: "range" | "trend";
  title: string;
  caption: string;
}) {
  return (
    <article className={["ti-panel card", active ? "is-active" : ""].join(" ")}>
      <div className="ti-panel-title">
        <span className="label-mono">{mode === "range" ? "RANGE" : "ONE WAY"}</span>
        <h3>{title}</h3>
      </div>
      <svg viewBox="0 0 700 330" role="img" aria-label={title}>
        <path className="ti-axis" d="M54 48 V284 H648" />
        {mode === "range" ? (
          <>
            <path className="ti-path ti-range" d="M76 120 C202 250 332 258 452 114 C522 38 596 62 632 96" />
            <text className="ti-price-label" x="70" y="108">100</text>
            <text className="ti-price-label" x="274" y="260">98</text>
            <text className="ti-price-label" x="604" y="84">101</text>
          </>
        ) : (
          <>
            <path className="ti-path ti-trend" d="M76 72 C180 112 236 138 330 168 C430 204 500 238 632 278" />
            <text className="ti-price-label" x="70" y="62">100</text>
            <text className="ti-price-label" x="264" y="158">90</text>
            <text className="ti-price-label" x="446" y="228">80</text>
            <text className="ti-price-label" x="610" y="300">70</text>
          </>
        )}
      </svg>
      <p>{caption}</p>
    </article>
  );
}
