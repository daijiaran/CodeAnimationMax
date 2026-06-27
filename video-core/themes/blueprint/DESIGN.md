# Blueprint HyperFrames Design

## Source Theme

- Source id: `blueprint`
- Chinese name: 蓝图
- Description: Deep navy backdrop with cyan accent and IBM Plex Mono. Engineering blueprint / industrial schematic vibe — best for system architecture and technical breakdowns.
- Description zh: 深藏青底 + 青色强调色 + IBM Plex Mono. 工程蓝图 / 工业图纸气质, 适合系统架构与技术拆解.
- HyperFrames style family: Swiss Pulse

## Style Prompt

Use the original CodeAnimationMax theme `blueprint` as the visual identity for a rendered HyperFrames video. Preserve its palette, typography, surface personality, rule style, hero-number character, and motion mood. The result should feel like the old click-driven presentation became a native video composition, not like a generic template.

## Colors

- Shell: `#0a1224`
- Surface: `#0e1a2e`
- Raised surface: `#142441`
- Primary text: `#d6e5ff`
- Secondary text: `#a8c2f0`
- Accent: `#4dd2ff`
- Rule: `rgba(120, 200, 255, 0.30)`

Use one saturated accent only. Derive glow and low-opacity overlays from the accent instead of inventing another hue.

## Typography

- Chinese display: `"IBM Plex Sans", "Noto Sans SC", sans-serif`
- Latin display: `"IBM Plex Mono", "JetBrains Mono", monospace`
- Body: `"IBM Plex Sans", "Noto Sans SC", sans-serif`
- Mono / labels: `"IBM Plex Mono", "JetBrains Mono", monospace`

Large titles must remain readable in rendered video. Numbers should use tabular figures where they behave like data.

## Layout Rules

- Author the final, fully visible frame first; animate into that layout with GSAP.
- For `desktop_video`, preserve the old 2560 x 1300 stage plus 140 subtitle reserve as a 2560 x 1440 video-safe canvas.
- For `mobile_video`, use a 1080 x 1920 canvas and keep core information inside the centered 3:4 content window.
- Avoid page chrome, slide headers, page numbers, and static PPT-like layouts.

## Motion Rules

- Follow the old theme mood tags: dark, engineering, blueprint, industrial, technical, navy.
- Every scene needs entrance animations and a transition to the next scene.
- Use HyperFrames timelines only; no async timeline construction, timers, or browser playback calls.
- Prefer visual explanation: counters, flowing lines, stacked cards, simulated boards, pressure meters, split comparisons, and staged reveals.

## What NOT To Do

- Do not replace this theme with a generic blue/purple gradient style.
- Do not hard-code random colors outside the token palette.
- Do not use local/non-MiniMax TTS as final narration.
- Do not cram the script onto the canvas as dense paragraphs.
- Do not let subtitles cover the current semantic focus.
