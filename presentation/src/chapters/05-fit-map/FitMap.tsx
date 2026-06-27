import type { ChapterStepProps } from "../../registry/types";
import "./FitMap.css";

const fitItems = [
  { title: "震荡行情", body: "价格围绕区间来回波动。", visibleAt: 1 },
  { title: "流动性好", body: "成交活跃，价差小，滑点压力低。", visibleAt: 1 },
  { title: "低杠杆", body: "不再额外压缩容错空间。", visibleAt: 2 },
  { title: "风控边界", body: "最多 4 到 5 层，到线就停。", visibleAt: 2 },
];

const badItems = [
  { title: "单边趋势", body: "一路下跌的币、变坏的股票。", visibleAt: 3 },
  { title: "高杠杆合约", body: "加仓和杠杆叠在一起。", visibleAt: 3 },
  { title: "重大消息前后", body: "跳空会让模型来不及反应。", visibleAt: 4 },
  { title: "没有止损", body: "死扛型系统风险最大。", visibleAt: 4 },
];

export default function FitMap({ step }: ChapterStepProps) {
  return (
    <section className="fm-scene scene-pad">
      <div className="fm-head">
        <span className="kicker">Market Fit</span>
        <h2 className="fm-title serif-cn">马丁不是不能用，它挑环境。</h2>
      </div>

      <div className="fm-map">
        <Column title="比较适合" tone="fit" items={fitItems} step={step} />
        <Column title="不适合" tone="bad" items={badItems} step={step} />
      </div>
    </section>
  );
}

function Column({
  title,
  tone,
  items,
  step,
}: {
  title: string;
  tone: "fit" | "bad";
  items: { title: string; body: string; visibleAt: number }[];
  step: number;
}) {
  return (
    <article
      className={["fm-column card", `is-${tone}`].join(" ")}
      data-collision-item="true"
      data-collision-id={`fm-column-${tone}`}
      data-collision-priority="medium"
      data-collision-mode="shift scale"
      data-collision-anchor="bottom"
      data-collision-directions={tone === "fit" ? "up left" : "up right"}
      data-collision-max-shift="150"
      data-collision-min-scale="0.9"
    >
      <div className="fm-column-head">
        <span className="label-mono">{tone === "fit" ? "USE WITH" : "AVOID IN"}</span>
        <h3>{title}</h3>
      </div>
      <div
        className="fm-items"
      >
        {items.map((item, index) => {
          const visible = step >= item.visibleAt;
          return (
            <section
              className={["fm-item", visible ? "is-visible" : ""].join(" ")}
              key={item.title}
            >
              <span className="fm-index mono">{String(index + 1).padStart(2, "0")}</span>
              <div>
                <h4>{item.title}</h4>
                <p>{item.body}</p>
              </div>
            </section>
          );
        })}
      </div>
    </article>
  );
}
