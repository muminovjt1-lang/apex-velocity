# Apex Velocity

Own the Road. A static WebGL 2 arcade racer with 12 fictional cars, local customization, synthesized sound and English and Uzbek menus. No account, telemetry or paid services.

## Driving

Choose **Play** and **Start** for a one-lap race against seven drivers. Easy mode and steering assistance are on by default. Hold the accelerator to follow the road, ease off for tight bends and use short steering taps to pass. Try the driving tutorial from the menu. Free Drive allows unlimited cruising on the selected course. Set a personal best in Time Trial, chain controlled handbrake slides for 90 seconds in Drift Challenge or pass traffic closely for a 200-point bonus in Endless Highway. A traffic collision ends Highway.

| Action | Keyboard | Standard gamepad |
|---|---|---|
| Gas / brake and reverse | W / S or ↑ / ↓ | RT / LT |
| Steering | A / D or ← / → | Left stick |
| Handbrake / nitro | Space / Shift | B / A |
| Camera / look back | C / hold B | X / LB |
| Reset to road | R | Y |
| Pause | Escape | Start |
| Horn / lights / fullscreen | H / L / F | — |

On touchscreens use the steering arrows, drift, lightning, brake and accelerator together. The top buttons reset, change camera and pause. Landscape gives the widest view. In the garage, drag to orbit and scroll or pinch to zoom. Settings and records are saved under apex-velocity-v1 in local storage on this browser. Reset in Settings erases preferences and records after confirmation.

## Development

Use Node.js 24 and npm. Run `npm ci` and `npm run dev`. Run `npm run typecheck`, `npm run lint`, `npm test` and `npm run build` before release. Serve with `npx vite preview --port 4173`. In another shell run `npm run browser` with Chromium installed at /usr/bin/chromium or set CHROME to its executable. An optional URL argument runs the browser suite against a deployment. The suite uses an isolated browser profile.

The Vercel project uses the repository root, Vite and dist. The build generates a versioned service worker from the actual emitted files. Use HTTPS or localhost, let installation complete online, then reload offline. Installation UI depends on browser support. Changes to main trigger a new build when Git integration is connected.

## Architecture

- src/config.ts, store.ts and input.ts define profiles, validated preferences, screen transitions and driving inputs.
- src/physics.ts integrates longitudinal and lateral movement in track coordinates at 120 Hz, and manages opponents, checkpoints and scoring.
- src/track.ts, world.ts, sky.ts and model.ts construct splines, instanced scenery, atmospheric shading and vehicles.
- src/Scene.tsx drives cameras and rendering. src/main.tsx provides HUD, menu and garage. src/audio.ts synthesizes sound.

## Limits

This is a stylized arcade game. Steering is relative to the route even with assists off. Free Drive stays on the road network. The driver camera uses a simplified instrument panel. Cars share procedural components. Garage lighting uses a generated room environment. Lamp switches affect the lenses, without simulated headlight beams. Effects use emissive details, reflective materials and a screen-edge boost effect instead of full bloom or ray tracing. Weather is selected per run. Time Trial replays a translucent personal best for laps under ten minutes. Highway recycles a road section. No tilt input or manual gearbox. Audio starts on user interaction. Visual quality and frame rate depend on WebGL hardware. Low quality reduces resolution and disables shadows and environment reflections. No native device compatibility or frame-rate guarantee.

See ASSETS.md and TESTS.md for provenance and verification.
