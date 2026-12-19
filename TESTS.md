# Verification

The test environment uses Linux, Node 24 and headless Chromium with SwiftShader software WebGL. Performance here is not representative of a device with a GPU.

- TypeScript strict mode and the production Vite build completed. Biome reported no errors. Nonblocking style warnings remain.
- Vitest passed 15 tests. Coverage includes the car collection, handling, reverse, input, nitro, drifting, assisted circuit finishes, lap and gate counts, AI progress, time-trial ghost replay, challenge endings, preferences and session transitions.
- Playwright exercised the menu, fullscreen, garage, vehicle and paint selection, graphics setting persistence on reload, start, live speed, pause, resume, restart, race completion, all five mode starts, all four environments, camera changes and a simulated touch accelerator. The one-lap Coastal Paradise test finished first in 30.66 seconds of game time.
- The interrupted-download check (node failure.mjs with the preview server running) blocked the scene bundle and observed a retry action.
- Screenshots are stored under screenshots. Some were taken before final rendering adjustments. The mobile evidence comes from Chromium emulation. Native phone installation, real controllers, Safari and hardware frame rate have not been verified.
- Offline regression (node offline.mjs) used a fresh browser profile, waited for cache activation, disabled network access, reloaded the game, started Free Drive and verified acceleration. This passed after fixing a Vary header mismatch in cached script requests.
- Production Chromium checks on https://apex-velocity-red.vercel.app verified the garage, selection, changing paint, racing, and offline driving without console errors. The portrait screenshot revealed a camera outside the showroom. The regression check (node phone.mjs) covers the corrected menu, a vehicle change and touch driving at 390 × 844.
