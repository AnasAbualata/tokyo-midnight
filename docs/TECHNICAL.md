# Technical notes

## Time and ownership

One requestAnimationFrame loop owns an accumulator. It limits catch-up to 250 ms, advances in 1/120 s steps, and interpolates horizontal position and shortest-path yaw. Rendering and HUD resolution are independent. Input stores physical keyboard codes. The menu clears them when changing state. Losing focus clears them and pauses a live race.

The game moves from menu to countdown, race and results. Pause saves the prior phase. Settings, help and confirmations sit on top of those phases. While paused, the timer, world, AI, camera easing, particle pools and gameplay audio stop advancing. Reset reuses the world, dynamic bodies, scene, geometry, audio graph and animation loop. The game frees its Rapier world and event queue on page exit.

## Dynamics

Positive heading turns right from negative Z. Distances are meters, masses kilograms and time seconds. Rapier resolves a 1,350 kg rounded chassis with continuous collision detection, two horizontal translations and yaw. Solid highway sections overlap slightly to avoid gaps. Gantry feet and tunnel columns have fixed colliders. Cars interact with the static layer and one another. Rapier contact force events drive sparks, sounds and camera response.

The straight expressway deck has no elevation changes. Body heave, roll and pitch are visual suspension responses to travel, acceleration, impacts and lateral load. Tire loads use a longitudinal weight transfer approximation. There is no vertical wheel contact solver.

Forward and lateral velocities come from projecting world velocity into the chassis frame. Axle slip uses lateral velocity plus or minus half the wheelbase times yaw rate, with a steering correction on the front axle. A saturating hyperbolic tangent bounds cornering acceleration. Linear impulse equals mass times acceleration times the fixed step. A damped yaw controller combines the axle difference, steering demand, yaw rate and excess sideslip. It scales torque impulse by the chassis inertia.

Holding the handbrake reduces rear grip progressively. The rear grip multiplier approaches 0.43. Releasing it restores traction over time. Drift intensity depends on measured sideslip and speed. Counter-steering changes front axle forces. A small drift recharge bonus applies only while off boost. Smoke and skid marks use the rear wheel positions.

RPM is derived from longitudinal wheel speed, tire radius, final drive and selected ratio, with idle, slip flare, smoothing and redline limits. Shift delays reduce delivered torque. Boost adds acceleration for up to four seconds and raises the soft speed target. Drag and available road length determine the achieved speed.

## Course and scoring

A closed centripetal Catmull–Rom spline is resampled at roughly two-meter intervals. Its 1,985.84 m centerline has a minimum sampled radius of about 46 m. Each sample includes tangent heading and signed curvature. Geometry, barriers, AI, timing and map share this data.

Projection searches adjacent segments around each vehicle's unwrapped distance. The index stays continuous across the seam. A driver must cross 24 successive gates per lap, forward and within a plausible step distance. The finish crossing time is interpolated within the physics tick. The opening lap includes the 12 m grid approach. The game sorts simultaneous arrivals by exact time, then retains each assigned place. Finished cars continue under AI control while rivals complete the event. The results panel opens when the player crosses.

Recovery checks same-distance lanes first and then tries farther back. It avoids occupied spots, zeroes velocity, retains energy and preserves the next required gate. A stranded AI uses the same recovery after 2.6 seconds. Normal AI motion uses only the shared vehicle controls.

AI steering uses a speed-dependent pursuit point, a lateral lane target and slip feedback. A forward scan estimates corner limits using the square root of lateral acceleration divided by curvature plus braking allowance. Opponents predict closing distance, choose passing sides and hold lane decisions briefly. The yellow driver commits earlier. The blue driver targets calmer entries.

## Presentation

Road sections use batched vertex colors and repeated grain. Window patterns are generated locally and drawn on instanced buildings. Fog, simulated light pools and projected headlight textures keep the scene lightweight. The default render target is 480 pixels tall. A material hook partially quantizes vertex positions in clip space. The final pass applies ordered dithering after transfer to display color. CSS upscales the scene and can add scanlines. The native-resolution instrument canvas sits above it.

The smoke, spark and skid pools hold 160, 70 and 1,200 instances respectively. Old marks are overwritten when the ring fills. Shadows use contact meshes and quality-dependent soft footprints. The retro rendering uses perspective-correct textures. Affine warping is omitted.

Howler routes generated WAV cues and the master gain. A Web Audio graph adds RPM harmonics, tires, turbo and a scheduled original music loop. Browser interaction unlocks playback. After pause, music scheduling continues from the saved beat index on resume. Audio mute and levels affect the shared master and separate buses.

## Debugging

F2 loads Stats.js and lil-gui only in development. The panel exposes frame and step timing, velocity, RPM, gear, slip, steering, grip, boost, AI targets and waypoints. Toggle collision lines, the reference racing line and checkpoints independently. The racing line shows the nominal curvature offset. Actual pursuit points also account for traffic. Export produces a local JSON download. Development exposes the race and view as window.midnight for Playwright. The production smoke test verifies this hook is absent.
