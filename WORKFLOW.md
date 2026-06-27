# Code-Animation-Max 统一工作流方案

> 版本：v1.4  
> 适用范围：当前仓库 `Code-Animation-Max`，包括 `web-presentation-core` 的网页演示核心，以及 `ANIMATION_DUBBING_SPEC.md` 中沉淀的配音 / 录屏扩展规范。  
> 目标：把分散的写稿、outline、主题、章节开发、动画联动、TTS、录制和验收规范，整合成一条可执行、可检查、可扩展的完整制作流程。

---

## 1. 项目定位

当前仓库的主能力是：

1. **网页演示核心路径**  
   用 `web-presentation-core` 把文章、口播稿、课程、产品演示或 talk 做成点击驱动的网页演示。默认输出档位是 `desktop_video`，即 16:9 / 视频安全画布；只有用户明确要求手机端播放、TikTok、竖屏、9:16、short video 或 mobile playback 时，才切换为 `mobile_video`。

2. **动画解说视频扩展路径**  
   需要配音、字幕、时间轴和录屏输出时，引用 `ANIMATION_DUBBING_SPEC.md` 的专项规范，把网页演示进一步升级成可录制的视频工作流。

二者不是互相替代的关系，而是同一条流程的两个输出级别：

```text
内容输入
  -> script.md
  -> outline.md
  -> 16:9 web presentation
  -> 可选：TTS / 字幕 / 时间轴 / 浏览器录屏
```

`mobile_video` 不是桌面端缩放版，而是独立竖屏输出：`9:16` 画布，中间仅保留 `3:4` 核心内容区，其余区域作为背景版使用。手机端录制时，只允许采集画布区域，不得把浏览器壳、地址栏、编辑器 UI 或调试层录进成片。

`layout_profile` 是硬性指令，不是可选建议。未明确提到手机端时，默认 `desktop_video`；明确提到手机端播放、TikTok、竖屏、9:16、short video、mobile playback 时，必须切换 `mobile_video`；只有明确要求纯网页演示 / 不需要视频化时，才允许 `web_only`。

---

## 2. 规范归并后的职责边界

| 文档 | 新定位 | 什么时候读 |
|---|---|---|
| `WORKFLOW.md` | 统一主流程、阶段门、交付物、验收顺序；同时收口 `VIDEO_PROFILE_SPEC.md` 的输出档位硬规则 | 每个项目开始时先读 |
| `WorkReadme.md` | 用户调用入口、原文边界、落盘规则 | 用户通过 `@WorkReadme + 原文` 发起任务时先读 |
| `web-presentation-core/SKILL.md` | Agent 执行入口，约束脚手架和章节开发方式 | 用 Codex / Agent 执行时读 |
| `web-presentation-core/references/SCRIPT-STYLE.md` | 文章转口播稿规范 | 写 `script.md` 前读 |
| `web-presentation-core/references/OUTLINE-FORMAT.md` | `outline.md` 格式与边界 | 写 outline 前读 |
| `web-presentation-core/references/CHAPTER-CRAFT.md` | 章节实现、step 驱动、视觉演示规范 | 开发每章前读 |
| `web-presentation-core/references/THEMES.md` | 主题 token 契约、选题、换肤规则 | 选主题 / 改主题时读 |
| `ANIMATION_DUBBING_SPEC.md` | 配音、字幕同步、录屏、视频验收扩展规范 | 目标产物包含配音视频时读 |

> 重要：`ANIMATION_DUBBING_SPEC.md` 中的部分路径和命令来自下游动画解说项目，不代表 `web-presentation-core` 当前包已经内置这些脚本。它现在作为“视频化扩展规范”使用，落地时需要目标项目具备对应实现。

---

## 3. 端到端工作流

### 全局 Agent 协作协议

任何会进入写作、outline、章节实现、字幕/配音或录屏验收的任务，都先执行这条协议。它优先于单个阶段里的快捷路径。

> **多 Agent 是本工作流的核心阶段门，不是可选优化。** 只要用户要求“按本工作流开始制作 / 修复 / 验收 / 交付”，就视为已经要求执行多 Agent 协作；不得因为用户没有单独写“使用多 Agent”而省略。若当前运行环境、宿主工具策略或权限确实阻止启动 subagent / reviewer，主 Agent 必须在进入实现或交付前明确报告阻塞，并请求用户处理；不得把“严格自检”当作等价替代。

1. **先摸清上下文**：主 Agent 必须先读 `WORKFLOW.md`，再按任务类型读取 `web-presentation-core/SKILL.md`、对应 reference、当前 `article.md` / `script.md` / `outline.md`、主题 `theme.json`、现有章节代码和可用脚本。没有读到这些上下文，不得直接开写或改代码。
2. **主 Agent 保持总控**：主 Agent 负责拆任务、确定文件边界、整合结果、运行验证、修复问题和最终汇报；不得把全局判断完全交给子 Agent。
3. **必须拆给多个 Agent**：第 1 章必须由主 Agent 做成风格 anchor；第 2~N 章必须按章节、脚本/outline、字幕/碰撞、配音/时间轴等互不重叠的范围拆给 subagent。每个 subagent 的 prompt 必须包含输入文件、目标输出、只允许修改的路径、必读 reference、主题信息、验收清单和“不要回退他人修改”的约束。只有单章、小修或无法形成并行写集时，也必须至少启动一个独立 reviewer agent 做隔离验收。
4. **写作和实现都要有隔离验收**：`script.md`、`outline.md`、每章实现、字幕/碰撞、配音/录屏修复完成后，必须另起独立 reviewer agent 做只读复核；reviewer 不可用、启动失败或连续超时时，本轮 Gate 不通过，不能以主 Agent 自检替代。
5. **检查 Agent 只检查不修改**：验收 prompt 必须明确“不要编辑文件”，并要求输出 PASS / FAIL、证据、涉及文件、失败项和建议修复方式。
6. **主 Agent 按失败项修复后再交付**：拿到 reviewer 结论后，主 Agent 必须先修复 fail 项并重新运行必要验证；不得把未修复的检查报告直接当成交付结果。
7. **验收要有证据**：最终汇报至少说明读了哪些关键上下文、哪些 Agent 负责了什么、改了哪些文件、运行了哪些命令/浏览器检查、剩余风险是什么。

---

### Phase 0 - 输入确认与产物模式选择

**目标**：先确定要做的不是“页面集合”，而是一条明确的叙事产物。

输入可以是：

- 原始文章 / 报告 / 课程材料
- 用户直接粘贴的一整篇文章
- 已有口播稿
- 产品演示脚本
- 会议 talk / 培训内容
- 用户只给主题时，由 Agent 先补出内容大纲

#### WorkReadme 入口约定

`WorkReadme` 是用户侧的调用包装，不是文章正文。

- 如果 `WorkReadme` 内声明的是 `mode: full_pipeline`、`dubbing: required` 或等价描述，则默认输出模式必须是“完整配音视频 + 点击驱动网页演示”，不能只做网页演示后提前结束。
- Markdown 链接形式的 `[WorkReadme.md](...)` 与 `@WorkReadme` 视为同一入口。
- 当用户使用 `@WorkReadme + 原文` 发起任务时，`@WorkReadme`、说明文字和任务要求都视为指令，不得写入文章文件。
- 只有 `ARTICLE START` / `ARTICLE END` 之间的内容算作原文。
- 如果用户没有提供明确边界，Agent 要保守处理，只保存能确认属于正文的部分，并在汇报中说明边界。
- 这个包装不会改变 `WORKFLOW.md` 的阶段门，只是让直接贴文章的入口更稳定。

#### 用户直接发送文章的入口流程

当用户在对话里直接发来一整篇文章，并表达“开始制作 / 按工作流处理 / 做成动画 / 做成演示”等意图时，不要先要求用户手动保存文件。主 Agent 必须先把文章落盘，再继续执行本工作流。

执行规则：

1. 先确认根目录存在 `Airtical/`。该目录名沿用当前仓库拼写，不要擅自改成 `Article/`。
2. 扫描 `Airtical/*.md` 中纯数字文件名，取最大编号加 1，保存为 `Airtical/<next-number>.md`；例如当前已有 `1.md`、`2.md`、`3.md`，下一篇保存为 `Airtical/4.md`。
3. 保存内容必须是用户提供的文章正文，使用 UTF-8，不要改写、压缩、翻译或添加 Agent 说明。若用户消息里同时包含操作指令和文章正文，尽量只保存文章正文；边界不清时，先保守保存用户标记为文章的部分，并在汇报中说明。
4. 不覆盖已有 `Airtical/<n>.md`。若编号冲突，重新扫描目录并使用新的下一个编号。
5. 保存完成后，把该文件视为本轮 `article.md` 的源内容，直接进入 Phase 1。后续若创建独立动画项目，`sourceArticle` 指向这个 `Airtical/<n>.md`；需要内容包时，再在 `article-animations/<project-id>/article.md` 中保留副本或项目化版本。
6. 如果用户没有指定输出模式，默认按点击驱动网页演示启动，但布局必须按“可视频化字幕安全画布”创建；是否追加配音、字幕、时间轴和录屏，在 Checkpoint A 再明确。不要因为缺少标题、主题或配音参数而阻塞文章落盘和脚本改写，也不要因为暂未配音就退回全屏 PPT 式 `1920 x 1080` 布局。
7. 只要用户明确提到手机端播放，后续所有章节、脚手架、录制与验收都必须按 `mobile_video` 执行，不能再回退成 `desktop_video`。

必须确认 5 件事：

| 项 | 说明 |
|---|---|
| 目标观众 | 给谁看，信息密度和语气由此决定 |
| 输出模式 | 点击驱动网页演示 / 配音视频 / 两者都要；必须同时明确 `layout_profile`：`desktop_video` / `mobile_video` / `web_only` |
| 布局档位 | `desktop_video` 默认 16:9；`mobile_video` 必须 9:16 且只录画布；`web_only` 仅纯网页演示 |
| 主语言 | `script.md` 默认保持原文主语言，不主动翻译 |
| 时长体量 | 估算章节数、step 数、是否需要拆集；配音视频默认必须控制在 2-3 分钟（120-180 秒） |
| 素材约束 | 是否有品牌图、真实截图、数据表、禁用素材 |

**产出**：

```text
article.md        # 推荐保留原始内容
project-brief.md  # 可选：目标、观众、输出模式、约束
```

**上下文预读要求**：

- 若仓库已存在 `article.md`、`script.md`、`outline.md` 或 `presentation/`，先读现状并判断是新建、续作还是修复。
- 若用户只给截图或浏览器问题，先定位对应章节、step、组件和已有自检脚本，再决定是否需要改布局、缩放或碰撞避让。

---

### Phase 1 - 内容改写：`article.md` -> `script.md`

**目标**：把书面内容改成能自然说出来的口播稿，同时保留关键事实和论证链。

执行规范：

- 按 `SCRIPT-STYLE.md` 改写。
- 信息保留度默认不低于 60%。
- 每个完整想法用 `---` 分隔。
- `---` 后续会成为 outline step 的主要切分依据。
- 不把 `script.md` 写成摘要；它是“换说法”，不是“删内容”。

**硬性自检**：

- 关键数字、案例、限定条件没有丢。
- 开头有钩子，但没有假共情、自我标榜和 AI 模板腔。
- 句子适合念出来。
- 过长原文不能强行压缩到 2-3 分钟导致信息失真；要先拆集、缩小范围或重写脚本。

**产出**：

```text
script.md
```

---

### Phase 2 - 结构规划：`script.md` + `article.md` -> `outline.md`

**目标**：把口播节奏转成开发计划，但不提前写具体动画实现。

执行规范：

- 按 `OUTLINE-FORMAT.md` 写。
- 每章 3-8 steps，信息密集章节可到 10 steps。
- 每章必须有信息池，信息池回到 `article.md` 抽数字、例子、来源、限制条件。
- step 行只写屏幕内容，不写 CSS、keyframe、duration、easing。
- outline 末尾列素材清单，标记已就位 / 待提供。

**产出**：

```text
outline.md
assets/           # 可选：真实素材、截图、数据源
```

---

### Checkpoint A - 五项对齐

在进入开发前，必须一次性对齐：

| 对齐项 | 决策 |
|---|---|
| script | 口播节奏是否成立 |
| outline | 章节和 step 是否能支撑叙事 |
| theme | 从 `themes/*/theme.json` 里选一个主题 |
| assets | 哪些素材已有，哪些需要 placeholder 或生成 |
| development mode | 多 Agent 执行方案：第 1 章 anchor + 第 2~N 章 worker 分工 + 独立 reviewer 验收；full_pipeline 时为必选项 |

如果目标包含配音视频，再额外确认：

| 对齐项 | 决策 |
|---|---|
| voice | TTS 提供商、音色、语速、是否逐句合成；正式配音默认按正常 AI 配音语速的 1.3 倍执行（MiniMax `speed = 1.3`） |
| captions | 是否显示字幕、字幕样式、是否导出 VTT；单条字幕 cue 可见文本不得超过 30 个字/字符 |
| duration | 配音视频总时长必须控制在 2-3 分钟（120-180 秒），超出需拆集或重写脚本 |
| recording | 是否用浏览器录屏输出 WebM |

> 当入口来自 `WorkReadme` 且任务模式为 `full_pipeline` 时，`voice`、`captions`、`duration`、`recording` 都不是“再确认一下”的选项，而是必须实现的目标；若 subagent / reviewer 或 MiniMax TTS 不可用，应在这里直接判定阻塞。

> 配音提供商硬性要求：本仓库的正式配音交付必须使用 MiniMax TTS API，且默认语速为正常 AI 配音语速的 1.3 倍（MiniMax `speed = 1.3`，除非用户明确覆盖）。不得使用 Windows System.Speech、浏览器 SpeechSynthesis、系统自带语音、本地离线 TTS 或其它非 MiniMax 服务作为最终 narration 音频来源。所谓“离线重建”只允许复用已经由 MiniMax/API 生成并保存在本地的原始 cue 音频，用于重建 WAV、MP3、VTT、timeline；它不是生成新配音的替代路径。

---

### Phase 3 - 脚手架与主题接入

**目标**：创建一个默认可视频化的 Vite + React + TS 演示项目，并接入选定主题。

PowerShell：

```powershell
.\web-presentation-core\scripts\scaffold.ps1 -Target .\presentation -Theme newsroom
.\web-presentation-core\scripts\scaffold.ps1 -ListThemes
```

Bash：

```bash
bash web-presentation-core/scripts/scaffold.sh ./presentation --theme=newsroom
bash web-presentation-core/scripts/scaffold.sh --list-themes
```

生成项目后：

```bash
cd presentation
npm run dev
```

**布局默认值**：
- 新建 `article-animations/<project-id>` 或用户直接贴文章生成的演示项目，默认必须使用 `2560 x 1300 + 140` 字幕安全画布，即使用户没有说明要配音。
- `StageConfig` 推荐值：`layoutProfile = "desktop_video"`、`width = 2560`、`height = 1300`、`fit = "contain"`、`captionReserve = 140`、`subtitleSafeBottom = 110`、`subtitleFontSize = 45`、`stagePadX = 140`、`stagePadY = 86`。`mobile_video` 必须改为 `layoutProfile = "mobile_video"`、`width = 1080`、`height = 1920`、居中 `3:4` `contentWindow`。
- 只有用户明确要求“纯网页演示 / 不需要视频化 / 不需要字幕预留”，才允许使用旧的 `1920 x 1080` 全舞台布局，并必须在交付说明中写明这是显式例外。

**主题规则**：

- 整个演示只使用一个主题。
- 颜色和字体家族必须来自 token。
- 章节 CSS 不硬编码 hex / rgb / 颜色名 / 字体名。
- 换主题只覆盖 `presentation/src/styles/tokens.css`。

**产出**：

```text
presentation/
  .theme
  src/styles/tokens.css
  src/chapters/01-example/
```

---

### Phase 4 - 章节开发

**目标**：逐章把 outline 变成点击驱动的 16:9 视觉演示。

执行规范：

- 每章开工前读 `CHAPTER-CRAFT.md`。
- 每章一个独立目录。
- 每章包含 `.tsx`、`.css`、`steps.ts`。
- `steps.ts` 数组长度是该章 step 数的唯一真相源。
- 全局 `step` 决定当前画面，不用局部定时器假装 step。
- 清单、流程、对比项必须逐步揭示，一项通常对应一个 step。
- 每章至少有 1-2 处 CSS / SVG / Canvas / JS 视觉演示。

推荐章节结构：

```text
presentation/src/chapters/
  01-coldopen/
    Coldopen.tsx
    Coldopen.css
    steps.ts
  02-core-idea/
    CoreIdea.tsx
    CoreIdea.css
    steps.ts
```

注册章节：

```text
presentation/src/registry/chapters.ts
```

章节结构变更后：

```text
presentation/src/hooks/useStepper.ts
```

需要 bump `STORAGE_KEY`，避免浏览器 localStorage 中的旧 step 游标落到不存在的位置。

---

### Phase 5 - 交互、节奏与同步

网页演示路径和视频路径在这一阶段分流。

#### 5.1 点击驱动网页演示

节奏来源：

- `script.md` 的 `---`
- `outline.md` 的 step 切分
- 每章 `steps.ts` 的实际长度

验收重点：

- 点击舞台空白处 / `ArrowRight` / `Space` 能推进。
- `ArrowLeft` / `Backspace` 能后退。
- `Home` / `End` 能跳到首尾。
- 数字键能跳章节。
- 底部 hover 进度条可用但不打扰主画面。

#### 5.2 配音视频扩展

如果目标是配音视频，进入 `ANIMATION_DUBBING_SPEC.md` 的专项流程：

- 从 `script.md` / storyboard 生成 narration。
- 在当前 `presentation/` 实现中，新项目必须先生成 `presentation/scripts/<project-id>-cues.json`，再运行 `npm run generate:dubbing -- --project <project-id> --speed 1.3`；缺 cue 文件不得宣称配音流程已开始。
- 正式配音必须调用 MiniMax TTS API；没有可用 API Key、额度或 MiniMax 服务不可用时，配音任务视为阻塞，不得改用本地 SAPI / 系统语音 / 浏览器语音合成兜底交付。
- 正式配音默认语速必须是正常 AI 配音语速的 1.3 倍；`timeline.json`、`narration.titles`、`tts-task.json` 应记录 `speed = 1.3`。
- 逐句 TTS 优先，整段 TTS 仅用于快速原型。
- 生成字幕 cue / VTT / timeline。
- 单条字幕 cue 的可见文本不得超过 30 个字/字符；超过时必须先拆 cue 或改写 narration，不得靠缩小字号、拉宽字幕条或降低可读性硬塞。
- 正式配音视频总时长必须控制在 2-3 分钟（120-180 秒）；内容超出时先拆集、缩小范围或重写脚本，不得静默生成超时成片。
- 字幕 cue 与视觉触发保持一致。
- 录屏输出优先使用浏览器 `getDisplayMedia` + `MediaRecorder`。

配音生成与修复约束：

- 先诊断再重跑：必须先比对源文本、TTS 原始分段音频、后处理 WAV、VTT、timeline，再判断是 API 读断、文本过期、编码问题，还是后处理裁剪问题。
- 修复音频后处理时，优先复用已存在的原始 TTS 分段音频；不得因为只改 FFmpeg / 对齐逻辑就重新提交 TTS 任务。
- 后处理不得把句中停顿当成句尾静音裁掉；`silenceremove` 类滤镜只允许保守去除开头静音，尾部裁剪必须有时长损失保护。
- 必须提供离线重建路径，例如 `--rebuild-local` / `align-existing`：只允许读取既有 MiniMax 原始分段音频并重建 WAV、MP3、VTT、timeline，不读取 API Key、不提交/轮询/下载 TTS 任务。离线重建不得调用任何非 MiniMax 本地 TTS 来补齐缺失 cue。
- 每次重建后必须用 `ffprobe` 或等效工具比对原始分段音频与归一化音频；任一 cue 损失超过 1 秒且超过原始时长 25% 时，视为失败。
- 生成物必须按 UTF-8 读取验证中文正常；PowerShell 控制台乱码不能直接当作文件乱码结论。

同步原则：

- narration 文本变更后，旧音频、字幕、timeline 一律视为过期。
- 场景时长、字幕 cue、timeline 三者必须一致。
- 字幕 cue 文本、音频总时长和视频总时长必须同时满足本流程限制；任一不满足，回到脚本 / cue 切分阶段。
- 关键数字、转折词、风险词、结论词要有对应视觉响应。
- 录制时隐藏控制 UI，但保留动画画面和字幕。

#### 5.3 字幕 / 浮层碰撞避让优化流程

凡是改动字幕、底部控制栏、章节目录、悬浮面板、卡片位置或舞台缩放，都必须把它当作“布局碰撞问题”处理，而不是只改一个 CSS 偏移量。

执行顺序：

1. **先量化再修复**：先用浏览器检查或专用脚本记录遮挡点，再决定布局策略。当前项目若存在 `presentation/scripts/selfcheck-subtitle-overlap.mjs`，优先运行它；没有脚本时，先补一个可复现的 Playwright / DOMRect 自检，而不是凭截图猜。
2. **禁止单点上移作为最终方案**：字幕、底部栏或某个卡片被上移后，可能继续撞到其它组件。任何“避开 A”都必须同时验证“没有撞到 B、没有越界、没有遮挡主内容”。
3. **显式参与碰撞系统**：需要动态避让的组件必须显式标记，例如 `data-collision-item="true"` 或兼容的 `data-avoid-caption="true"`，并提供稳定 id、优先级、避让模式、可移动方向、最大位移、最小缩放等约束。不要让页面上所有 DOM 节点无差别自动移动。
4. **约束优先于自由漂移**：字幕安全区、底部 hover 控制区、舞台边界、组件之间的最小间距必须先定义清楚；求解时只通过确定性的 `transform` / CSS 变量调整，如 `--collision-x`、`--collision-y`、`--collision-scale`。
5. **底部 hover 区不得挤压主画面**：章节目录和播放器可以在鼠标到底部时显示，但它们不能触发无约束的内容重排。若它们会与字幕或内容交叠，必须进入同一套碰撞检测与验收。
6. **稳定性优先于复杂求解**：不要继续堆更复杂的 solver 来掩盖抖动。先保证同一 cue 内布局结果稳定；求解时不得出现 reset -> measure -> apply -> reset 的循环，也不得让 CSS `transition: transform` 反复插值 collision 变量。
7. **分层 transform**：章节入场动画和 collision 位移不要抢同一个 `transform`。优先使用外层 wrapper 承担 collision transform、内层组件承担原本动画；如果必须在同一元素上合成 transform，collision 变量必须瞬时落位，不能被 transform transition 动画化。
8. **减少参与层级**：同一视觉结构不要同时标记父容器、列表容器、列表项三层参与 collision。除非有明确建模和验收证据，否则只选择一个逻辑层级参与，例如只移动整列或只移动整个 checklist。
9. **真实播放验收**：静态跳帧脚本只能证明局部 DOMRect 状态，不能代替播放体验。涉及字幕、动态避让、音频 cue、入场动画或底部控制区时，必须实际运行网页并播放检查；能自动化时，用 Playwright / CDP 从头播放并采样 transform / rect。
10. **输出证据**：自检报告至少包含 viewport、检查的 step 数、字幕遮挡数、组件互撞数、越界数、未解决碰撞数，以及播放稳定性结论。存在任一未解决项或播放中可见抖动时，不得声称布局已修复。

推荐命令：

```bash
cd presentation
node scripts/selfcheck-subtitle-overlap.mjs
node scripts/selfcheck-playback-jitter.mjs  # 若项目已有该脚本，且本次涉及动态避让 / 字幕 / cue 播放体验
```

#### 5.4 舞台 / 字幕安全区画布

新建文章动画默认按视频化产物设计：即使用户没有说明要配音，也必须在 2560 x 1440 录制画布中给底部字幕留空间，使用“项目级固定舞台 + 虚拟画布缩放”。不要把默认 1920 x 1080 假设散落到章节、碰撞脚本或缩放 hook 里。
`mobile_video` 是单独的竖屏产物，不得用桌面端逻辑直接压缩替代。其画布为 `9:16`，核心内容必须落在居中的 `3:4` 内容区，外圈只做背景版使用；录制时只允许采集画布区域，不得把浏览器壳、地址栏、编辑器 UI 或调试层录进成片。

执行规则：

1. 舞台和字幕预留区一起作为虚拟画布参与缩放。推荐配置示例：`stageWidth = 2560`、`stageHeight = 1300`、`captionReserve = 140`，虚拟画布正好是 `2560 x 1440`。
2. 缩放公式必须使用完整虚拟高度：`scale = min(viewportWidth / stageWidth, viewportHeight / (stageHeight + captionReserve))`。
3. 禁止先扣固定 CSS 像素再缩放，例如 `viewportHeight - 140`。这会在浏览器 100% 缩放、设备预览或较小窗口里把舞台过度压小，露出左右/底部外壳背景。
4. `.stage-fitter` 的高度包含字幕区：`(stageHeight + captionReserve) * scale`；`.stage-frame` 的高度只包含演示舞台：`stageHeight * scale`。
5. 字幕层放在舞台外的预留带中，显示高度为 `captionReserve * scale`；章节内底部总结条仍必须留在 `.stage-frame` 内，通过 `--subtitle-safe-bottom` 等变量避让字幕区。
6. 碰撞检测、越界检测和 DOMRect 自检必须读取真实的 `.stage-frame[data-stage-width][data-stage-height]`，不得硬编码 1920 x 1080。
7. 脚手架必须暴露项目级 `StageConfig`，至少支持 `layoutProfile`、`width`、`height`、`fit`、`captionReserve`、`subtitleSafeBottom`、`subtitleFontSize`、`stagePadX`、`stagePadY`、`contentWindow`。新建文章动画和本仓库工作流默认项目必须使用 `desktop_video = 2560 x 1300 + 140`；`1920 x 1080` 只允许用于显式声明不视频化的纯网页演示或内部 demo。
8. `mobile_video` 的 `StageConfig` 必须显式定义 `layoutProfile = "mobile_video"`、`width = 1080`、`height = 1920`，并提供居中的 `3:4` `contentWindow`；外圈只做背景版和平台 UI 规避，不得承载核心信息。
9. 字幕字号不得写死在章节中；由舞台配置写入 `--subtitle-font-size`。字幕安全视频项目统一采用原高清字幕规格的 2/3；以既有 `subtitleFontSize = 68` 为基准时取 `subtitleFontSize = 45`（45.33 四舍五入）。不得通过放大或进一步缩小字幕字号来弥补过长 cue。
10. 播放器、字幕开关、录制按钮和章节进度条属于页面 UI shell；它们必须在 `.stage-frame` 外以 fixed/hover 方式呈现，录制时隐藏控制 UI，但字幕层保留在底部预留区。`mobile_video` 时，页面 shell 不得进入录制画面，录制边界只允许覆盖画布本体。
11. 验收必须覆盖目标画布和 100% 浏览器预览：例如 `desktop_video` 在 `2560 x 1440` 视口下，舞台为 `2560 x 1300`，底部字幕预留为 `140`；`mobile_video` 则必须验证 `9:16` 画布、居中 `3:4` 内容窗，以及只录画布区域的录制结果。缩放窗口下也必须无横向 gutter、无页面滚动、字幕区不压缩舞台内容。

---

### Phase 6 - 验证与修复

每一轮开发都按“先自检，再汇报”的顺序执行。

**独立 reviewer 验收要求**：

- 验收 Agent 必须和实现 Agent 隔离，默认只读。
- 验收 prompt 必须包含：项目路径、目标 URL 或启动命令、受影响文件、对应 checklist、期望证据、禁止改文件、输出格式。
- 主 Agent 必须根据验收结果修复 fail 项；修复后重新运行构建、脚本或浏览器 DOMRect / 播放检查。
- 如果 reviewer 无法启动或超时，本轮验收视为未通过；主 Agent 必须报告阻塞原因并等待用户或运行环境处理，不得用主 Agent 自检替代 reviewer 结论。

**内容验收**：

- `script.md` 信息保留度达标。
- `outline.md` 没写具体动画实现。
- 每章信息池能支撑画面信息密度。

**视觉验收**：

- 每一步只有一个主 idea。
- 字号、留白、层级远看清楚。
- 没有页眉页脚式 chrome。
- 画面不是把讲稿贴上屏幕。
- 章节之间视觉有变化，但主题保持一致。

**字幕 / 浮层碰撞验收**：

- 字幕不得遮挡正在讲解的语义内容，也不得被底部控制栏、章节目录或其它浮层遮挡。
- 标记为 `data-collision-item="true"` / `data-avoid-caption="true"` 的组件之间不得互相重叠。
- 动态避让后的组件不得越出当前项目配置的舞台边界；有 `data-stage-width` / `data-stage-height` 时以真实舞台尺寸为准。
- 避让动作必须稳定，播放、seek、hover 底部区域时不能出现明显抖动或位置跳变。
- 不能只相信 `passed: true` 的静态脚本；必须实际打开网页，正常播放一遍或使用真实播放采样脚本覆盖全片，肉眼/截图确认字幕和页面元素稳定。
- 同一 cue 内每个 collision item 的 transform 最多允许一次稳定变化；出现 reset -> shift -> reset、持续微调、来回晃动或测量中间态驱动下一轮求解，均视为未通过。
- 自检报告中的 `subtitleCollisionCount`、`componentCollisionCount`、`outOfBoundsCount`、`unresolvedCount` 必须为 0；若脚本只有旧版摘要，也必须说明剩余遮挡数量为 0。

**工程验收**：

```bash
npx tsc --noEmit
```

必须通过。

**配音视频扩展验收**：

- MP3 播放正常。
- 原始分段音频与归一化音频时长差异在安全范围内；不存在大段裁断。
- `timeline.json` / `narration.mp3` / `narration.wav` 总时长必须在 120-180 秒之间。
- `timeline.json` 总时长与最终 `narration.mp3` / `narration.wav` 时长差异可解释，通常应小于 0.2 秒。
- `storyboard.vtt`、`narration.titles`、`timeline.json` 的 cue 数一致，并且 UTF-8 中文正常。
- `timeline.json`、`narration.titles`、`tts-task.json` 记录 MiniMax `speed = 1.3`，除非用户明确覆盖。
- 每条字幕 cue 的可见文本不超过 30 个字/字符。
- 字幕安全视频的 `subtitleFontSize` 符合 2/3 规范；以原 68 为基准时应为 45。
- 字幕和关键动画触发在目标时间点附近。
- seek 后音画回到同一时间点。
- 录制 WebM 中控制栏不可见。
- 录制 WebM 中音画同步偏差可接受。
- 修复完成后，必须把复核提示词交给独立 Agent 或隔离 reviewer 检查；复核提示词必须包含命令、期望证据和禁止改文件的约束。

---

### Phase 7 - 交付

网页演示交付物：

```text
article.md
script.md
outline.md
presentation/
```

配音视频扩展交付物：

```text
public/generated/<project-id>/narration.mp3
public/generated/<project-id>/storyboard.vtt
public/generated/<project-id>/timeline.json
public/generated/<project-id>/timeline.csv
<project-id>.webm
```

交付说明至少包含：

- 使用的主题 id。
- 总章节数和总 steps。
- 已完成的验证命令。
- 若有未提供素材，说明 placeholder 位置。
- 若有视频输出，说明录制方式和文件名。

---

## 4. 阶段门清单

### Gate 1 - Script Gate

- [ ] 保留原文主语言。
- [ ] 信息保留度不低于 60%，或已说明为何需要拆集 / 延长。
- [ ] 每个完整想法用 `---` 分隔。
- [ ] 没有明显 AI 腔、假共情、自我加权和万能模板。
- [ ] 念出来不别扭。

### Gate 2 - Outline Gate

- [ ] 每章 3-8 steps，特殊信息密集章有明确理由。
- [ ] 每章有至少 3 条信息池。
- [ ] step 行只写屏幕内容，不写动画实现。
- [ ] 素材清单完整。
- [ ] script / outline / theme 没有明显冲突。

### Gate 3 - Theme Gate

- [ ] 已选择一个主题 id。
- [ ] 主题气质匹配内容语气。
- [ ] 没有计划在章节中切换主题。
- [ ] 需要新主题时，按 `THEMES.md` 复制并修改主题目录。

### Gate 4 - Chapter Gate

- [ ] 每章独立目录和 CSS 前缀。
- [ ] 每章有 `steps.ts`。
- [ ] `steps.ts` 长度等于实际 step 数。
- [ ] 每章至少 1-2 处视觉演示。
- [ ] 颜色和字体家族全部走 token。
- [ ] 若改动字幕、底部 hover 区、浮层或卡片布局，已完成字幕 / 浮层碰撞自检。
- [ ] `npx tsc --noEmit` 通过。

### Gate 5 - Video Gate（可选）

- [ ] narration / subtitles / timeline 使用同一版文本。
- [ ] 新生成配音由 MiniMax TTS API 完成；`tts-task.json` / `timeline.json` 的 provider、mode 或日志能证明音频来源为 MiniMax。
- [ ] `tts-task.json` / `timeline.json` / `narration.titles` 记录 MiniMax `speed = 1.3`，除非用户明确覆盖。
- [ ] 未使用 Windows System.Speech、浏览器 SpeechSynthesis、系统自带语音、本地离线 TTS 或其它非 MiniMax 服务作为最终 narration 音频来源。
- [ ] 若只改后处理或对齐逻辑，使用离线重建路径，未重新提交 TTS API 任务。
- [ ] 原始 cue 音频与处理后 cue 音频逐段比对，无异常裁短。
- [ ] timeline / narration 总时长在 120-180 秒之间。
- [ ] timeline 总时长与最终音频时长差异小于 0.2 秒，或已说明原因。
- [ ] VTT / titles / timeline cue 数一致，UTF-8 中文正常。
- [ ] 每条字幕 cue 可见文本不超过 30 个字/字符。
- [ ] 字幕安全视频的 `subtitleFontSize` 按原高清字幕规格的 2/3 设置；以原 68 为基准时取 45。
- [ ] 关键字幕 cue 有视觉触发。
- [ ] 字幕、底部控制栏、章节目录和演示组件无互相遮挡；动态避让无未解决碰撞。
- [ ] 录制时 UI 控制栏隐藏。
- [ ] 输出 WebM 能正常播放。
- [ ] 独立 Agent / reviewer 已按测试提示词完成只读复核；若无法复核，本 Gate 不通过。
- [ ] API Key 未进入源码或任务日志。

### Gate 6 - Agent Handoff Gate

- [ ] 主 Agent 已列出本轮读取的关键上下文文件。
- [ ] 已使用 subagent / reviewer，并说明每个 Agent 的职责、输入、输出和允许修改范围。
- [ ] 第 1 章作为风格 anchor 时由主 Agent 完成并已验收。
- [ ] 第 2~N 章由 subagent / worker 开发时，每章只修改自己的章节目录、`steps.ts`、必要 registry 或明确授权的共享文件。
- [ ] 独立 reviewer / 检查 Agent 的 prompt 已包含只读约束和 PASS / FAIL 输出要求。
- [ ] 主 Agent 已按检查失败项修复，并重新运行必要验证。
- [ ] 最终汇报包含验证证据和剩余风险。
- [ ] 若运行环境阻止启动多 Agent，已在实现或交付前报告阻塞；未用单 Agent 自检冒充通过。

---

## 5. 更新规范时的维护规则

以后新增或修改规范时，按这个顺序维护：

1. 先更新 `WORKFLOW.md`：说明它属于哪个 Phase / Gate。
2. 再更新专项文档：写具体规则和细节。
3. 如果影响 Agent 执行顺序，同步更新 `web-presentation-core/SKILL.md`。
4. 如果影响用户入口，同步更新 `README.zh-CN.md` / `README.md`。
5. 如果影响脚手架产物，同步更新 `templates/` 和 `scripts/`。

规范不能只散落在某个参考文件里。凡是会改变执行顺序、验收门槛或交付物的内容，都必须回填到本工作流。

---

## 6. 非可违反规则

- 固定舞台：章节内容按当前项目配置的固定舞台尺寸创作；新建文章动画默认是 `2560 x 1300 + 140` 字幕安全画布。`1920 x 1080` 是显式纯网页演示 / 内部 demo 的例外，不得作为文章动画默认值。
- 全局 step：章节是 `step` 的纯函数。
- 一步一意：一个 step 只讲一个主要视觉 idea。
- 逐步揭示：清单、流程、对比不得一次全展示。
- 视觉演示：每章必须有动态或结构性视觉表达。
- 主题 token：章节不硬编码颜色和字体家族。
- 章节隔离：每章独立文件夹、独立 CSS 前缀。
- Step 真相源：`steps.ts` 长度必须等于实际 step 数。
- 内容不造假：缺素材就标 placeholder，不编假截图、假 logo、假数据。
- 多 Agent 协作：写作、outline、章节实现、字幕/碰撞、配音/录屏和交付验收必须包含 subagent / reviewer 隔离环节；不得因为用户未再次说明“使用多 Agent”而省略。
- 视频扩展中，浏览器录屏是首选视频输出路径；不要把无头渲染管线混入主流程。
- 正式配音必须使用 MiniMax TTS API；没有 API Key、额度、网络或 MiniMax 服务可用性时，必须报告阻塞，不得用本地系统语音或其它 TTS 替代交付。
- WorkReadme / full_pipeline 的正式配音默认必须按 MiniMax `speed = 1.3` 生成，除非用户明确覆盖。
- 配音修复中，后处理逻辑变更必须优先离线重建和逐段时长比对；不得用重新提交 TTS 掩盖裁剪、对齐或编码问题。
- 配音视频总时长必须控制在 2-3 分钟（120-180 秒）；内容过长时拆集、缩小范围或重写脚本，不得交付超时成片。
- 单条字幕 cue 可见文本不得超过 30 个字/字符；过长字幕必须拆 cue 或改写，不得靠字号、遮罩或透明度规避。
- 字幕安全视频的字幕字号必须按原高清字幕规格的 2/3 设置；以原 `subtitleFontSize = 68` 为基准时取 `45`。
- 字幕和底部浮层不得靠单点上移、固定遮罩或隐藏内容来“看起来修好”；必须验证字幕、所有参与避让组件、舞台边界三者之间都没有碰撞。
- 动态避让只能作用于显式标记的组件，并受优先级、最大位移、最小缩放和可移动方向约束；不得让整页元素无约束漂移。

---

## 7. 最短执行路径

如果只是做一个标准网页演示，最短路径是：

```text
1. 先读 WORKFLOW.md + web-presentation-core/SKILL.md + 当前 article/script/outline/代码现状
2. 准备 article.md；如果用户直接贴来整篇文章，先保存为 Airtical/<next-number>.md，并将其作为本轮源文章
3. 按 SCRIPT-STYLE.md 写 script.md，并交给独立 reviewer 验收
4. 按 OUTLINE-FORMAT.md 写 outline.md，并交给独立 reviewer 验收
5. 选主题
6. scaffold presentation
7. 主 Agent 完成第 1 章 anchor 并验收
8. 拆给 subagent 实现第 2~N 章；若只有单章，也必须使用 reviewer 做隔离验收
9. npx tsc --noEmit
10. npm run dev 检查交互、画面和越界
11. 交给独立 reviewer 只读复核，主 Agent 修复 fail 项后交付；reviewer 未完成则不得交付
```

如果还要配音视频，在网页演示章节实现后追加：

```text
12. 按 ANIMATION_DUBBING_SPEC.md 生成 TTS / subtitles / timeline，MiniMax 默认使用 `speed = 1.3`
13. 比对原始 cue 音频、处理后 cue 音频、VTT、timeline
14. 检查字幕和动画触发同步
15. 浏览器录屏输出 WebM
16. 按 Video Gate + Agent Handoff Gate 验收，并交给独立 Agent / reviewer 只读复核
```
