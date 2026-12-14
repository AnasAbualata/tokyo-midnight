# Verification report

Tested on Windows on 13 December 2026 with Node 24.22.0, npm 11.19.1 and installed Chrome. Chrome reported ANGLE, Direct3D 11 and an NVIDIA GeForce GTX 1660 SUPER. The viewport was 1280 × 720 and the default internal target was 853 × 480.

## Results

| Check | Outcome |
| --- | --- |
| npm run typecheck | Passed |
| npm run lint | Passed |
| npm run test | 17 passed in two files |
| npm run test:e2e | 2 passed in Chrome |
| npm run build | Passed, local assets and license files emitted to dist |
| npm run test:production | Passed, local requests only, audible signal measured, pause signal zero, no debug hook or browser errors |

The Vite build warned about vendor chunk size. The standalone Rapier compatibility chunk contains its own WASM and measures 4.33 MB minified, 1.67 MB compressed. Three.js measures 549 kB minified. They are cached separately from the roughly 88 kB game bundle.

The production test counted 313 final WebGL draws over about 5.2 seconds of keyboard acceleration. Mean throughput was 59.99 FPS, median interval 16.7 ms and 95th percentile 18.0 ms at the default 60 FPS cap. A separate development sample measured 0.5 ms per simulation step. The production audio analyser measured a peak of 0.253 at the master gain and 0 after pausing. These are short local measurements. Integrated graphics, long sessions and other browser engines remain unmeasured.

## Simulations

The headless tests cover route separation and curvature, configuration, ordered gate crossings, reverse and skipped crossings, lap timing, placement, energy, shifting, reverse, persistence, localization, pause, restart, safe recovery, handbrake slip, counter-steering, collision impulse transfer and barrier containment. The side impact starts at 77 m/s. Repeated restarts preserve body count.

| Stationary player | Yellow finish | Blue finish | AI recoveries |
| --- | --- | --- | --- |
| Medium | 2:45.662 | 2:52.661 | 0 |
| Hard | 2:31.633 | 2:32.752 | 0 |

A separate full simulation gave the red car Hard pilot inputs against Medium rivals. Red finished in 152.247 s, yellow in 165.608 s and blue in 169.946 s. This verifies three legal finishers and the transition through the final lap into results. It does not establish difficulty for a human driver.

## Browser checks and captures

Playwright exercised startup, WebGL, mouse and keyboard navigation, difficulty, Arabic, countdown, simultaneous throttle and turbo, steering and handbrake, recovery, camera switching, pause, settings persistence, restart, cancel, return to menu and F2. A second scenario drove three laps with accelerated fixed steps and a pilot, then let the live loop cross the line and checked victory. Both browser flows checked for page and console errors.

| Screen | Capture |
| --- | --- |
| Title and language | [English](screenshots/menu.png) · [Arabic](screenshots/arabic.png) |
| Start and driving | [Grid](screenshots/grid.png) · [Race](screenshots/race.png) · [Drift](screenshots/drift.png) |
| Instruments and cameras | [Gauges](screenshots/hud.png) · [Elevated](screenshots/high.png) · [Hood](screenshots/hood.png) |
| Overlays | [Pause](screenshots/pause.png) · [Settings](screenshots/settings.png) · [Results](screenshots/results.png) |

Visual inspection led to corrections for a zero-length streetlight vector, a cropped gantry, building density, camera framing, gauge spacing, exhaust detail and settings overflow. The original reference image was unavailable in the conversation and workspace. The written brief guided the comparison.

## Human playtest still needed

- Test corner entry, drift recovery, sustained counter-steering and steering sensitivity with different keyboard layouts.
- Race both difficulties several times to evaluate overtaking, pressure and fairness.
- Listen for fatigue, clipping and relative music and engine levels on speakers and headphones.
- Check fullscreen, long-session stability, smaller screens and sustained frame pacing on integrated graphics.
- Check Japanese glyph availability on systems without Japanese fonts and review Arabic typography with a native reader.
