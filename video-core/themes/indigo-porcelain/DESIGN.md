# Indigo Porcelain HyperFrames Design

## Source Theme

- Source id: `indigo-porcelain`
- Chinese name: 靛蓝瓷
- Description: Deep-indigo ink on porcelain white — the indigo IS the ink, not just an accent. Playfair Display + Noto Serif SC + IBM Plex Sans body. Academic, scholarly, like a Chinese journal of contemporary thought.
- Description zh: 深靛蓝当墨（靛蓝就是字色本身，而非 accent）+ 瓷白纸。Playfair Display + Noto Serif SC + IBM Plex Sans。学术、有深度，像蓝印花瓷器或一本当代思想期刊。
- HyperFrames style family: Swiss Pulse

## Style Prompt

Use the original CodeAnimationMax theme `indigo-porcelain` as the visual identity for a rendered HyperFrames video. Preserve its palette, typography, surface personality, rule style, hero-number character, and motion mood. The result should feel like the old click-driven presentation became a native video composition, not like a generic template.

## Colors

- Shell: `#e4e8ec`
- Surface: `#f1f3f5`
- Raised surface: `#f8fafc`
- Primary text: `#0a1f3d`
- Secondary text: `#152a4a`
- Accent: `#1e3a8a`
- Rule: `#c6cdd6`

Use one saturated accent only. Derive glow and low-opacity overlays from the accent instead of inventing another hue.

## Typography

- Chinese display: `"Noto Serif SC", "Source Han Serif SC", serif`
- Latin display: `"Playfair Display", "GT Sectra", "Bodoni 72", "Times New Roman", serif`
- Body: `"IBM Plex Sans", "Manrope", "Noto Sans SC", -apple-system, sans-serif`
- Mono / labels: `"IBM Plex Mono", "JetBrains Mono", ui-monospace, monospace`

Large titles must remain readable in rendered video. Numbers should use tabular figures where they behave like data.

## Layout Rules

- Author the final, fully visible frame first; animate into that layout with GSAP.
- For `desktop_video`, preserve the old 2560 x 1300 stage plus 140 subtitle reserve as a 2560 x 1440 video-safe canvas.
- For `mobile_video`, use a 1080 x 1920 canvas and keep core information inside the centered 3:4 content window.
- Avoid page chrome, slide headers, page numbers, and static PPT-like layouts.

## Motion Rules

- Follow the old theme mood tags: light, indigo, porcelain, academic, editorial, scholarly.
- Every scene needs entrance animations and a transition to the next scene.
- Use HyperFrames timelines only; no async timeline construction, timers, or browser playback calls.
- Prefer visual explanation: counters, flowing lines, stacked cards, simulated boards, pressure meters, split comparisons, and staged reveals.

## What NOT To Do

- Do not replace this theme with a generic blue/purple gradient style.
- Do not hard-code random colors outside the token palette.
- Do not use local/non-MiniMax TTS as final narration.
- Do not cram the script onto the canvas as dense paragraphs.
- Do not let subtitles cover the current semantic focus.
