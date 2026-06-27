# Animation & Dubbing Pipeline Spec

> 综合规范文档 v1.1 — 为 `article-to-animated-explainer` 项目定义完整的动画制作、配音合成、录屏输出规范。
> 由 `animation-design-director` 和 `article-animated-explainer` 两个 Skill 合并优化而成。
>
> 当前仓库说明：本文件在 `Code-Animation-Max` 中作为“配音视频扩展规范”保留。主流程请先读 `WORKFLOW.md`；当目标产物需要 TTS、字幕、时间轴或浏览器录屏时，再引用本文的专项规则。本文中的部分路径、命令和源码位置来自下游 `article-to-animated-explainer` 项目，不代表 `web-presentation-core` 当前包已经内置对应实现。

---

## 目录

1. [项目概览](#一项目概览)
2. [完整工作流](#二完整工作流)
3. [配音流水线 (TTS / Dubbing Pipeline)](#三配音流水线)
4. [录屏录制规范 (Screen Recording Spec)](#四录屏录制规范)
5. [动画设计规范 (Animation Design)](#五动画设计规范)
6. [字幕-动画联动系统](#六字幕-动画联动系统)
7. [场景转场系统](#七场景转场系统)
8. [动画联动 Hook 规范](#八动画联动-hook-规范)
9. [时间同步架构](#九时间同步架构)
10. [素材原创原则](#十素材原创原则)
11. [输出产物规范](#十一输出产物规范)
12. [验收测试清单](#十二验收测试清单)
13. [代码地图](#十三代码地图)

---

## 一、项目概览

### 1.1 技术栈

| 层级 | 技术 |
|------|------|
| 前端框架 | Vite + React 19 + TypeScript |
| 动画引擎 | Framer Motion + GSAP |
| TTS 引擎 | MiniMax 异步长文本语音合成 API |
| 音频处理 | FFmpeg / ffprobe |
| 视频录制 | `getDisplayMedia` + `MediaRecorder` (WebM VP9) |
| 录屏驱动 | `AudioContext.createMediaElementSource` |

> 硬性约束：正式配音音频只能由 MiniMax TTS API 生成。Windows System.Speech、浏览器 SpeechSynthesis、操作系统自带语音、本地离线 TTS 或其它非 MiniMax 服务不得作为最终 narration 音频来源。MiniMax API Key、额度、网络或服务不可用时，配音任务必须标记为阻塞，而不是切换到本地语音兜底。

### 1.2 核心能力

- 将中文文章转为全屏动画解说视频
- 自动生成 storyboard / 字幕 / VTT / 时间轴
- MiniMax TTS 配音（逐句合成 / 整段合成双模式）
- 基于关键词精确联动的字幕-动画同步
- 浏览器录屏输出 .webm 视频（唯一视频输出路径）

---

## 二、完整工作流

### 2.1 端到端流程

```bash
# Step 1: 复制文章到 data/
node -e "..."  # 将根目录待处理文章复制为 data/current-article.txt

# Step 2: 生成 storyboard / 字幕 / VTT / 时间轴
npm run generate -- --input data/current-article.txt --project demo

# Step 3: 生成 TTS 配音
npm run tts -- --project demo

# Step 4: 启动开发服务器
npm run dev

# Step 5: 浏览器打开 http://127.0.0.1:5173，检查动画
# Step 6: 点击 "录制" 按钮，生成 .webm 视频
```

### 2.2 常用命令速查

| 命令 | 用途 |
|------|------|
| `npm run generate -- --input <file> --project <id>` | 生成新 storyboard |
| `npm run tts -- --project <id>` | 逐句合成配音（默认） |
| `npm run tts -- --project <id> --whole` | 整段合成配音（旧版兼容） |
| `npm run tts -- --project <id> --concurrency 8` | 自定义并发数合成 |
| `npm run align -- --project <id>` | 离线重新对齐时间轴（不调用 API） |
| `npm run dev` | 启动 Vite 开发服务器 |
| `npm run build` | 生产构建 |
| `npm run studio` | 启动 Studio 服务器 |

### 2.3 非可违反规则

1. 浏览器录屏是**唯一**视频输出方式（不得重新添加 CDP/FFmpeg 无头渲染管线）
2. 音频/字幕时间轴对齐后，若 narration 文本变更，旧 MP3/titles 视为过期
3. 口播不得被硬编码压缩到任意固定短时长（如 48 秒）而牺牲内容；正式配音视频按 120-180 秒范围规划
4. 三类时间数据必须保持一致：scene durations、subtitle cues/VTT、timeline.json/csv
5. 原创素材比例须 ≥ 50%
6. API Key 不得写入源代码或提交到版本控制
7. 新生成正式配音必须调用 MiniMax TTS API；不得使用任何非 MiniMax 本地 TTS 兜底交付
8. 只修改音频后处理、拼接或对齐逻辑时，必须优先使用本地离线重建既有 MiniMax cue 音频，不得重新提交 TTS 任务
9. 音频静音裁剪必须保守：不得把句中停顿当作尾部静音裁掉
10. 字幕是正式视频层，不是临时调试文本；不得遮挡正在讲解的主要视觉元素
11. 不能用“把字幕或卡片整体上移”作为最终遮挡修复；任何移动都必须同时验证字幕、组件、底部控制栏和舞台边界
12. 动态避让只能作用于显式标记的组件，并必须有优先级、最大位移、最小缩放、可移动方向和未解决状态
13. 单条字幕 cue 的可见文本不得超过 30 个字/字符；超过时必须拆 cue 或改写 narration
14. 字幕安全视频的字幕字号必须使用原高清字幕规格的 2/3；以既有 `subtitleFontSize = 68` 为基准时取 `45`
15. 正式配音视频总时长必须控制在 2 到 3 分钟（120-180 秒）；超出时拆集、缩小范围或重写脚本

---

## 三、配音流水线

### 3.1 TTS 引擎配置

| 配置项 | 值 |
|--------|-----|
| 语音提供商 | MiniMax |
| 创建任务端点 | `POST https://api.minimaxi.com/v1/t2a_async_v2` |
| 查询任务端点 | `GET https://api.minimaxi.com/v1/query/t2a_async_query_v2` |
| 文件下载端点 | `GET https://api.minimaxi.com/v1/files/retrieve` |
| 默认音色 | `audiobook_male_1` |
| 默认语速 | 正常 AI 配音语速的 1.3 倍（MiniMax `speed = 1.3`） |
| 音频格式 | MP3, 32000Hz, 128kbps, 双声道 |
| 轮询超时 | 最多 60 次（约 120s），单次 HTTP 请求 60s |
| HTTP 重试 | 3 次，间隔递增 800/1600/2400ms |

MiniMax 是本规范唯一允许的正式 TTS 提供商，正式配音默认语速必须为 MiniMax `speed = 1.3`，除非用户明确覆盖。任何遗留本地语音脚本不得作为正式配音入口；如保留入口，默认必须失败并指向 MiniMax API 流程，不能写入 `public/generated/<id>/narration.*`、`timeline.json`、`tts-task.json` 作为交付产物。

### 3.2 两种合成模式

| 维度 | 逐句合成（默认） | 整段合成（`--whole`） |
|------|----------------|----------------------|
| 提交方式 | 每句独立提交 TTS 任务 | 全文一次性提交 |
| 并发控制 | 默认 5，可配置 `--concurrency` | 无 |
| 拼接方式 | FFmpeg 保守去开头静音 + 明确 pause / concat | 直接下载 |
| 字幕对齐精度 | 高（每句有独立时间戳） | 低（按比例估算） |
| 推荐场景 | 追求精准同步 | 快速原型 |

### 3.3 逐句合成流水线

```
storyboard.narration
  → sentenceSplitter.ts (按 。！？!? 拆分)
  → SentenceTtsTask[] (逐句任务)
  → createSentenceTtsTask() 并发提交 (默认并发 5)
  → MiniMax TTS API 逐句合成
  → 轮询等待全部完成
  → FFmpeg silenceremove (只保守去开头静音)
  → 对比原始分段音频与处理后音频时长
  → FFmpeg concat / pause track 拼接
  → narration.mp3
  → 更新 storyboard 时间轴
```

### 3.3.1 静音裁剪与离线重建规范

1. `silenceremove` 不得使用激进尾部裁剪参数，例如 `stop_periods=1:stop_duration=0.06`。TTS 在逗号、句号和语气停顿处经常产生短静音，这类停顿必须保留。
2. 允许保守去除开头静音，例如：

```bash
silenceremove=start_periods=1:start_duration=0.02:start_threshold=-45dB
```

3. 如果确实需要尾部裁剪，必须先证明不会误伤句中停顿，并加入自动保护：处理后音频相对原始分段音频损失超过 1 秒且超过 25% 时必须失败。
4. 任何只涉及 FFmpeg、拼接、字幕对齐、timeline 写入的修复，必须走离线重建路径：

```bash
npm run generate:dubbing -- --rebuild-local
```

或项目等效命令。该路径只能读取已有 `.tmp/.../cue-*.minimax.mp3` / 原始 MiniMax TTS 文件，重建 WAV、MP3、VTT、timeline；不得读取 API Key，不得提交、轮询或下载新的 TTS 任务，也不得调用本地系统语音补齐缺失 cue。
5. 运行离线重建时，日志必须能明确区分本地重建与 API 合成。例如应出现 `Rebuilding local outputs from existing cue audio files`，且不应出现 `Submitting` / `Polling` / `Downloading`。
6. 重建后必须逐段比对：

```text
source cue mp3 duration
normalized cue wav duration
lost seconds
lost ratio
```

任一 cue 命中 `lost > 1s && lost/source > 25%`，不得交付。

### 3.4 整段合成流水线

```
storyboard.narration (全文拼接)
  → createTtsTask() 提交
  → 轮询等待 → 获取 file_id
  → retrieveFile() 下载音频
  → 解压 tar → 提取 MP3 + .titles
  → alignStoryboardToTtsTitles() 对齐
  → 更新 storyboard/VTT/timeline
```

### 3.5 API Key 管理

- 查找优先级：`MINIMAX_API_KEY` 环境变量 → `.minimax-key` 文件
- Key 文件路径：`f:\Code-Animation\article-to-animated-explainer\.minimax-key`
- 脚本自动从 key 文件读取，不写入 tts-task.json
- 正式配音任务无法读取有效 API Key 时必须失败并报告阻塞，不得降级为本地 TTS
- 离线重建命令不得读取 API Key；如果只改后处理却触发 API Key 读取，视为流程错误

### 3.6 关键文件

| 文件 | 职责 |
|------|------|
| `src/lib/minimaxTts.ts` | TTS 客户端：创建任务、查询、下载、payload 构建 |
| `scripts/synthesize-voice.ts` | 合成主脚本：逐句/整段双模式编排 |
| `scripts/studio-server.ts` | Studio HTTP API：任务队列管理 |
| `src/lib/sentenceSplitter.ts` | 句子拆分 + 动画触发标注 |
| `src/lib/narrationGenerator.ts` | 口播文案生成 |
| `src/lib/timelineAligner.ts` | 时间轴对齐（3 种策略） |
| `src/lib/syncVerifier.ts` | 同步校验器 |
| `src/lib/vtt.ts` | WebVTT 导出 |

### 3.7 字幕长度、字号与总时长硬约束

1. 单条 subtitle cue / VTT cue 的可见文本不得超过 30 个字/字符。中文按单个汉字计，英文、数字和标点按屏幕可见字符计；空格不单独计入，但不能用空格、硬换行或宽字幕条绕过限制。不要把超过 30 个字/字符的长句硬塞进一个 cue。
2. 超过 30 个字/字符的口播必须在生成 TTS 前拆句、拆 cue 或改写 narration；不得通过缩小字号、拉宽字幕条、降低透明度或遮罩来绕过。
3. 字幕字号由项目级 `StageConfig.subtitleFontSize` / `--subtitle-font-size` 控制。字幕安全视频使用原高清字幕规格的 2/3；以既有 `68` 为基准时取 `45`（45.33 四舍五入）。章节内不得写死字幕字号。
4. 正式配音视频总时长必须控制在 2 到 3 分钟（120-180 秒）。若内容无法容纳，先拆集、缩小范围或重写脚本；不得静默生成超时成片。
5. `timeline.json`、`narration.mp3` / `narration.wav` 和 `storyboard.vtt` 必须一起通过上述约束；任一不符合，验收失败。

---

## 四、录屏录制规范

### 4.1 录制流水线

| 步骤 | 技术实现 |
|------|----------|
| 1. 用户点击 🔴 "录制" | `startRecording()` 被调用 |
| 2. 选取屏幕 | `desktop_video` 使用当前项目视频安全画布尺寸，本工作流默认录制画布为 `2560 × 1440`（`2560 × 1300` 舞台 + `140` 字幕预留）；`mobile_video` 必须切换为仅采集画布区域，录制边界与 9:16 画布一致 |
| 3. UI 隐藏 | `.is-recording` CSS class → `display: none` (底部栏 + beat overlay)，`cursor: none !important` |
| 4. 自动播放 | `seekTo(0)` + `setPlaying(true)` |
| 5. 音频捕获 | `AudioContext.createMediaElementSource()` → 双路由：`audioCtx.destination`（监听）+ `MediaStreamAudioDestinationNode`（录制流） |
| 6. 流合并 | `new MediaStream([videoTrack, audioTrack])` |
| 7. 编码录制 | `MediaRecorder`，MIME 优先级 `video/webm;codecs=vp9` → `video/webm` |
| 8. 自动停止 | `useEffect` 监听 `recording && !playing && time >= totalDuration` → `stopRecording()` |
| 9. 手动停止 | ■ 停止按钮 → `stopRecording()` |
| 10. 下载 | `Blob` → `URL.createObjectURL()` → `<a>.click()` |

### 4.2 输出规格

| 规格项 | 值 |
|--------|-----|
| 视频容器 | WebM |
| 视频编码 | VP9（首选）/ VP8（回退） |
| 帧率 | 24 fps |
| 分辨率 | `desktop_video` 按当前项目视频安全画布输出，本工作流默认 `2560 × 1440`；`mobile_video` 为 9:16 画布，通常 `1080 × 1920` |
| 音频捕获 | 来自 `<audio>` 元素的配音实时混入 |
| 输出文件名 | `<projectId>.webm` |
| 录制按钮 | `PlayerShell.tsx` 底部栏 🔴 录制 / ■ 停止 |

### 4.3 录制期间 UI 状态

| UI 元素 | 录制时状态 |
|----------|-----------|
| 底部控制栏 (`player-bottom-bar`) | `display: none` |
| 场景缩略图条 | `display: none` |
| 节拍装饰 (`beat-overlay`) | `display: none` |
| 鼠标光标 | `cursor: none !important` |
| 动画画面 (`SceneRenderer`) | 正常渲染 |
| 字幕 (`SubtitleLayer`) | 正常渲染 |

`mobile_video` 录制时，页面 shell、浏览器壳和调试层不得进入录制结果；最终成片边界必须与 9:16 画布一致，只录画布，不录窗体。

### 4.4 录播双轨时间驱动

| 模式 | 时间来源 | 播放速率 | 帧率校准 |
|------|----------|----------|----------|
| 有配音 | `audio.currentTime` | 1x | 无需校准 |
| 无配音 | `requestAnimationFrame` | 1.25x | 每 60 帧 wall-clock 校准 |

### 4.5 关键实现位置

| 功能 | 文件 |
|------|------|
| 完整录播控制 | `src/components/PlayerShell.tsx` |
| 录制 UI 状态管理 | `PlayerShell.tsx` — `recording` state + `.is-recording` CSS |
| 播放时间驱动 | `PlayerShell.tsx` — RAF loop / `onTimeUpdate` |
| 音频就绪门控 | `PlayerShell.tsx` — `audioReady` state + `canplaythrough` |
| CSS 录制样式 | `src/styles.css` — `.player-shell.is-recording` |

---

## 五、动画设计规范

### 5.1 三条核心铁律

1. **每个场景必须有唯一视觉身份** — 相邻场景不允许相同主色、相同布局、相同装饰元素
2. **每个视觉元素必须"说话"** — 禁止纯装饰性元素，每个网格/光点/曲线都能回答"代表什么"
3. **视觉必须与口播字幕精确联动** — 旁白说关键数字/术语时，画面必须有对应的视觉动作响应

### 5.2 构图重心轮换

| 重心 | 适用场景 | 说明 |
|------|---------|------|
| 居中对称 | title, summary | 标题居中，元素环绕 |
| 左重右轻 | key-point（列表/步骤） | 主视觉左 60%，右侧留白 |
| 右重左轻 | data（图表/数字） | 图表右侧，左侧指标面板 |
| 上下三分 | comparison | 上部标题，下部左右两栏 |
| 对角动线 | quote, 风险提示 | 左上→右下视觉流 |
| 全幅沉浸 | title, summary | 元素铺满全屏，用层次分层 |

### 5.3 配色语义映射

| 内容语义 | 推荐色板 | 禁色 |
|---------|---------|------|
| 收益/增长/优势 | emerald + gold + off-white | 大量红色 |
| 风险/亏损/警告 | signal-red + amber + charcoal | 大量绿色 |
| 数据/分析/理性 | cyan + ice-white + midnight | 暖色主导 |
| 流程/系统/结构 | teal + mint + graphite | — |
| 对比/辩论/对立 | warm-gold vs cool-cyan | 单一色相 |
| 总结/洞察/顿悟 | gold + emerald + near-black | 混乱多色 |

### 5.4 背景元素轮换

| 背景元素 | 语义 | 适用场景 |
|---------|------|---------|
| `market-grid` | 金融市场、网络 | 市场结构、ETF |
| `data-rain` | 数据流、信息密度 | 因子、回测 |
| `scan-burst` | 扫描、信号 | 信号生成、策略筛选 |
| `angled-lines` | 动感、突破 | 策略核心、洞察 |
| `matrix-grid` | 分类、矩阵 | 策略类型对比 |
| `quote-pulse` | 警示、引用 | 风险、关键引用 |
| `signal-sweep` | 扫描、过滤 | 流程、管道 |
| `risk-grid` | 风险、脆弱性 | 回撤、极端事件 |
| 无背景（纯色渐变） | 聚焦、留白 | summary 收尾 |

### 5.5 动线方向轮换

| 动线 | 动画表现 | 心理感受 |
|------|---------|---------|
| 水平从左到右 | `x: -30 → 0` | 逻辑推进 |
| 水平从右到左 | `x: 30 → 0` | 回溯、反转 |
| 垂直从上到下 | `y: -30 → 0` | 降临、权威 |
| 垂直从下到上 | `y: 30 → 0` | 升起、累积 |
| 对角线 | `x,y` 同时对向 | 动态、能量 |
| 缩放由小到大 | `scale: 0.8 → 1` | 聚焦、强调 |
| 缩放由大到小 | `scale: 1.2 → 1` | 收纳、总结 |
| 旋转 + 渐入 | `rotate: -5 → 0` | 翻转视角 |

### 5.6 场景类型设计指南

| 场景类型 | 子变体 | 核心要求 |
|---------|--------|---------|
| TitleScene | snap / reveal / assemble / typewriter | 奇数居中，偶数左对齐，入场方式每次不同 |
| KeyPointScene | 侧栏列表 / 卡片阵列 / 焦点扩散 | 口播每提一个要点，对应元素点亮，其余半透明 |
| DataScene | chart-trend / factor-matrix / performance-bridge / number-spotlight / bar-race | 相邻 data 场景必须不同子变体；数字必须"活" |
| ComparisonScene | side-by-side / top-vs-bottom / before-vs-after / pipeline-flow | 对比元素间必须有分隔/对峙视觉语言 |
| QuoteScene | quote-alert / quote-insight / quote-callout | 警示类红系+脉冲，洞察类深色+金光，引用类报纸排版 |
| SummaryScene | — | 与前面场景形成视觉反差：留白、干净、闭环收束 |

### 5.7 反模式（必须避免）

- ❌ 装饰堆砌：每场景最多 2 个背景装饰层
- ❌ 千篇一律：每 2 场景变化一次 kicker 风格
- ❌ 动画前置：所有元素在 0.3s 内一起入场 → 应级联入场
- ❌ 与口播脱节：emphasis 词必须在 narration 中出现
- ❌ 无意义重复：同一动画元素不得连续出现 3 场以上

---

## 六、字幕-动画联动系统

### 6.1 关键词触发动画

| 口播内容 | 视觉效果 | 触发类型 |
|---------|---------|---------|
| 数字（百分比、金额） | 数字滚动 / 脉冲放大 | `number-roll` |
| 对比词（"但"、"然而"） | 画面分裂 / 色彩翻转 | `split` |
| 风险词（"风险"、"亏损"） | 红色闪烁 / 震动 | `shake` |
| 结论词（"所以"、"关键是"） | 画面聚焦 / 边框高亮 | `glow` |
| 列举（"第一"、"第二"） | 列表逐条点亮 | `reveal` |
| emphasis 关键词 | 脉冲放大 | `pulse` |
| 默认交替 | 滑入 / 无特效 | `slide-in` / `none` |

### 6.2 动画触发优先级

在 `sentenceSplitter.ts` 的 `deriveAnimationTrigger()` 中实现：

1. 数字 → `number-roll`
2. 风险词 → `shake`
3. 转折词 → `split`
4. 对比词 → `split`
5. 结论词 → `glow`
6. emphasis 关键词 → `pulse`
7. 首句 → `reveal`
8. 末句 → `glow`
9. 默认 → 交替 `slide-in`/`pulse`/`none`/`reveal`

### 6.3 SubtitleAnimationTrigger 数据结构

```typescript
interface SubtitleAnimationTrigger {
  kind: AnimationTriggerKind;  // pulse | shake | glow | slide-in | number-roll | color-shift | split | reveal | none
  delaySeconds: number;        // 相对 cue.start 的延迟
  durationSeconds: number;     // 动画时长，0=跟随 cue 时长
  matchKeywords: string[];     // 关联关键词
  intensity: number;           // 0~1，动画幅度
}
```

### 6.4 节拍同步规则

- 口播中每 4-6 个中文字符（约 1 秒）为一个"节拍点"
- 每场景至少设计 2-3 个"重拍点"（对应关键数字、转折词）
- 重拍点动画幅度为节拍点的 2-3 倍

### 6.5 字幕安全区与组件碰撞避让

字幕、底部播放器、章节跳转目录和演示卡片都可能占用画面底部区域。修复遮挡时必须采用“先检测、再约束、再验证”的流程。

#### 6.5.1 参与者标记

只有显式标记的组件参与动态避让：

```html
<section
  data-collision-item="true"
  data-collision-id="risk-table"
  data-collision-priority="high"
  data-collision-mode="shift-scale"
  data-collision-directions="up,left,right"
  data-collision-max-shift="180"
  data-collision-min-scale="0.86"
>
</section>
```

兼容旧字段时，可以读取 `data-avoid-caption="true"`、`data-avoid-priority`、`data-avoid-mode`。未标记元素不得被求解器自动移动，避免整页无约束漂移。

#### 6.5.2 求解约束

- 字幕安全区、底部 hover 控制区、舞台边界和组件最小间距必须先定义，再计算组件位移。
- 求解器只能写入稳定的 transform 变量，例如 `--collision-x`、`--collision-y`、`--collision-scale`；不要通过反复改写 `top/left/margin` 造成布局抖动。
- 优先级高的核心演示元素优先保留尺寸；低优先级辅助卡片可以更早缩放或移动。
- 避让后仍然冲突时，必须暴露 `data-collision-unresolved="true"` 或等效调试状态，并在报告里计数。
- hover 显示的播放器和章节目录不能触发主内容无约束 reflow；如果会占用画面空间，必须纳入同一套安全区和碰撞检测。
- 求解器不得在播放中反复 reset collision 变量再重新 apply，避免 `transition: transform` 插值导致页面元素来回晃动。测量前若必须清零变量，必须临时禁用 transition，并在同一求解周期内恢复到稳定结果。
- collision transform 应与章节原入场动画分层：优先外层 wrapper 承担 collision，内层组件承担原动画。不得让同一元素的原动画和 collision 变量互相覆盖或反复插值。
- 同一视觉组只选择一个逻辑层级参与 collision，避免父容器、列表容器、列表项同时 transform 造成叠加位移。
- 同一 cue / step / caption / viewport 内应缓存稳定结果；不要因为 class mutation、入场动画中间态或 MutationObserver 噪声反复重算。

#### 6.5.3 反模式

- 只把字幕 `bottom` 增大，然后不检查它是否覆盖卡片。
- 只把某个卡片上移，然后不检查它是否撞到上方标题、图表或其它卡片。
- 为了过检查而隐藏字幕、降低字幕透明度、把字幕放到画面外。
- 让所有 DOM 节点自动参与避让，导致不同 step 之间布局跳动。
- 只看当前截图，不遍历全片的 scene / step / cue。
- 只相信静态脚本的 `passed: true`，没有真实播放网页、没有肉眼检查字幕和页面元素稳定性。
- 父子元素三层同时标记为 collision item，导致视觉位移叠加。
- 用 transform transition 平滑 collision 变量，结果在 cue 内持续微调或 reset -> shift -> reset。

---

## 七、场景转场系统

### 7.1 转场效果类型

| 效果 | 适用场景 | 视觉表现 |
|------|---------|---------|
| `fade` | summary 收尾 | 径向渐变淡入淡出 |
| `slide-left/right` | key-point 轮换 | 水平滑动 + 光晕扫过 |
| `slide-up/down` | title / data | 垂直滑动 |
| `glitch` | 数据→对比 | RGB 错位 + 扫描线 + 噪点 |
| `wipe-right` | data 展开 | 擦除效果 + 边缘发光 |
| `zoom-in` | quote 聚焦 | 径向虚化 + 光环比 |
| `none` | 首场景 | 无转场 |

### 7.2 转场规则

- 相邻场景不使用相同转场
- 根据目标场景 kind 和序号轮换
- 转场时长 0.35~0.6 秒
- 转场覆盖层 `pointer-events: none`
- 转场期间当前场景继续渲染
- 录制模式下转场效果同样渲染

### 7.3 关键文件

| 文件 | 职责 |
|------|------|
| `src/lib/sceneTransitions.ts` | 转场选择逻辑 + 叙事触发检测 |
| `src/components/SceneTransitionOverlay.tsx` | Framer Motion 转场视觉效果 |
| `src/styles.css` | 转场视觉样式 |

---

## 八、动画联动 Hook 规范

所有 Hook 位于 `src/lib/animationHooks.ts`：

| Hook | 返回值 | 用途 |
|------|--------|------|
| `useKeywordTrigger(localTime, subtitles, keywords)` | `string \| null` | 当前字幕是否包含关键词 |
| `useActiveCueIndex(localTime, subtitles)` | `number` | 当前活跃字幕 cue 索引 |
| `useKeywordWindow(localTime, subtitles, keywords)` | `boolean` | 是否在关键词触发时间窗口 |
| `useSyncReady(localTime)` | `{ ready, compensatedTime, driftMs }` | 场景 mount 就绪 + 50ms 缓冲防闪白 |
| `useActiveAnimationTrigger(localTime, subtitles)` | `{ trigger, cue, progress }` | 当前 cue 的动画触发配置和进度 |
| `useSceneAnimationTimeline(subtitles)` | `Array<{cue, trigger}>` | 场景所有动画触发 cue 列表 |
| `useFrameAnimationEffect(localTime, subtitles)` | `{ shakeX, pulseScale, glowShadow, hueRotate, saturation, splitOffset, ... }` | 帧级动画效果计算值 |
| `useUpcomingTriggers(localTime, subtitles, lookaheadSeconds)` | `SubtitleCue[]` | 未来 N 秒内即将触发的动画 cue |

### 场景组件使用模式

```typescript
const { ready, compensatedTime } = useSyncReady(localTime);
const activeCueIdx = useActiveCueIndex(compensatedTime, scene.subtitles);
const riskTrigger = useKeywordTrigger(compensatedTime, scene.subtitles, ["风险", "亏损"]);
const { shakeX, pulseScale, glowShadow } = useFrameAnimationEffect(compensatedTime, scene.subtitles);
```

---

## 九、时间同步架构

### 9.1 同步策略

```
PlayerShell
├─ <audio> element ──→ onTimeUpdate (~250ms) ──→ setTime()
├─ canplaythrough ──→ audioReady = true (门控)
├─ rafFallback ──→ requestAnimationFrame 驱动 (无声模式)
│
├─ SyncProvider Context
│   ├─ time: number
│   ├─ audioReady: boolean
│   ├─ driftMs: number
│   ├─ sceneIndex: number
│   └─ nextSceneIndex: number
│
├─ SceneRenderer (当前场)
├─ SubtitleLayer (字幕同步)
└─ ScenePreload (下一场 hidden)
```

### 9.2 同步关键机制

| 机制 | 实现 |
|------|------|
| 音频就绪门控 | `canplaythrough` 前锁定播放，显示 loading overlay |
| 双轨时间驱动 | 有音频用 `audio.currentTime`，无音频用 RAF；禁止混用 |
| 时间更新抑制 | `onTimeUpdate` 仅当时间差 ≥ 40ms 才更新 state |
| 场景预渲染 | 当前场前后各 1 场以 `display:none` mount，防闪白 |
| RAF 时钟校准 | 无声模式每 60 帧 wall-clock 校准，修正累积误差 |
| seek 同步锁 | seek 时设 `isSeeking` true → 忽略 onTimeUpdate → 120ms 后释放 |

### 9.3 同步时机矩阵

| 时机 | 动作 | 容错 |
|------|------|------|
| 页面加载 | 显示 loading overlay，等 canplaythrough | 3s 超时降级 |
| 用户播放 | 检查 audioReady | `audio.play().catch()` 捕获 autoplay 限制 |
| 拖动进度条 | seekTo() 同步设置 `audio.currentTime` 和 `time` | isSeeking 锁 |
| 场景切换 | `localTime = time - sceneStart`，clamp 到 0 | 预渲染下一场 |
| 录制模式 | 确保 audio.play() 在 recorder.start() 之前 | `requestAnimationFrame` 等待 2 帧 |

### 9.4 同步验收指标

| 指标 | 目标值 |
|------|--------|
| 音频就绪延迟 | ≤ 3 秒 |
| 视音同步偏差 | ≤ 80ms（2 帧 @25fps） |
| 场景切换闪白 | 0 帧 |
| seek 响应 | ≤ 150ms |
| 首帧渲染 | ≤ 500ms |

---

## 十、素材原创原则

### 10.1 核心铁律

**每次内容创作，现成素材使用比例 ≤ 50%，Agent 原创素材比例 ≥ 50%。**

### 10.2 素材分类判定

| 类别 | 定义 | 上限 |
|------|------|------|
| 现成素材 | 从模板/蓝图中直接复用，未经实质性修改 | ≤ 50% |
| Agent 原创 | 基于文章内容全新生成，或有实质性语义级修改 | ≥ 50% |

### 10.3 原创素材资产库

```
assets/original/
├── projects/<project-id>/
│   ├── storyboard.json
│   ├── narration.txt
│   ├── scenes/<scene-id>.json
│   ├── transitions/transition-map.json
│   └── meta.json
├── css/original-animations.css
├── templates/original-scene-blueprints.json
└── registry.json
```

### 10.4 判定标准

```
□ 口播文案（narration）：改写/新写比例 ≥ 50%
□ 场景 visual spec：新设计 ≥ 50%
□ 背景装饰元素：新组合/新 CSS ≥ 50%
□ emphasis 关键词：与文章内容精准匹配 ≥ 50%
□ 转场效果组合：不得全部使用相同序列
□ 整体统计：全部素材中原创比例 ≥ 50%
```

---

## 十一、输出产物规范

### 11.1 生成文件清单

| 产物 | 位置 | 格式 | 说明 |
|------|------|------|------|
| storyboard | `data/projects/<id>/storyboard.json` | JSON | 源 storyboard（含原创 visual spec） |
| storyboard (public) | `public/generated/<id>/storyboard.json` | JSON | 公开发布版 |
| 配音音频 | `public/generated/<id>/narration.mp3` | MP3 | 合成的完整配音 |
| TTS 标题数据 | `public/generated/<id>/narration.titles` | JSON | MiniMax 返回的逐句时间戳 |
| 同步字幕 | `public/generated/<id>/storyboard.vtt` | WebVTT | 标准字幕文件 |
| 时间线 (JSON) | `public/generated/<id>/timeline.json` | JSON | 全时间轴数据 |
| 时间线 (CSV) | `public/generated/<id>/timeline.csv` | CSV | 全时间轴表格 |
| 合成任务日志 | `data/projects/<id>/tts-task.json` | JSON | TTS 合成过程记录 |
| 录制视频 | `<projectId>.webm` | WebM | 浏览器录屏输出 |

### 11.2 data 目录结构

```
data/
├── current-article.txt           # 当前文章（临时的）
├── sample-article.txt            # 示例文章
└── projects/<project-id>/
    ├── storyboard.json           # 源 storyboard
    └── tts-task.json             # TTS 任务日志
```

### 11.3 输出约束

- `timeline.json`、`timeline.csv`、`narration.mp3` / `narration.wav` 的总时长必须落在 120-180 秒之间。
- `storyboard.vtt`、`narration.titles`、`timeline.json` 中每条字幕 cue 的可见文本必须不超过 30 个字/字符。
- 字幕安全视频必须在项目级舞台配置中使用 2/3 字号规范；以原高清字幕 `subtitleFontSize = 68` 为基准时，输出配置应为 `45`。

---

## 十二、验收测试清单

### 12.1 配音验收

```
□ 逐句合成模式：npm run tts --project demo 顺利完成
□ 新生成正式配音必须调用 MiniMax TTS API，任务日志能看到提交、轮询和下载证据
□ 正式配音默认按正常 AI 配音语速的 1.3 倍生成；timeline.json / narration.titles / tts-task.json 记录 speed = 1.3
□ 交付产物不得来自 Windows System.Speech、浏览器 SpeechSynthesis、系统自带语音、本地离线 TTS 或其它非 MiniMax 服务
□ 生成的 narration.mp3 存在且播放正常
□ 每句字幕都有 animationTrigger 字段且不为 undefined
□ 整段合成模式 --whole 仍正常工作
□ 合成失败时有清晰的错误提示
□ 只改后处理/对齐逻辑时，使用离线重建既有 MiniMax cue 音频，且日志未出现提交/轮询/下载 TTS 任务
□ 原始分段音频与归一化音频逐段比对，无 cue 损失超过 1 秒且超过 25%
□ timeline / narration 总时长在 120-180 秒之间
□ timeline 总时长与 narration.mp3 / narration.wav 时长差异小于 0.2 秒，或有明确可接受原因
□ storyboard.vtt / narration.titles / timeline.json cue 数一致
□ 每条字幕 cue 可见文本不超过 30 个字/字符
□ 生成文件按 UTF-8 读取时中文正常；不要把 PowerShell 控制台乱码误判成文件乱码
□ API Key 未泄露到 tts-task.json
```

### 12.2 同步验收

```
□ canplaythrough 前播放按钮 disabled + 显示"加载中…"
□ 音频就绪后 loading overlay 在 300ms 内平滑消失
□ 每个 emphasis 词的视觉高亮在对应 cue start ± 80ms 内
□ 场景切换边界无空白帧
□ 拖动进度条后 150ms 内画面更新
□ seekTo 后音频和画面在同一时间点
□ 录制 .webm 中音频与画面同步（偏差 ≤ 2 帧）
□ summary 场结束后播放自动停止
□ 重播按钮按下后回到 0 重新播放同步
```

### 12.3 动画多样性验收

```
□ 相邻场景主色不同（palette 字段检查）
□ 相邻场景构图重心轮换（左/中/右/对角）
□ 每个场景背景装饰有语义理由
□ 每个场景至少 1 个重拍动画与口播关键词对齐
□ emphasis 数组词均在 narration 中出现
□ 没有 3 个以上场景使用同一视觉元素
□ 首尾场景有视觉呼应
□ 场景间情绪节奏有变化
```

### 12.4 构建验收

```
□ npm run build 无 TypeScript 错误
□ 无声模式（无 narration.mp3）下播放正常
□ 有音频模式下播放同步
□ 场景缩略图点击跳转正常
```

### 12.5 字幕遮挡与碰撞验收

当项目包含字幕、底部控制栏、hover 章节目录或动态避让组件时，必须额外完成该验收。

```
□ 字幕无序号背景等非必要遮罩，且正文清晰可读
□ 字幕安全视频的字号按原高清字幕规格的 2/3 设置；以原 68 为基准时为 45
□ 单条字幕 cue 可见文本不超过 30 个字/字符
□ 字幕没有遮挡当前 step 的语义内容
□ 底部播放器 / 章节目录 hover 显示时，没有遮挡字幕或主演示元素
□ 标记为 data-collision-item="true" / data-avoid-caption="true" 的组件互相不重叠
□ 动态避让后的组件未越出当前 `layout_profile` 对应的舞台边界
□ `desktop_video` 按当前桌面端视频安全画布验收；`mobile_video` 按 9:16 画布验收，所有关键内容都在居中 3:4 内容窗内
□ `mobile_video` 录制结果只包含画布区域，不包含页面 shell、浏览器壳、地址栏、编辑器 UI 或调试层
□ seek、播放、hover 底部区域时，避让 transform 无明显抖动
□ 实际运行网页并正常播放一遍，肉眼检查第 1-5 章或所有受影响章节：字幕出现时内容稳定避让，避让后不压住其它内容
□ 同一 cue 内每个 collision item 的 transform 最多稳定变化一次；没有 reset -> shift -> reset 循环、持续微调或来回晃动
□ 打开 ?collisionDebug=1 检查参与元素边框合理；同一视觉组没有父容器、列表容器、列表项多层重复参与
□ 自检报告中 subtitleCollisionCount / componentCollisionCount / outOfBoundsCount / unresolvedCount 均为 0
□ 项目存在 scripts/selfcheck-subtitle-overlap.mjs 时，已运行并保存报告
□ 项目存在 scripts/selfcheck-playback-jitter.mjs 时，已运行并确认真实播放或时间推进采样中动态避让稳定
□ 涉及字幕 / 碰撞 / 动态避让但项目缺少脚本时，已补 DOMRect / browser 自检并保存证据
```

推荐命令：

```bash
cd presentation
node scripts/selfcheck-subtitle-overlap.mjs
node scripts/selfcheck-playback-jitter.mjs
```

### 12.6 独立复核提示词规范

配音修复完成后，必须准备并实际交给独立 Agent / reviewer 执行一段只读复核提示词。提示词应包含：

```text
1. 工作目录和不得修改文件的约束
2. 本次修复意图，但不要求 reviewer 盲信结论
3. 必跑命令：MiniMax API 合成或既有 MiniMax cue 的离线重建、时长比对、build；lint 可选并需区分既有问题
4. 必查证据：新配音是否调用 MiniMax API、是否存在非 MiniMax 本地 TTS 兜底、cue 数、总时长、音频时长差、最大单段损失、UTF-8 中文
5. 输出格式：PASS/FAIL、关键数字、残余风险
```

复核未通过时，不得交付；复核无法执行、启动失败或连续超时时，本 Gate 阻塞。主 Agent 可以补充同等级自检证据用于定位问题，但不得用它替代独立 reviewer，也不得宣称交付完成。

---

## 十三、代码地图

### 13.1 源码结构

```text
article-to-animated-explainer/
├── src/
│   ├── App.tsx                          # 入口：全屏播放器布局
│   ├── components/
│   │   ├── PlayerShell.tsx              # 播放 + 录制控制器
│   │   ├── SceneRenderer.tsx            # 场景渲染路由
│   │   ├── SubtitleLayer.tsx            # 字幕层渲染
│   │   ├── AnimationEffectLayer.tsx     # 动画效果层
│   │   ├── SceneTransitionOverlay.tsx   # 转场覆盖层
│   │   ├── ArticleInput.tsx             # 文章输入
│   │   ├── TimelineControls.tsx         # 时间轴控件
│   │   ├── RenderActions.tsx            # 渲染操作面板
│   │   └── scenes/
│   │       ├── TitleScene.tsx
│   │       ├── KeyPointScene.tsx
│   │       ├── DataScene.tsx
│   │       ├── QuoteScene.tsx
│   │       ├── ComparisonScene.tsx
│   │       └── SummaryScene.tsx
│   ├── lib/
│   │   ├── minimaxTts.ts               # MiniMax TTS 客户端
│   │   ├── sentenceSplitter.ts         # 句子拆分 + 动画触发标注
│   │   ├── subtitleGenerator.ts        # 字幕生成器
│   │   ├── timelineAligner.ts          # 时间轴对齐引擎
│   │   ├── narrationGenerator.ts       # 口播生成器
│   │   ├── storyboardGenerator.ts      # Storyboard 生成器
│   │   ├── articleAnalyzer.ts          # 文章分析器
│   │   ├── animationHooks.ts           # 动画联动 Hooks
│   │   ├── sceneTransitions.ts         # 场景转场逻辑
│   │   ├── syncVerifier.ts             # 同步校验器
│   │   ├── vtt.ts                      # WebVTT 导出
│   │   └── fileStore.ts                # 文件存储
│   ├── types/
│   │   └── storyboard.ts               # 类型定义
│   └── styles.css                      # 全局样式 + 录制样式
├── scripts/
│   ├── synthesize-voice.ts             # TTS 合成主脚本
│   ├── generate-project.ts             # 项目生成脚本
│   ├── align-existing-timeline.ts      # 离线对齐脚本
│   └── studio-server.ts                # Studio HTTP API
├── data/
│   ├── current-article.txt
│   └── projects/<id>/
│       ├── storyboard.json
│       └── tts-task.json
├── public/
│   └── generated/<id>/
│       ├── narration.mp3
│       ├── narration.titles
│       ├── storyboard.json
│       ├── storyboard.vtt
│       ├── timeline.json
│       └── timeline.csv
├── assets/
│   └── original/                       # 原创素材资产库
│       ├── registry.json
│       └── projects/<id>/
└── package.json
```

### 13.2 项目级 Skill 文件

| 文件 | 定位 |
|------|------|
| `ANIMATION_DUBBING_SPEC.md`（本文档） | 综合规范，供人和 Agent 查阅 |
| `.trae/skills/animation-dubbing-pipeline/SKILL.md` | Agent Skill，开发时调用 |
| `TECHNICAL_HANDOFF.md` | 项目技术交接文档（维护中） |

---

*本文档合并自 `animation-design-director/SKILL.md`、`article-animated-explainer/SKILL.md` 及 `TECHNICAL_HANDOFF.md`，并对表格结构做了优化。*
