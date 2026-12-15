# TOKYO MIDNIGHT

[Play in your browser](https://anasabualata.github.io/tokyo-midnight/)

Three cars. Three laps. A 1.986 km night loop through a fictional Tokyo expressway. Take the red Kage Z against the yellow Sol V12 and blue Aoi GT.

![Night race](docs/screenshots/race.png)

## Play

On this Windows installation, double-click **Play Tokyo Midnight.cmd**. Leave the terminal open during play. The launcher serves the local production build and opens your browser. Close the terminal or press Ctrl+C to stop it.

For development, open a terminal in the project directory and run `npm run dev`. Open the localhost URL that Vite prints. Press **Enter** to race. Use a desktop keyboard or the on-screen touch controls in a WebGL 2 browser. Landscape is recommended on phones. Hold Turbo to accelerate with boost. A click or key press enables sound. The default interface is English. Choose **AR** for Arabic.

Dependencies are installed in this workspace. For a fresh checkout, use Node.js 24 and run `npm ci`. Build with `npm run build`, then serve `dist` with `npm run preview`. Use HTTP when testing the build because the browser loads ES modules.

## Drive

| Key | Action |
| --- | --- |
| W | Accelerate |
| S | Brake progressively, hold near zero to reverse |
| A / D | Steer left / right |
| Space | Handbrake |
| Left Shift | Boost with throttle |
| C | Cycle low chase, high chase and hood cameras |
| R | Recover facing forward in a clear lane |
| Esc | Pause, resume or go back |
| Arrows, Enter | Select, adjust and confirm menu options |
| F2 | Developer telemetry and live tuning in development |

Brake before the chevrons. Turn in, briefly press Space above 35 km/h, then release it and steer against the slide. The camera follows your momentum. Listen for the tires to settle before using turbo on the exit. A full boost lasts four seconds and normal recharge takes twelve. Losing keyboard focus pauses driving and clears held keys.

Settings use a draft until **Apply**. Use left and right on values or click the chevrons. **Back** discards edits. Fullscreen follows the browser immediately. Preferences are saved per origin.

## Project guide

| Location | Responsibility |
| --- | --- |
| src/main.ts, src/core | Fixed-step loop, input and race states |
| src/config, src/physics | Car constants, preferences, Rapier bodies and handling |
| src/vehicles | Body profiles, wheels, transmission and turbo |
| src/ai, src/race | Pursuit steering, speed planning, timing and standings |
| src/track, src/environment | Spline, projection, road, structures and skyline |
| src/rendering | Low-resolution WebGL, chase cameras, particles and mesh helpers |
| src/ui, src/localization | Menus, instruments and bilingual copy |
| src/audio, src/debug | Procedural sound and development instrumentation |
| tests, docs | Automated checks, architecture notes, captures and testing report |

### Change handling

Edit `tune` in `src/config/car.ts`. Engine, brake and grip values are accelerations in m/s². Steering lock uses radians. Gear ratios run from first to sixth. Raise rear grip for a calmer car, lower driftGrip to break traction sooner or raise recovery to shorten the slide after release. F2 can change values during a run and export JSON. Transfer the chosen values to the source to keep them.

### Add a circuit

Copy the knot list in `src/track/route.ts` and supply a new ordered set of [x,z] points in meters to the closed spline. Keep the grid near the origin facing negative Z with a straight run on either side. Update structures in `src/environment` and the matching column distances in `src/physics/world.ts`. Adjust map scale and offset in `src/ui/hud.ts`, title camera in `src/rendering/view.ts` and city bounds in `src/environment/city.ts`. Keep the racing surface clear of itself. Re-run the route, collision and full AI race tests.

### Modify a car

In `src/vehicles/model.ts`, each longitudinal station has an arch height. Edit these paired arrays together. The ring function creates the side, shoulder and deck for each station. Edit the cabin points, lamp panels, spoiler supports, wheel spokes and colors independently. Keep the wheel centers aligned with the wheelbase. Adjust the rounded collider in `src/physics/world.ts` if the footprint changes.

### Tune the opponents

In `src/ai/pilot.ts`, change the lateral acceleration budget, look-ahead distance, braking allowance, passing gap, throttle target and boost thresholds. Car 1 is the aggressive yellow driver. Car 2 favors consistency. Hard changes decisions while keeping the shared vehicle limits. Compare both race times with `npm test -- --reporter verbose --silent=false`.

## Verify

- `npm run typecheck` and `npm run lint` check the source.
- `npm run test` runs the rules and headless physics simulations.
- `npm run test:e2e` drives local Chrome, starts Vite on port 5178 when needed and refreshes captures under `docs/screenshots`. Set PW_CHANNEL to msedge to use installed Edge.
- `npm run build` creates the production files.
- `npm run test:production` serves that build temporarily on port 4186, checks local loading and audio, and samples frame timing.
- `npm run format` applies Prettier.

See [technical notes](docs/TECHNICAL.md), [test results](docs/TESTING.md), [credits](docs/CREDITS.md) and [progress](docs/PROGRESS.md).


## Offline play and downloads

Choose **Download** on the title screen. On iPhone, open the site in Safari and choose Share → Add to Home Screen → Open as Web App → Add. Launch the icon online once and open Download to check for **Ready to play offline**. Clearing site data or storage eviction can remove the cache.

On desktop, use **Save offline HTML** or [download the single file](https://anasabualata.github.io/tokyo-midnight/Tokyo-Midnight.html) with Save Link As. Open it in a WebGL 2 browser. The file contains the game, engine, fonts and license notices. Download a fresh copy for future versions.

The production build creates the standalone file and service worker in dist. Test them using node tests/offline.mjs after installing the Playwright WebKit browser and Chrome.
