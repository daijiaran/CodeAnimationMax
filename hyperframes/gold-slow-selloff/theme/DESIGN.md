# Bold Signal HyperFrames Design

## Source Theme

- Source id: `bold-signal`
- Chinese name: 焦点信号
- Description: Dark gradient backdrop with a hot orange focal card and Archivo Black / Space Grotesk typography. Signature: oversized orange focal card as the stage's anchor + tabular section numbers. Built for pitch decks, product launches and statement chapters.
- Description zh: 暗渐变底 + 大橙色焦点色卡 + Archivo Black / Space Grotesk 字体。签名：占位主角色卡 + 大编号制表数。适合 pitch deck、产品发布、宣言型章节。
- HyperFrames style family: Velvet Standard

## Style Prompt

Use the original CodeAnimationMax theme `bold-signal` as the visual identity for a rendered HyperFrames video. Preserve its palette, typography, surface personality, rule style, hero-number character, and motion mood. The result should feel like the old click-driven presentation became a native video composition, not like a generic template.

## Colors

- Shell: `#0c0c0c`
- Surface: `#1a1a1a`
- Raised surface: `#2d2d2d`
- Primary text: `#f5f5f5`
- Secondary text: `#d8d8d8`
- Accent: `#ff5722`
- Rule: `#3d3d3d`

Use one saturated accent only. Derive glow and low-opacity overlays from the accent instead of inventing another hue.

## Typography

- Chinese display: `"Noto Sans SC", "Source Han Sans SC", -apple-system, sans-serif`
- Latin display: `"Archivo Black", "Inter", "Helvetica Neue", sans-serif`
- Body: `"Space Grotesk", "Inter", "Noto Sans SC", -apple-system, sans-serif`
- Mono / labels: `"JetBrains Mono", "SF Mono", ui-monospace, monospace`

Large titles must remain readable in rendered video. Numbers should use tabular figures where they behave like data.

## Layout Rules

- Author the final, fully visible frame first; animate into that layout with GSAP.
- For `desktop_video`, preserve the old 2560 x 1300 stage plus 140 subtitle reserve as a 2560 x 1440 video-safe canvas.
- For `mobile_video`, use a 1080 x 1920 canvas and keep core information inside the centered 3:4 content window.
- Avoid page chrome, slide headers, page numbers, and static PPT-like layouts.

## Motion Rules

- Follow the old theme mood tags: dark, bold, signal, hero, modern, pitch.
- Every scene needs entrance animations and a transition to the next scene.
- Use HyperFrames timelines only; no async timeline construction, timers, or browser playback calls.
- Prefer visual explanation: counters, flowing lines, stacked cards, simulated boards, pressure meters, split comparisons, and staged reveals.

## What NOT To Do

- Do not replace this theme with a generic blue/purple gradient style.
- Do not hard-code random colors outside the token palette.
- Do not use local/non-MiniMax TTS as final narration.
- Do not cram the script onto the canvas as dense paragraphs.
- Do not let subtitles cover the current semantic focus.
