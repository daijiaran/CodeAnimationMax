import type { CSSProperties } from "react";
import type { ChapterStepProps } from "../../../../registry/types";
import "./Guardrails.css";

type ChecklistItem = {
  id: string;
  label: string;
  value: string;
  note: string;
  visibleAt: number;
};

type Metric = {
  id: string;
  label: string;
  value: string;
  unit: string;
  note: string;
  dial: number;
};

const checklist: ChecklistItem[] = [
  {
    id: "layers",
    label: "最大加仓层数",
    value: "5 层封顶",
    note: "先写死，不临场加码",
    visibleAt: 0,
  },
  {
    id: "loss",
    label: "最大亏损金额",
    value: "到线平仓",
    note: "先写死，不用希望代替规则",
    visibleAt: 0,
  },
  {
    id: "leverage",
    label: "低杠杆",
    value: "不靠高倍",
    note: "给连续不利行情留空间",
    visibleAt: 1,
  },
  {
    id: "liquidity",
    label: "高流动性",
    value: "厚盘口",
    note: "点差和滑点必须可控",
    visibleAt: 1,
  },
  {
    id: "news",
    label: "避开重大数据和消息",
    value: "事件前停手",
    note: "不在跳空和急拉急跌里赌纪律",
    visibleAt: 1,
  },
  {
    id: "unrealized",
    label: "不把浮亏当没亏",
    value: "账面也在亏",
    note: "仓位还在，市场就还在报价",
    visibleAt: 2,
  },
];

const metrics: Metric[] = [
  {
    id: "drawdown",
    label: "最大浮亏",
    value: "-1,004.79",
    unit: "USDT",
    note: "第五层后再跌 3% 的约亏损",
    dial: 82,
  },
  {
    id: "position",
    label: "最大连续加仓后的仓位规模",
    value: "31,000",
    unit: "USDT",
    note: "5 层累计，已是本金 3.1 倍",
    dial: 74,
  },
  {
    id: "wipeout",
    label: "一次极端亏损吃掉多少次盈利",
    value: "约 81",
    unit: "次",
    note: "1,004.79 / 12.39",
    dial: 90,
  },
];

const titles = [
  "能不能用，先看边界。",
  "过不了检查表，就别启动。",
  "浮亏不是空气。",
  "别只看胜率，看仪表盘。",
  "仓位变大，换来更容易出场。",
  "最后只留一个警示。",
];

const subtitles = [
  "马丁剥头皮不是先问能赚多少，而是先问亏到哪里必须停。",
  "低杠杆、高流动性、避开重大数据和消息，是它最低限度的门槛。",
  "没有平仓不等于没有亏。仓位还在，风险就还在继续报价。",
  "评价它，至少看最大浮亏、最大连续加仓后的仓位规模，以及一次极端亏损吃掉多少次盈利。",
  "它的本质不是稳赚，而是用不断放大的仓位，换更高的短期出场概率。",
  "赚的是小波动的钱，承担的是单边行情的风险。",
];

const summaries = [
  "最大层数和最大亏损，不写死就不该启动。",
  "杠杆、流动性、消息窗口，先过检查表。",
  "浮亏不是没亏；账面没有平仓，不代表风险不存在。",
  "三项指标一起看：最大浮亏、最大仓位、极端亏损吞掉的盈利次数。",
  "不断放大的仓位，换来的只是更高的短期出场概率。",
  "马丁剥头皮赚小波动的钱，承担单边行情风险。",
];

function clampStep(step: number) {
  return Math.min(Math.max(step, 0), 5);
}

function GatePanel({ step }: { step: number }) {
  const unlocked = checklist.filter((item) => step >= item.visibleAt).length;

  return (
    <div className="msr-gr-gate-panel">
      <div className="msr-gr-gate-head">
        <span>RISK GATE</span>
        <strong>{unlocked}/6</strong>
      </div>

      <svg
        className={[
          "msr-gr-gate-svg",
          step >= 1 ? "msr-gr-is-filtering" : "",
          step >= 2 ? "msr-gr-is-ledger-on" : "",
        ].join(" ")}
        viewBox="0 0 620 258"
        role="img"
        aria-label="风控闸门先锁住最大层数和最大亏损，再逐项放行检查条件。"
      >
        <line className="msr-gr-gate-track" x1="56" y1="132" x2="564" y2="132" />
        <path
          className="msr-gr-gate-route"
          d="M 56 132 C 146 74 228 74 310 132 C 394 190 476 190 564 132"
        />
        <rect className="msr-gr-gate-door" x="184" y="54" width="104" height="156" />
        <rect className="msr-gr-gate-door" x="332" y="54" width="104" height="156" />
        <text className="msr-gr-gate-label" x="236" y="42">
          LAYERS
        </text>
        <text className="msr-gr-gate-label" x="384" y="42">
          LOSS
        </text>
        <circle className="msr-gr-gate-node msr-gr-is-on" cx="56" cy="132" r="14" />
        <circle className="msr-gr-gate-node msr-gr-is-on" cx="236" cy="132" r="14" />
        <circle
          className={["msr-gr-gate-node", step >= 1 ? "msr-gr-is-on" : ""].join(" ")}
          cx="384"
          cy="132"
          r="14"
        />
        <circle
          className={["msr-gr-gate-node", step >= 2 ? "msr-gr-is-on" : ""].join(" ")}
          cx="564"
          cy="132"
          r="14"
        />
        <text className="msr-gr-gate-status" x="44" y="218">
          WRITE RULES
        </text>
        <text className="msr-gr-gate-status" x="304" y="218">
          CHECK MARKET
        </text>
        <text className="msr-gr-gate-status" x="484" y="218">
          MARK LEDGER
        </text>
      </svg>

      <div className="msr-gr-checklist" aria-label="风控清单">
        {checklist.map((item) => {
          const isActive = step >= item.visibleAt;
          const isCurrent = step === item.visibleAt;

          return (
            <article
              className={[
                "msr-gr-check",
                isActive ? "msr-gr-is-active" : "",
                isCurrent ? "msr-gr-is-current" : "",
              ].join(" ")}
              key={item.id}
            >
              <span className="msr-gr-check-mark">{isActive ? "过" : "待"}</span>
              <div>
                <strong>{isActive ? item.label : "等待检查"}</strong>
                <small>{isActive ? item.note : "条件尚未放行"}</small>
              </div>
              <b>{isActive ? item.value : "--"}</b>
            </article>
          );
        })}
      </div>
    </div>
  );
}

function Dashboard({ step }: { step: number }) {
  return (
    <div className="msr-gr-dashboard">
      <div className="msr-gr-dashboard-head">
        <span>THREE GAUGES</span>
        <strong>评价指标</strong>
      </div>

      <div className="msr-gr-metrics">
        {metrics.map((metric, index) => (
          <article
            className={["msr-gr-metric", step >= 3 ? "msr-gr-is-active" : ""].join(" ")}
            key={metric.id}
            style={
              {
                "--msr-gr-dial": metric.dial,
                "--msr-gr-delay": `${index * 120}ms`,
              } as CSSProperties
            }
          >
            <svg className="msr-gr-dial" viewBox="0 0 168 96" aria-hidden="true">
              <path
                className="msr-gr-dial-track"
                pathLength="100"
                d="M 18 78 A 66 66 0 0 1 150 78"
              />
              <path
                className="msr-gr-dial-fill"
                pathLength="100"
                d="M 18 78 A 66 66 0 0 1 150 78"
              />
            </svg>
            <span>{metric.label}</span>
            <strong>
              {metric.value}
              <small>{metric.unit}</small>
            </strong>
            <p>{metric.note}</p>
          </article>
        ))}
      </div>

      <div
        className={["msr-gr-tradeoff", step >= 4 ? "msr-gr-is-visible" : ""].join(" ")}
        aria-label="放大仓位换短期出场概率"
      >
        <div className="msr-gr-trade-side">
          <span>放大仓位</span>
          <strong>1,000 → 31,000</strong>
          <div className="msr-gr-trade-bars" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
            <i />
          </div>
        </div>
        <div className="msr-gr-trade-arrow">换</div>
        <div className="msr-gr-trade-side">
          <span>短期出场概率</span>
          <strong>小反弹更容易触发</strong>
          <div className="msr-gr-probability" aria-hidden="true">
            <i />
            <i />
            <i />
          </div>
        </div>
      </div>

      <div className={["msr-gr-final-card", step >= 5 ? "msr-gr-is-visible" : ""].join(" ")}>
        <span>FINAL WARNING</span>
        <strong>不是稳赚模型</strong>
        <p>连续盈利记录会很好看，但单边行情会把延后的风险一次性拿回来。</p>
      </div>
    </div>
  );
}

function FloatingLossLedger({ step }: { step: number }) {
  return (
    <div className={["msr-gr-ledger", step >= 2 ? "msr-gr-is-visible" : ""].join(" ")}>
      <span>账本提示</span>
      <strong>浮亏 ≠ 没亏</strong>
      <div className="msr-gr-ledger-row">
        <b>未平仓</b>
        <i />
        <b>仍在报价</b>
        <i />
        <b>风险继续变化</b>
      </div>
    </div>
  );
}

export default function Guardrails({ step }: ChapterStepProps) {
  const currentStep = clampStep(step);

  return (
    <section
      className={`msr-gr-scene msr-gr-step-${currentStep}`}
      data-chapter-id="guardrails"
      aria-labelledby="msr-gr-title"
    >
      <header className="msr-gr-masthead">
        <span className="msr-gr-brand">Risk Ledger</span>
        <span className="msr-gr-issue">Guardrails · Can it be used?</span>
      </header>
      <hr className="msr-gr-rule" />

      <main className="msr-gr-layout">
        <div className="msr-gr-copy">
          <div className="msr-gr-kicker">guardrails</div>
          <h1 className="msr-gr-title" id="msr-gr-title">
            {titles[currentStep]}
          </h1>
          <p className="msr-gr-subtitle">{subtitles[currentStep]}</p>

          <div className="msr-gr-boundaries" aria-label="边界卡">
            <article className="msr-gr-boundary msr-gr-is-active">
              <span>硬边界 01</span>
              <strong>最大加仓层数</strong>
              <b>5 层封顶</b>
            </article>
            <article className="msr-gr-boundary msr-gr-is-active">
              <span>硬边界 02</span>
              <strong>最大亏损金额</strong>
              <b>到线平仓</b>
            </article>
          </div>

          <FloatingLossLedger step={currentStep} />
        </div>

        <div className="msr-gr-visual" aria-live="polite">
          {currentStep < 3 ? <GatePanel step={currentStep} /> : <Dashboard step={currentStep} />}
        </div>
      </main>

      <div
        className="msr-gr-summary"
        data-collision-item="true"
        data-collision-id="msr-gr-summary"
        data-collision-priority="high"
        data-collision-mode="shift scale"
        data-collision-anchor="bottom"
        data-collision-directions="up left right"
        data-collision-max-shift="240"
        data-collision-min-scale="0.9"
      >
        {summaries[currentStep]}
      </div>
    </section>
  );
}
