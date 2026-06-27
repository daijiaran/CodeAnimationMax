# Web Presentation Core

Reusable core package for click-driven fixed-stage web presentations.

It includes the Vite + React + TypeScript scaffold, hard `desktop_video` / `mobile_video` / `web_only` layout profiles, a video-ready 2560x1300 stage plus 140px caption reserve by default for article animations, global chapter/step cursor, theme-token system, content planning workflow, and chapter implementation guidance. `mobile_video` is 9:16 with core content confined to a centered 3:4 content window. The historical 1920x1080 full-stage layout is reserved for explicitly pure web-only demos.

For this repository's consolidated end-to-end workflow, see the root `WORKFLOW.md`.

If you use the wrapped direct-article entry `@WorkReadme + 原文`, the root `WorkReadme.md` defines how the wrapper is parsed before the workflow begins.
For full-pipeline dubbing, MiniMax TTS is required and the default narration speed is `speed = 1.3`.

When a user directly pastes a full article and asks to start the workflow, save the article body first as UTF-8 Markdown under the repository's existing `Airtical/<next-number>.md` folder convention, then use that saved file as the source article for script, outline, and presentation work.

## Quick Start

```bash
bash web-presentation-core/scripts/scaffold.sh ./presentation --theme=newsroom
bash web-presentation-core/scripts/scaffold.sh --list-themes
```

Windows PowerShell:

```powershell
.\web-presentation-core\scripts\scaffold.ps1 -Target .\presentation -Theme newsroom
.\web-presentation-core\scripts\scaffold.ps1 -ListThemes
```

Then:

```bash
cd presentation
npm run dev
```

New article-animation projects use the caption-safe video layout by default,
even before narration or subtitles are generated:

```ts
const STAGE = {
  layoutProfile: "desktop_video",
  width: 2560,
  height: 1300,
  fit: "contain",
  captionReserve: 140,
  subtitleSafeBottom: 110,
  subtitleFontSize: 45,
};
```

The subtitle strip must live below `.stage-frame` inside the reserved
caption band. Do not place subtitles over the stage content.

For mobile/TikTok playback, switch the stage to `layoutProfile: "mobile_video"`,
`width: 1080`, `height: 1920`, and `contentWindow: { aspectRatio: "3:4" }`.
Mobile recording must capture only the stage canvas, not the browser or page shell.

## Contents

```text
web-presentation-core/
├── SKILL.md
├── scripts/scaffold.sh
├── templates/
├── themes/
└── references/
    ├── SCRIPT-STYLE.md
    ├── OUTLINE-FORMAT.md
    ├── CHAPTER-CRAFT.md
    ├── THEMES.md
    └── EXAMPLES/
```

See `README.zh-CN.md` and `SKILL.md` for the full workflow.
