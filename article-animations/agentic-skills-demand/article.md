# 当下传统产业与新兴产业对智能体工作流与 Skill 制作的需求分析

如果说 2023 到 2024 年企业还在问“要不要用大模型”，那么 2025 之后，问题已经变成了“哪些流程值得智能体化，哪些能力应该沉淀成可复用 Skill”。这里的 Skill，不特指某个厂商功能，而是指智能体可调用的标准化能力包，通常包含业务规则、提示词、工具/API、数据权限、输出格式、校验逻辑和人工交接机制。

## 一、市场已经从“工具试用”走向“流程重构”

McKinsey 2025 年全球 AI 调研显示，88% 的受访组织已经在至少一个业务职能中定期使用 AI，62% 的组织至少开始实验 AI agents，但真正进入规模化部署的只有 23%。这说明 AI 普及已经不是问题，问题在于企业还没有把 AI 深度嵌入流程。[[McKinsey](https://www.mckinsey.com/capabilities/quantumblack/our-insights/the-state-of-ai)](https://www.mckinsey.com/capabilities/quantumblack/our-insights/the-state-of-ai)

Gartner 也给出了更现实的提醒：到 2028 年，33% 的企业软件应用将包含 agentic AI，15% 的日常工作决策将由 agentic AI 自主完成；但到 2027 年底，超过 40% 的智能体项目可能因成本上升、业务价值不清或风险控制不足而被取消。[[Gartner](https://www.gartner.com/en/newsroom/press-releases/2025-06-25-gartner-predicts-over-40-percent-of-agentic-ai-projects-will-be-canceled-by-end-of-2027)](https://www.gartner.com/en/newsroom/press-releases/2025-06-25-gartner-predicts-over-40-percent-of-agentic-ai-projects-will-be-canceled-by-end-of-2027)

这正是智能体工作流和 Skill 制作的价值：它们不是“多装一个聊天机器人”，而是把企业中反复发生、规则复杂、跨系统流转的工作，拆成可编排、可审计、可复用的能力模块。

## 二、传统产业的核心需求：降本、补人、稳流程

传统产业包括制造、金融、酒店、零售、物流、能源等。它们的共同特点是流程长、系统旧、合规要求高、线下场景多。对这些行业来说，智能体工作流最重要的不是“炫技”，而是把专家经验和标准作业流程沉淀下来。

制造业是最典型的例子。Deloitte 和 The Manufacturing Institute 的研究显示，美国制造业在 2024 到 2033 年间可能需要多达 380 万名新增员工，其中约 190 万个岗位可能因技能缺口而无法填补，65% 的受访制造商认为吸引和留住人才是首要业务挑战。[[The Manufacturing Institute](https://themanufacturinginstitute.org/manufacturers-need-as-many-as-3-8-million-new-employees-by-2033/)](https://themanufacturinginstitute.org/manufacturers-need-as-many-as-3-8-million-new-employees-by-2033/)

这意味着制造业对 Skill 的需求会非常具体：设备故障诊断 Skill、PLC 代码生成 Skill、维修工单生成 Skill、质检异常分析 Skill、供应链预警 Skill。Siemens 与 Microsoft 推出的 Industrial Copilot 已经展示了方向：通过自然语言生成、优化和调试自动化代码，可将过去需要数周的仿真任务缩短到数分钟级别。[[Microsoft](https://news.microsoft.com/source/2023/10/31/siemens-and-microsoft-partner-to-drive-cross-industry-ai-adoption/)](https://news.microsoft.com/source/2023/10/31/siemens-and-microsoft-partner-to-drive-cross-industry-ai-adoption/) Siemens 后续还披露，维护场景的工业 Copilot 试点平均可节省 25% 的反应式维护时间。[[Siemens](https://press.siemens.com/global/en/pressrelease/siemens-expands-industrial-copilot-new-generative-ai-powered-maintenance-offering)](https://press.siemens.com/global/en/pressrelease/siemens-expands-industrial-copilot-new-generative-ai-powered-maintenance-offering)

服务业也在发生类似变化。Wyndham Hotels & Resorts 使用 AI agents 改造加盟商支持流程后，品牌标准变更审核时间减少 94%，平均通话处理时间下降 30% 到 50%，28% 的来电由 AI agents 处理。[[PwC Case Study](https://www.pwc.com/us/en/library/case-studies/wyndham-agentic-ai.html)](https://www.pwc.com/us/en/library/case-studies/wyndham-agentic-ai.html) 这类案例说明，传统行业的需求不是单点问答，而是“知识库检索、任务执行、审批流、客服系统、人工兜底”之间的连续编排。

金融行业的需求更偏向合规和知识密集型工作。Morgan Stanley 的 AI Assistant 已被 98% 的财富管理顾问团队采用，用于快速检索内部研究、生成会议纪要和跟进行动。[[Morgan Stanley](https://www.morganstanley.com/press-releases/ai-at-morgan-stanley-debrief-launch)](https://www.morganstanley.com/press-releases/ai-at-morgan-stanley-debrief-launch) 这类场景的关键 Skill 不是“会聊天”，而是能回答时附来源、能区分建议与事实、能进入 CRM 和会议流程，同时保留审计记录。

## 三、新兴产业的核心需求：提速、扩张、产品化

新兴产业包括 AI 原生应用、金融科技、SaaS、跨境电商、数字内容、生物科技、新能源、智能硬件等。它们对智能体工作流的需求更激进：不仅用于内部提效，还可能直接成为产品能力的一部分。

Klarna 的客服智能体是一个高强度案例。其 AI assistant 上线首月处理了 230 万次对话，占客服聊天量的三分之二，相当于 700 名全职客服的工作量；重复咨询下降 25%，客户问题解决时间从 11 分钟降到 2 分钟以内，并预计在 2024 年带来 4000 万美元利润改善。[[PR Newswire/Klarna](https://www.prnewswire.com/news-releases/klarna-ai-assistant-handles-two-thirds-of-customer-service-chats-in-its-first-month-302072740.html)](https://www.prnewswire.com/news-releases/klarna-ai-assistant-handles-two-thirds-of-customer-service-chats-in-its-first-month-302072740.html)

软件和 AI 原生产业则更关注研发效率。GitHub Copilot 的受控实验显示，使用 AI 编程助手的开发者完成任务速度提升 55.8%。[[Microsoft Research](https://www.microsoft.com/en-us/research/publication/the-impact-of-ai-on-developer-productivity-evidence-from-github-copilot/)](https://www.microsoft.com/en-us/research/publication/the-impact-of-ai-on-developer-productivity-evidence-from-github-copilot/) 但从“代码补全”走向“研发智能体”，还需要更多 Skill：需求拆解 Skill、代码审查 Skill、测试生成 Skill、文档同步 Skill、发布检查 Skill、安全扫描 Skill。

PwC 2025 年 AI agent 调研也显示，在已经采用 AI agents 的企业中，66% 报告生产力提升，57% 报告成本节省，55% 报告决策速度加快，54% 报告客户体验改善；同时，88% 的高管计划因 agentic AI 增加 AI 相关预算。[[PwC](https://www.pwc.com/us/en/tech-effect/ai-analytics/ai-agent-survey.html)](https://www.pwc.com/us/en/tech-effect/ai-analytics/ai-agent-survey.html)

## 四、传统产业与新兴产业的需求差异

传统产业更需要“稳定型 Skill”。它们关心的是能否接入旧系统、能否遵守 SOP、能否减少事故、能否让老师傅经验复制给新人。智能体工作流通常从后台或辅助岗位开始，比如售后、维修、质检、采购、客服、财务审核。

新兴产业更需要“增长型 Skill”。它们关心的是迭代速度、客户规模、研发效率和产品差异化。智能体工作流往往直接进入核心产品，比如 AI 客服、AI 投研、AI 编程、AI 数据分析、AI 运营、AI 内容生成。

但两者有一个共同点：都不能只靠“提示词”。真正可落地的 Skill 至少要包括六个要素：业务触发条件、输入数据规范、可调用工具、权限边界、结果校验方式、人工介入节点。没有这些，智能体越聪明，流程风险反而越难控。

## 五、企业应优先制作哪些 Skill？

建议按“高频、可量化、低不可逆风险、数据可得”四个标准排序。

传统产业可优先制作：

- 设备维护 Skill：读取报警、检索手册、生成维修步骤和工单。
- 售后客服 Skill：识别问题类型、查询订单/保修、建议解决方案。
- 合规审查 Skill：检查合同、票据、报表中的风险点。
- 供应链预警 Skill：监控库存、交期、价格波动并建议行动。
- 培训陪练 Skill：把专家经验转化为岗位问答和模拟任务。

新兴产业可优先制作：

- 研发协作 Skill：需求拆解、代码生成、测试、审查、文档更新。
- 客服增长 Skill：自动回复、退款/退货处理、用户分层和复购建议。
- 市场运营 Skill：生成活动方案、A/B 测试、投放复盘。
- 数据分析 Skill：自动取数、生成洞察、触发业务动作。
- 合规安全 Skill：对外输出前做隐私、版权、金融/医疗合规检查。

## 结语

智能体工作流和 Skill 制作的需求，本质上来自企业对“可复制专家能力”的需求。传统产业希望用它解决人手不足、流程低效和经验断层；新兴产业希望用它提高迭代速度、降低边际成本、把 AI 能力产品化。

接下来真正拉开差距的，不是谁接入了更强的模型，而是谁能把业务流程拆得更清楚，把 Skill 做得更稳，把人机协同的边界设计得更好。AI 的红利不在提示框里，而在工作流里。
