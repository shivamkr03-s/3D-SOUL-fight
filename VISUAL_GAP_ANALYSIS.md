# Ashen Realm V5 visual and gameplay verification

## What changed

The repository's two reference sheets show a misty Gothic kingdom, a hooded guide, a sword clash, a woodland ruin, a sea creature and a throne. The playable version uses its own models and layouts. The menu uses a commissioned-style generated image. The game draws the 3D locations and fights in real time.

The opening courtyard now includes masonry arches, statue bays, an eclipse, a lit bonfire, weather and contact shadows. Material maps and the Bellapais Abbey HDR illuminate the armour. The knight has skinned animation, a spine-mounted mantle and a weapon socket. The sovereign wears a crown and carries a longer blade. The forest, forge, frozen citadel and coast use different terrain dressing, lighting and weather.

## Reproducible checks

- Node 24, TypeScript no-emit check, production Vite bundle and 16 combat, save and dialogue tests.
- Browser test on a WebGL-disabled desktop session. Started a Hindi opening, skipped the cinematic, reloaded a save, moved forward, locked on, attacked, received damage and paused. The compatibility renderer sampled about 6 FPS in combat after reducing geometry, compared with 1 FPS in the initial pass. This is a slow fallback.
- Native ANGLE and Mesa llvmpipe rendered 1280 by 720 frames using the full Three.js asset path and shadow maps. Captured the courtyard, the boss intros and lock-on encounters for all five regions. The first pass revealed a rock crossing the camera at spawn. It was moved outside the playable boundary. An ice cluster in the path and the scale of the Titan weapon were also adjusted.
- The scripted compatibility test decoded the pack and local textures in 1.95 seconds on one run. Median frame time while walking was 166.74 ms, with process RSS of 659 MiB. This measurement includes the Node test harness and native canvas. It is separate from the browser measurement. Results depend on CPU load.
- A reproducible duel simulation at a fixed timestep brought the Sovereign from 1850 to 747 HP by the sample at frame 120, and the player from 320 to 244 HP. The separate six-second preview uses the full WebGL renderer and its own 84-frame simulation with the UI hidden and the game score added. At frame 80 the boss had 483 HP and the player had 249 HP. Playback speed is independent of measured FPS.
- Screenshots come from the 3D engine. The proof set includes an earlier screenshot for comparison. Render tests start directly at encounters to exercise them without overwriting the player's progress.

## Limits

The build is a desktop browser action RPG. Physical GPU frame rates, mobile play, native UE packaging and a whole playthrough to the final ending remain unverified. The supplied references are more detailed than the real-time game. The guide has no facial performance capture, and some props are procedural. The two armoured bosses share their base rig. Nine Hindi lines use the existing English audio with Hindi subtitles.

The regular distribution uses a private hosted release and a portable edition. The editable project kit is for private use. Only distribute the models in an integrated game build. The original main branch and public Vercel release are separate.
