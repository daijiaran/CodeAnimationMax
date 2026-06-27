# gold-slow-selloff Design

## Source

- Project id: `gold-slow-selloff`
- Theme bridge: `video-core/themes/bold-signal`
- Layout profile: `mobile_video`
- Canvas: `1080 x 1920`
- Core content window: `x=60 y=272 width=960 height=1280`
- Narration duration: 100.391s

## Style Prompt

Create a vertical finance explainer that preserves the original CodeAnimationMax presentation language: bold editorial type, high-contrast risk signaling, data boards, margin-pressure visuals, and staged reveals. The HyperFrames version should feel more intentional than the browser-recorded version: cleaner transitions, better subtitle safety, and stronger motion choreography while keeping the same narrative beats.

## Colors And Typography

Use the imported theme bridge from `video-core/themes/bold-signal/DESIGN.md`. Do not invent a second accent hue. Use large, readable Chinese display type, tabular figures for prices and contract numbers, and mono labels for market-board details.

## Motion

- Build each scene's hero frame first, then animate elements in with GSAP.
- Use entrance animation on every scene.
- Use transitions between scenes; no jump cuts.
- Use counters, falling price lines, margin buffer depletion, and pressure-board reveals as visual explanations.
- Keep all timelines deterministic and synchronously registered.

## Captions

Use the MiniMax timeline text as the subtitle source. Keep subtitles under 30 visible characters per cue. Subtitles sit below the 3:4 content window and must never cover the active visual explanation.

## What NOT To Do

- Do not use HyperFrames TTS for final narration.
- Do not use a generic stock-market template.
- Do not turn the video into static slides.
- Do not place core content outside the centered 3:4 window.
- Do not let captions overlap risk cards, price boards, or closing warnings.
