# Agent Entry: Article To HyperFrames Video

Use this file when the user wants one instruction plus one article to become a complete demo animation with subtitles, MiniMax narration, and a HyperFrames render surface.

## User Instruction Template

```text
请使用当前工程的 video-core 工作流，把下面这篇文章做成 HyperFrames 演示动画视频。

要求：
- projectId: <use-kebab-case-id>
- theme: bold-signal
- layout: mobile_video
- narration: MiniMax, speed 1.3
- subtitles: 每条不超过 30 个可见字符
- 保留原 CodeAnimationMax 的主题风格、分镜节奏、数据板、强调动画和风险提示质感
- 最终让我只需要打开 HyperFrames 预览并点击渲染导出

文章：
---
<paste article here>
---
```

## Agent Execution Path

1. Save the article:

```powershell
node tools/start-hyperframes-article-project.mjs --project <project-id> --theme <theme-id> --layout mobile_video --article-file <article-file>
```

If the article was pasted into the chat, write it to `content/<project-id>/article.md` through the project start script or create the file directly, then keep the same directory contract.

2. Produce the writing files:

```text
content/<project-id>/script.md
content/<project-id>/outline.md
content/<project-id>/cues.json
```

`cues.json` is the handoff contract to MiniMax and HyperFrames. Required cue shape:

```json
{
  "chapter": 0,
  "step": 0,
  "title": "Scene title",
  "text": "Subtitle/narration cue",
  "animationTrigger": {
    "kind": "reveal",
    "intensity": 0.7
  }
}
```

3. Run the project pipeline:

```powershell
node tools/run-hyperframes-pipeline.mjs --project <project-id> --theme <theme-id>
```

This validates cue length, syncs the cue file to the legacy MiniMax generator, creates narration/timeline/subtitle assets, prepares `hyperframes/<project-id>/`, generates the first HyperFrames composition, and runs the local bridge validator.

4. Refine the generated HyperFrames composition:

```text
hyperframes/<project-id>/DESIGN.md
hyperframes/<project-id>/index.html
hyperframes/<project-id>/theme/
```

Keep the style rooted in `video-core/themes/<theme-id>/DESIGN.md`. Improve scene-specific visuals instead of replacing the project with a generic template.

5. Final checks:

```powershell
cd hyperframes/<project-id>
npx hyperframes lint
npx hyperframes validate
npx hyperframes inspect
npx hyperframes preview --port 3017
```

Render after preview passes:

```powershell
npx hyperframes render --output <project-id>.mp4 --quality high
```

## Completion Criteria

- `content/<project-id>/tts-task.json` proves final narration came from MiniMax.
- `hyperframes/<project-id>/index.html` has `data-composition-id`, `data-duration`, one `<audio>` narration track, captions from the MiniMax timeline, and a registered GSAP timeline.
- Captions stay below the 3:4 content window in `mobile_video`.
- Every scene has entrance motion and transitions.
- The user can open the HyperFrames preview URL and render/export.
