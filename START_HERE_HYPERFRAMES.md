# HyperFrames 一条路使用入口

当前工程已经改成“文章 -> MiniMax 配音字幕 -> HyperFrames 动画工程 -> 点击渲染导出”的主路径。

## 你以后给 Agent 的指令

```text
使用当前工程的 video-core / HyperFrames 工作流，把下面这篇文章做成演示动画视频。

projectId: <英文短横线项目名>
theme: bold-signal
layout: mobile_video
要求：
- 保留原 CodeAnimationMax 的主题风格、分镜节奏、数据板、字幕规范和风险提示质感
- 用 MiniMax 生成最终配音，语速 1.3
- 每条字幕不超过 30 个可见字符
- 最终产物放到 hyperframes/<projectId>/
- 完成后告诉我 HyperFrames 预览地址和渲染命令

文章：
---
<粘贴文章>
---
```

## Agent 应该执行的工程路径

1. 建项目壳：

```powershell
node tools/start-hyperframes-article-project.mjs --project <projectId> --theme bold-signal --layout mobile_video --article-file <article.md>
```

2. 写作与分镜：

```text
content/<projectId>/article.md
content/<projectId>/script.md
content/<projectId>/outline.md
content/<projectId>/cues.json
```

3. 生成配音、字幕时间线和 HyperFrames 工程：

```powershell
node tools/run-hyperframes-pipeline.mjs --project <projectId> --theme bold-signal
```

4. 预览与渲染：

```powershell
cd hyperframes/<projectId>
npx hyperframes lint
npx hyperframes validate
npx hyperframes inspect
npx hyperframes preview --port 3017
npx hyperframes render --output <projectId>.mp4 --quality high
```

预览地址通常是：

```text
http://localhost:3017/#project/<projectId>
```

## 哪些旧文件暂时不要删

- `presentation/scripts/generate-minimax-dubbing.mjs`：新流水线仍复用它，保证原来的 MiniMax 音色、语速、字幕时间线。
- `web-presentation-core/themes/`：直到确认 `video-core/themes/` 完全成为唯一主题库前，不删除。
- `presentation/src/article-animations/`：迁移旧案例时仍可作为视觉参考。

## 哪些旧文件以后可以删

等所有项目都有 HyperFrames 版本后，可以逐步移除旧录屏链路：

```text
presentation/scripts/crop-recording-to-stage.mjs
presentation/scripts/selfcheck-subtitle-overlap.mjs
presentation/scripts/selfcheck-playback-jitter.mjs
presentation/src/lib/recordingCrop.ts
presentation/src/lib/canvasStageCapture.ts
presentation/output/
presentation/dist/
presentation/vite*.log
```
