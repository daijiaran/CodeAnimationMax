# Video Profile Spec

本文件是输出档位的硬性总规范。若与其他文档冲突，以本文件和 `WORKFLOW.md` 为准。

## 1. 输出档位

- `desktop_video`：默认档位。未明确说明手机端时，一律按当前工作流执行。
- `mobile_video`：仅当用户明确提到手机端播放、TikTok、竖屏、9:16、short video、mobile playback 时启用。
- `web_only`：仅当用户明确要求纯网页演示、不需要视频化时启用。

## 2. 硬性路由

- 不能把模糊意图自动猜成 `mobile_video`。
- 不能先按桌面端做完，再事后压缩成手机端。
- 不能在未明确说明手机端时擅自切换为竖屏。
- 不能把浏览器壳、编辑器壳、调试壳当成手机视频的一部分。

## 3. `desktop_video`

- 沿用当前工作流的桌面端规范。
- 未显式要求移动端时，默认继续使用当前视频化画布与字幕安全规则。

## 4. `mobile_video`

- 画布必须是 `9:16`。
- 默认画布建议使用 `1080 x 1920`。
- `StageConfig` 必须显式写入 `layoutProfile = "mobile_video"`、`width = 1080`、`height = 1920` 和居中的 `3:4` `contentWindow`。
- 核心内容只允许放在居中的 `3:4` 区域。
- `3:4` 区域外只允许作为背景、装饰、过渡层使用。
- 关键内容包括标题、正文、图表、主视觉、字幕、按钮、结论、提示。
- 关键内容必须保持居中，不得贴边，不得压到外圈背景带。
- 不能把桌面端的横向并排布局直接缩窄后塞进竖屏。
- 不能依赖 hover 作为主要交互。
- 不能把平台 UI 遮挡当成可接受结果；必须主动把关键内容收进中心区域。

## 5. 录制边界

- `desktop_video` 继续按当前工作流的录制规范执行。
- `mobile_video` 只允许录制画布区域，成片边界必须与画布边界一致。
- 浏览器标签栏、地址栏、页面 shell、编辑器 UI、调试层、非画布背景一律不得进入最终成片。
- 如果当前录制路径不能只采集画布区域，`mobile_video` 任务视为阻塞，不得交付。

## 6. 必须联动修改的文档

- `WORKFLOW.md`
- `WorkReadme.md`
- `web-presentation-core/SKILL.md`
- `web-presentation-core/references/CHAPTER-CRAFT.md`
- `web-presentation-core/references/OUTLINE-FORMAT.md`
- `ANIMATION_DUBBING_SPEC.md`
