# gold-slow-selloff HyperFrames Project

This is the HyperFrames video-rendering workspace for `gold-slow-selloff`.

## Source Assets

- `assets/timeline.json`: copied from the MiniMax dubbing timeline.
- `assets/narration.mp3`: MiniMax narration audio.
- `assets/storyboard.vtt`: subtitle cues.
- `DESIGN.md`: project-specific visual identity.
- `theme/`: generated bridge from `video-core/themes/bold-signal`.

## Commands

```powershell
cd hyperframes/gold-slow-selloff
npx hyperframes lint
npx hyperframes inspect
npx hyperframes preview --port 3017
npx hyperframes render --output gold-slow-selloff.mp4 --quality high
```

Use the Studio URL reported by `preview`, usually:

```text
http://localhost:3017/#project/gold-slow-selloff
```

## Contract

Final narration remains MiniMax-generated. HyperFrames is responsible for HTML composition, GSAP motion, caption layout, inspection, and MP4 rendering.
