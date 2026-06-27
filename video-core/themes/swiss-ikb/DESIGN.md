# Swiss IKB HyperFrames Design

## Source Theme

- Source id: `swiss-ikb`
- Chinese name: 瑞士克莱因蓝
- Description: Swiss International Style. Ultra-thin 200-weight Inter / Helvetica, crisp warm-white canvas, IKB (International Klein Blue) as the single high-saturation accent. Signature: 1px hairline grid + 200-weight hero numbers. Massimo Vignelli + Helvetica Forever energy.
- Description zh: 瑞士国际主义风。**极细 200 weight** Inter / Helvetica + 净暖白底 + 克莱因蓝（IKB）单一锚点色。签名：1px 发丝网格 + 200 重字 hero 数字。Massimo Vignelli / Helvetica Forever 那种克制冷静。
- HyperFrames style family: Swiss Pulse

## Style Prompt

Use the original CodeAnimationMax theme `swiss-ikb` as the visual identity for a rendered HyperFrames video. Preserve its palette, typography, surface personality, rule style, hero-number character, and motion mood. The result should feel like the old click-driven presentation became a native video composition, not like a generic template.

## Colors

- Shell: `#e8e8e6`
- Surface: `#fafaf8`
- Raised surface: `#f0f0ee`
- Primary text: `#0a0a0a`
- Secondary text: `#2a2a2a`
- Accent: `#002fa7`
- Rule: `#e0e0e0`

Use one saturated accent only. Derive glow and low-opacity overlays from the accent instead of inventing another hue.

## Typography

- Chinese display: `"Noto Sans SC", "Source Han Sans SC", -apple-system, sans-serif`
- Latin display: `"Inter", "Helvetica Neue", "Helvetica", "Arial", sans-serif`
- Body: `"Inter", "Helvetica Neue", "Noto Sans SC", -apple-system, sans-serif`
- Mono / labels: `"JetBrains Mono", "SF Mono", ui-monospace, monospace`

Large titles must remain readable in rendered video. Numbers should use tabular figures where they behave like data.

## Layout Rules

- Author the final, fully visible frame first; animate into that layout with GSAP.
- For `desktop_video`, preserve the old 2560 x 1300 stage plus 140 subtitle reserve as a 2560 x 1440 video-safe canvas.
- For `mobile_video`, use a 1080 x 1920 canvas and keep core information inside the centered 3:4 content window.
- Avoid page chrome, slide headers, page numbers, and static PPT-like layouts.

## Motion Rules

- Follow the old theme mood tags: light, swiss, modernist, international-style, grid, extra-light.
- Every scene needs entrance animations and a transition to the next scene.
- Use HyperFrames timelines only; no async timeline construction, timers, or browser playback calls.
- Prefer visual explanation: counters, flowing lines, stacked cards, simulated boards, pressure meters, split comparisons, and staged reveals.

## What NOT To Do

- Do not replace this theme with a generic blue/purple gradient style.
- Do not hard-code random colors outside the token palette.
- Do not use local/non-MiniMax TTS as final narration.
- Do not cram the script onto the canvas as dense paragraphs.
- Do not let subtitles cover the current semantic focus.
