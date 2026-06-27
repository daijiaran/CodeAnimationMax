# Midnight Press HyperFrames Design

## Source Theme

- Source id: `midnight-press`
- Chinese name: 暗色印刷
- Description: Warm dark backdrop with a single hot accent. Cinematic, terminal-y, developer vibe.
- Description zh: 暖色暗底 + 单一热橙强调色。电影感、终端气质、开发者审美。
- HyperFrames style family: Velvet Standard

## Style Prompt

Use the original CodeAnimationMax theme `midnight-press` as the visual identity for a rendered HyperFrames video. Preserve its palette, typography, surface personality, rule style, hero-number character, and motion mood. The result should feel like the old click-driven presentation became a native video composition, not like a generic template.

## Colors

- Shell: `#0d0b09`
- Surface: `#1a1714`
- Raised surface: `#231f1a`
- Primary text: `#f5f0e5`
- Secondary text: `#ece4d2`
- Accent: `#ff4a2b`
- Rule: `#2f2a25`

Use one saturated accent only. Derive glow and low-opacity overlays from the accent instead of inventing another hue.

## Typography

- Chinese display: `"Noto Serif SC", "Source Han Serif SC", serif`
- Latin display: `"Instrument Serif", "GT Sectra", "Playfair Display", Georgia, serif`
- Body: `"Manrope", "Inter", "Noto Sans SC", -apple-system, sans-serif`
- Mono / labels: `"JetBrains Mono", "SF Mono", ui-monospace, monospace`

Large titles must remain readable in rendered video. Numbers should use tabular figures where they behave like data.

## Layout Rules

- Author the final, fully visible frame first; animate into that layout with GSAP.
- For `desktop_video`, preserve the old 2560 x 1300 stage plus 140 subtitle reserve as a 2560 x 1440 video-safe canvas.
- For `mobile_video`, use a 1080 x 1920 canvas and keep core information inside the centered 3:4 content window.
- Avoid page chrome, slide headers, page numbers, and static PPT-like layouts.

## Motion Rules

- Follow the old theme mood tags: dark, cinematic, terminal, developer, warm.
- Every scene needs entrance animations and a transition to the next scene.
- Use HyperFrames timelines only; no async timeline construction, timers, or browser playback calls.
- Prefer visual explanation: counters, flowing lines, stacked cards, simulated boards, pressure meters, split comparisons, and staged reveals.

## What NOT To Do

- Do not replace this theme with a generic blue/purple gradient style.
- Do not hard-code random colors outside the token palette.
- Do not use local/non-MiniMax TTS as final narration.
- Do not cram the script onto the canvas as dense paragraphs.
- Do not let subtitles cover the current semantic focus.
