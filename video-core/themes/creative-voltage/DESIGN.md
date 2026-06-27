# Creative Voltage HyperFrames Design

## Source Theme

- Source id: `creative-voltage`
- Chinese name: 电压创意
- Description: Saturated electric-blue canvas with neon-yellow accent and Syne / Space Mono typography. Signature: halftone dot pattern (retro-punk creative studio). Built for design weeks, creative-studio decks and visual culture talks.
- Description zh: 饱和电光蓝底 + 霓虹黄强调 + Syne 几何衬线 / Space Mono 等宽。签名：halftone 网点纹理（复古朋克工作室感）。适合设计周、创意工作室、视觉文化话题。
- HyperFrames style family: Swiss Pulse

## Style Prompt

Use the original CodeAnimationMax theme `creative-voltage` as the visual identity for a rendered HyperFrames video. Preserve its palette, typography, surface personality, rule style, hero-number character, and motion mood. The result should feel like the old click-driven presentation became a native video composition, not like a generic template.

## Colors

- Shell: `#001a4d`
- Surface: `#0033b8`
- Raised surface: `#00257d`
- Primary text: `#ffffff`
- Secondary text: `#e8eaff`
- Accent: `#d4ff00`
- Rule: `rgba(212, 255, 0, 0.32)`

Use one saturated accent only. Derive glow and low-opacity overlays from the accent instead of inventing another hue.

## Typography

- Chinese display: `"Noto Sans SC", "Source Han Sans SC", -apple-system, sans-serif`
- Latin display: `"Syne", "Archivo Black", "Inter", sans-serif`
- Body: `"Space Mono", "JetBrains Mono", "Inter", "Noto Sans SC", monospace`
- Mono / labels: `"Space Mono", "JetBrains Mono", "SF Mono", ui-monospace, monospace`

Large titles must remain readable in rendered video. Numbers should use tabular figures where they behave like data.

## Layout Rules

- Author the final, fully visible frame first; animate into that layout with GSAP.
- For `desktop_video`, preserve the old 2560 x 1300 stage plus 140 subtitle reserve as a 2560 x 1440 video-safe canvas.
- For `mobile_video`, use a 1080 x 1920 canvas and keep core information inside the centered 3:4 content window.
- Avoid page chrome, slide headers, page numbers, and static PPT-like layouts.

## Motion Rules

- Follow the old theme mood tags: dark, creative, energetic, retro-modern, electric, punk.
- Every scene needs entrance animations and a transition to the next scene.
- Use HyperFrames timelines only; no async timeline construction, timers, or browser playback calls.
- Prefer visual explanation: counters, flowing lines, stacked cards, simulated boards, pressure meters, split comparisons, and staged reveals.

## What NOT To Do

- Do not replace this theme with a generic blue/purple gradient style.
- Do not hard-code random colors outside the token palette.
- Do not use local/non-MiniMax TTS as final narration.
- Do not cram the script onto the canvas as dense paragraphs.
- Do not let subtitles cover the current semantic focus.
