# WorkReadme

`WorkReadme` 是本仓库的任务预设，不是工作流本体。
它的作用是把“完整配音视频 + 点击驱动网页演示”这类请求，明确编码成一个可执行的全流程任务。

## Task Profile

```yaml
mode: full_pipeline
output:
  - click_driven_web_presentation
  - dubbed_video
agents:
  main: required
  workers: required
  reviewers: required
  roles:
    - planner
    - script_reviewer
    - outline_reviewer
    - chapter_anchor
    - chapter_workers
    - dubbing_worker
    - dubbing_reviewer
    - final_reviewer
  spawn_order:
    - planner
    - script_reviewer
    - outline_reviewer
    - chapter_anchor
    - chapter_workers
    - dubbing_worker
    - dubbing_reviewer
    - final_reviewer
dubbing:
  provider: MiniMax
  required: true
  speed: 1.3
recording:
  required: true
article_boundary: ARTICLE START/END
layout_profile:
  default: desktop_video
  desktop_video:
    stage: 2560x1300+140
  mobile_video:
    stage: 1080x1920
    content_window: centered_3:4
    recording_scope: canvas_only
  web_only:
    stage: 1920x1080
block_if_unavailable:
  subagents: true
  reviewers: true
  minimax: true
```

## Parsing Rules

1. `@WorkReadme`、`[WorkReadme.md](...)`、补充说明和目标要求都视为指令，不是文章正文。
2. 只有 `ARTICLE START` / `ARTICLE END` 之间的内容才是原文。
3. 保存文章时只写正文，使用 UTF-8，不改写、不压缩、不翻译、不注释。
4. 保存完成后，立即进入 `WORKFLOW.md`，并按 `full_pipeline` 执行。
5. `full_pipeline` 的含义是：
   - 必须使用多个 Agent
   - 必须完成配音
   - 配音语速必须是正常 AI 配音语速的 1.3 倍（MiniMax `speed = 1.3`）
   - 必须完成字幕、时间轴和录屏验收
6. 执行时必须先产出 agent plan，再开始写作/实现；不要先产出完整成品再回补 reviewer。
7. 如果 subagent / reviewer 无法启动，或者 MiniMax TTS 不可用，必须先报告阻塞，不得退化为只交付网页演示。
8. `layout_profile` 必须显式判定：未明确提到手机端时，默认 `desktop_video`；明确提到手机端播放、TikTok、竖屏、9:16、short video、mobile playback 时，必须切换 `mobile_video`；只有明确要求纯网页演示时才允许 `web_only`。
9. `mobile_video` 的录制只允许采集画布区域，浏览器壳、地址栏、编辑器壳、调试层不得进入成片。

## Minimal Template

```text
@WorkReadme

任务模式：完整配音视频 + 点击驱动网页演示

---ARTICLE START---
这里粘贴文章全文
---ARTICLE END---
```

## Completion Contract

- 不得把只完成网页演示当作 full_pipeline 成功。
- 不得把本地语音或其它非 MiniMax TTS 当作最终配音来源。
- 不得把正式配音语速改回普通 1.0 倍；除非用户明确覆盖，MiniMax 必须使用 `speed = 1.3`。
- 不得在缺少 reviewer / subagent 的情况下宣称已完成完整交付。

## Required Dubbing Inputs

在进入 MiniMax 配音前，必须先为新项目生成 cue 文件：

```text
presentation/scripts/<project-id>-cues.json
```

cue 文件必须是数组，每项至少包含：

```json
{
  "chapter": 1,
  "step": 1,
  "title": "当前画面标题",
  "text": "不超过 30 个可见字符的字幕/配音文本"
}
```

生成 cue 文件后，使用项目内正式命令：

```powershell
cd presentation
npm run generate:dubbing -- --project <project-id> --speed 1.3
```

该命令会读取 `presentation/scripts/<project-id>-cues.json`，并输出：

```text
presentation/public/generated/<project-id>/narration.mp3
presentation/public/generated/<project-id>/narration.wav
presentation/public/generated/<project-id>/storyboard.vtt
presentation/public/generated/<project-id>/timeline.json
presentation/public/generated/<project-id>/timeline.csv
presentation/public/generated/<project-id>/narration.titles
presentation/data/projects/<project-id>/tts-task.json
```

`timeline.json`、`narration.titles`、`tts-task.json` 必须记录 `speed: 1.3`，作为正式配音语速验收证据。

若 cue 文件缺失、MiniMax API Key 缺失、ffmpeg / ffprobe 不可用，均视为 full_pipeline 阻塞。
