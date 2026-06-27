import type { ChapterStepProps } from "../../../../registry/types";
import "./PriceBoard.css";

const rows = [
  { label: "6月22日收盘", value: "4181.90", note: "COMEX 前月黄金", visibleAt: 0 },
  { label: "单日表现", value: "-1.0%", note: "连续第二日下跌", visibleAt: 1 },
  { label: "6月23日早盘", value: "4129.10", note: "继续承压", visibleAt: 2 },
  { label: "关键关口", value: "4200", note: "下方运行", visibleAt: 3 },
  { label: "高点回撤", value: "-23%", note: "5405 → 4129", visibleAt: 4 },
];

export default function PriceBoard({ step }: ChapterStepProps) {
  return (
    <section className="gss-pb-scene scene-pad">
      <div className="gss-pb-window">
        <header className="gss-mini-mast">
          <span>PRICE BOARD</span>
          <b>JUN 22-23 · 2026</b>
        </header>

        <div className="gss-pb-head">
          <p className="kicker">盘面数据</p>
          <h2 className="serif-cn">先别谈信仰，先看价格。</h2>
        </div>

        <div className="gss-pb-stack">
          {rows.map((row) => (
            <article
              className={[
                "gss-pb-row card",
                step >= row.visibleAt ? "is-visible" : "",
                row.label === "关键关口" && step >= 3 ? "is-break" : "",
              ].join(" ")}
              key={row.label}
            >
              <span className="label-mono">{row.label}</span>
              <strong>{row.value}</strong>
              <em>{row.note}</em>
            </article>
          ))}
        </div>

        <div
          className={["gss-pb-close", step >= 4 ? "is-visible" : ""].join(" ")}
          data-collision-item="true"
          data-collision-id="gss-pb-close"
          data-collision-priority="high"
          data-collision-mode="shift scale"
          data-collision-anchor="bottom"
          data-collision-directions="up"
          data-collision-max-shift="150"
          data-collision-min-scale="0.92"
        >
          这不是小波动，是高位资产的系统性回吐。
        </div>
      </div>

      <svg className="gss-pb-drop" viewBox="0 0 1080 1920" aria-hidden="true">
        <path d="M150 310 C210 420 275 470 338 580 S480 760 548 876 668 1100 760 1198 882 1326 945 1482" />
        <circle className="is-start" cx="150" cy="310" r="17" />
        <circle className="is-end" cx="945" cy="1482" r="22" />
      </svg>
    </section>
  );
}
