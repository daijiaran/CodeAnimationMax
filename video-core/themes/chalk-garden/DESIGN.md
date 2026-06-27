# Chalk Garden HyperFrames Design

## Source Theme

- Source id: `chalk-garden`
- Chinese name: 粉笔花园
- Description: Dark slate chalkboard backdrop with handwritten Patrick Hand typography and a chalk-yellow accent. Friendly classroom / explainer vibe.
- Description zh: 深色石板底 + Patrick Hand 手写字体 + 粉笔黄强调色. 教室 / 课堂讲解风.
- HyperFrames style family: Velvet Standard

## Style Prompt

Use the original CodeAnimationMax theme `chalk-garden` as the visual identity for a rendered HyperFrames video. Preserve its palette, typography, surface personality, rule style, hero-number character, and motion mood. The result should feel like the old click-driven presentation became a native video composition, not like a generic template.

## Colors

- Shell: `#16171c`
- Surface: `#1e1e24`
- Raised surface: `#28282f`
- Primary text: `#f4f4f5`
- Secondary text: `#d4d4d8`
- Accent: `#facc15`
- Rule: `rgba(255, 255, 255, 0.20)`

Use one saturated accent only. Derive glow and low-opacity overlays from the accent instead of inventing another hue.

## Typography

- Chinese display: `"Patrick Hand", "Noto Serif SC", cursive, serif`
- Latin display: `"Patrick Hand", "Caveat", cursive`
- Body: `"Patrick Hand", "Noto Sans SC", sans-serif`
- Mono / labels: `"JetBrains Mono", "SF Mono", ui-monospace, monospace`

Large titles must remain readable in rendered video. Numbers should use tabular figures where they behave like data.

## Layout Rules

- Author the final, fully visible frame first; animate into that layout with GSAP.
- For `desktop_video`, preserve the old 2560 x 1300 stage plus 140 subtitle reserve as a 2560 x 1440 video-safe canvas.
- For `mobile_video`, use a 1080 x 1920 canvas and keep core information inside the centered 3:4 content window.
- Avoid page chrome, slide headers, page numbers, and static PPT-like layouts.

## Motion Rules

- Follow the old theme mood tags: dark, handwritten, classroom, playful, chalk, explainer.
- Every scene needs entrance animations and a transition to the next scene.
- Use HyperFrames timelines only; no async timeline construction, timers, or browser playback calls.
- Prefer visual explanation: counters, flowing lines, stacked cards, simulated boards, pressure meters, split comparisons, and staged reveals.

## What NOT To Do

- Do not replace this theme with a generic blue/purple gradient style.
- Do not hard-code random colors outside the token palette.
- Do not use local/non-MiniMax TTS as final narration.
- Do not cram the script onto the canvas as dense paragraphs.
- Do not let subtitles cover the current semantic focus.
