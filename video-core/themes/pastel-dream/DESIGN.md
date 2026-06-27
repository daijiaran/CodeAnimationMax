# Pastel Dream HyperFrames Design

## Source Theme

- Source id: `pastel-dream`
- Chinese name: 柔光梦
- Description: Soft pastel canvas with cream card and a single sage-green accent. Plus Jakarta Sans throughout, generous rounded cards. Signature: faint multi-tone pill ribbon along one edge — friendly without being saccharine.
- Description zh: 柔粉蓝灰底 + 奶油卡 + 单一鼠尾草绿强调色 + Plus Jakarta Sans。签名：单边多色 pill 色条。友好但不腻，适合女性向 / 教学 / onboarding。
- HyperFrames style family: Soft Signal

## Style Prompt

Use the original CodeAnimationMax theme `pastel-dream` as the visual identity for a rendered HyperFrames video. Preserve its palette, typography, surface personality, rule style, hero-number character, and motion mood. The result should feel like the old click-driven presentation became a native video composition, not like a generic template.

## Colors

- Shell: `#c8d9e6`
- Surface: `#faf9f7`
- Raised surface: `#ffffff`
- Primary text: `#1f2429`
- Secondary text: `#3a4046`
- Accent: `#5a7c6a`
- Rule: `#d8d4cb`

Use one saturated accent only. Derive glow and low-opacity overlays from the accent instead of inventing another hue.

## Typography

- Chinese display: `"Noto Sans SC", "Source Han Sans SC", -apple-system, sans-serif`
- Latin display: `"Plus Jakarta Sans", "Inter", -apple-system, sans-serif`
- Body: `"Plus Jakarta Sans", "Inter", "Noto Sans SC", -apple-system, sans-serif`
- Mono / labels: `"JetBrains Mono", "SF Mono", ui-monospace, monospace`

Large titles must remain readable in rendered video. Numbers should use tabular figures where they behave like data.

## Layout Rules

- Author the final, fully visible frame first; animate into that layout with GSAP.
- For `desktop_video`, preserve the old 2560 x 1300 stage plus 140 subtitle reserve as a 2560 x 1440 video-safe canvas.
- For `mobile_video`, use a 1080 x 1920 canvas and keep core information inside the centered 3:4 content window.
- Avoid page chrome, slide headers, page numbers, and static PPT-like layouts.

## Motion Rules

- Follow the old theme mood tags: light, pastel, friendly, soft, approachable, warm.
- Every scene needs entrance animations and a transition to the next scene.
- Use HyperFrames timelines only; no async timeline construction, timers, or browser playback calls.
- Prefer visual explanation: counters, flowing lines, stacked cards, simulated boards, pressure meters, split comparisons, and staged reveals.

## What NOT To Do

- Do not replace this theme with a generic blue/purple gradient style.
- Do not hard-code random colors outside the token palette.
- Do not use local/non-MiniMax TTS as final narration.
- Do not cram the script onto the canvas as dense paragraphs.
- Do not let subtitles cover the current semantic focus.
