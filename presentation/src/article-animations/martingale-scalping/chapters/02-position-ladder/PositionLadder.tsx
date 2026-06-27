import type { CSSProperties } from "react";
import type { ChapterStepProps } from "../../../../registry/types";
import "./PositionLadder.css";

const orders = [
  { no: 1, lot: "0.01", total: "0.01", pips: "0", visibleAt: 1, weight: 1 },
  { no: 2, lot: "0.02", total: "0.03", pips: "10", visibleAt: 1, weight: 2 },
  { no: 3, lot: "0.04", total: "0.07", pips: "20", visibleAt: 1, weight: 4 },
  { no: 4, lot: "0.08", total: "0.15", pips: "30", visibleAt: 2, weight: 8 },
  { no: 5, lot: "0.16", total: "0.31", pips: "40", visibleAt: 2, weight: 16 },
  { no: 6, lot: "0.32", total: "0.63", pips: "50", visibleAt: 3, weight: 32 },
  { no: 7, lot: "0.64", total: "1.27", pips: "60", visibleAt: 3, weight: 64 },
  { no: 8, lot: "1.28", total: "2.55", pips: "70", visibleAt: 3, weight: 128 },
];

export default function PositionLadder({ step }: ChapterStepProps) {
  return (
    <section className="ld-scene scene-pad">
      <div className="ld-head">
        <div className="kicker">EUR/USD 样例</div>
        <h2 className="ld-title serif-cn">每反向 10 点，加一层。</h2>
      </div>

      <div className="ld-layout">
        <aside className="ld-setup card">
          <span className="label-mono">SETUP</span>
          <div className="ld-setup-grid">
            <strong>5000</strong>
            <span>账户美元</span>
            <strong>0.01</strong>
            <span>初始手数</span>
            <strong>10</strong>
            <span>点一层</span>
          </div>
        </aside>

        <div className="ld-ladder card">
          <div className="ld-table-head">
            <span>单号</span>
            <span>新开手数</span>
            <span>累计手数</span>
            <span>反向点数</span>
          </div>
          {orders.map((order) => (
            <div
              className={["ld-row", step >= order.visibleAt ? "is-visible" : ""].join(" ")}
              key={order.no}
              style={{ "--bar-scale": order.weight / 128 } as CSSProperties}
            >
              <strong>第 {order.no} 单</strong>
              <span>{order.lot}</span>
              <span className="ld-total">{order.total}</span>
              <span>{order.pips} 点</span>
              <i className="ld-weight" />
            </div>
          ))}
        </div>
      </div>

      <div className={["ld-hero", step >= 4 ? "is-visible" : ""].join(" ")}>
        <span className="label-mono">AFTER ORDER 08</span>
        <strong className="hero-num">2.55</strong>
        <span>手累计仓位</span>
      </div>

      <div
        className={["ld-close", step >= 5 ? "is-visible" : ""].join(" ")}
        data-collision-item="true"
        data-collision-id="ld-close"
        data-collision-priority="high"
        data-collision-mode="shift scale"
        data-collision-anchor="bottom"
        data-collision-directions="up left right"
        data-collision-max-shift="220"
        data-collision-min-scale="0.92"
      >
        仓位不是线性变大，是阶梯突然变陡。
      </div>
    </section>
  );
}
