# Ashen Realm V5 — The Last Sovereign

Third-person action RPG built with Three.js, TypeScript and React. Start a new game to see the opening cinematic. Press Space to jump into the courtyard. The Travel tab in the character menu opens the other four realms. Clearing their bosses weakens the Last Sovereign.

## Play and develop

The hosted game and standalone HTML include the processed assets and the original music. Open the downloaded HTML in a recent desktop browser. Hardware acceleration gives the full lighting and shadow pass. Progress saves locally for each origin. Switching between the website and a local copy can start a separate save.

For development use Node 24 and run `npm ci` and `npm run dev`. Run `npm run lint`, `npm test` and `npm run build` to verify the project. With the licensed data available, `npm run portable` creates a self-contained HTML edition. The automated scene check is `node --import tsx scripts/scene-check.mjs`.

## Asset pipeline

The public development branch excludes the private game archive. Keep the private build and its packed character data out of public source repositories. A default checkout runs the original articulated characters with the public CC0 scenery models. The private Site and the standalone edition include the full build. The private hosted project keeps the editable source next to the compiled game. The private development kit contains a ready-to-run game project. Run npm ci followed by npm run dev from its root.

To rebuild the pack from licensed inputs, put the three Bento character folders, the Eightfold Archive Models folder and the Poly Haven files in the parent directory of this checkout. The exact paths and chosen variants are in `scripts/cook-realm.mjs`. Poly Haven glTF assets live under `ph/<asset_id>/<asset_id>.gltf` with their dependencies. The three surface sets use `ph/<asset_id>/<asset_id>_<channel>.jpg`. Use the 1K Bellapais Abbey Ruins HDR. Run `npm run cook` to compile the game archive and the matching lower-detail indices. Clear the private `licensed/production` cache when changing original assets. Run `node scripts/notices.mjs` after updating dependencies. Keep raw assets outside public repositories.

## Playable features

- The knight carries a sword attached to an animated wrist and a cloth mantle anchored to the upper spine. Gear changes affect weapon geometry and armour colours.
- The five boss fights use distinct models or equipment. The Frozen Titan and Sovereign share the knight skeleton. Hold Ctrl to block and use Q just before impact to parry.
- The courtyard, foundry, woodland, ice ruins and coast have different scenery, fog, weather, enemies and local lighting.
- Music and ambience respond to play. English has 16 voiced lines. Hindi has 7 voiced lines and 9 translated lines with English audio.

## Visual checks

For a native Linux regression pass install the optional test dependency with `npm install --no-save node-gles-webgl2@0.5.2`. Run `node --import tsx scripts/webgl-check.mjs` for 1280 × 720 renders and `node --import tsx scripts/duel-check.mjs` for a scripted close-range encounter. The film uses 14 frames per second from the fixed-step simulation. The engine runs independently of the React display and the score is mixed separately.

## Controls

- `WASD` / Arrows — Move
- Mouse Drag — Orbit Camera (`Scroll` to zoom)
- `LMB` / `J` — Light Attack (3-hit combo)
- `RMB` / `K` — Heavy Attack
- `Space` / `Shift` — Dodge Roll (i-frames)
- `Q` — Parry
- `C` / `Ctrl` — Shield Block
- `R` — Cast Equipped Spell (`1–4` to switch spell)
- `F` — Drink Crimson Flask
- `Tab` / `MMB` — Lock-On Target
- `E` — Rest at Bonfire / Claim Relic Shrine
- `I` / `B` — Character, Equipment & Fast Travel Menu
- `M` — Mute / Unmute Audio
- `Esc` / `P` — Pause

## Public V5 model edition

The default GitHub and Vercel build is self-contained and needs **no restricted third-party character archive**. It loads eight independently redistributable, mesh-optimized Poly Haven CC0 scenery GLBs from `public/assets/world/open-models/` (including the cathedral door, statue, rocks, tree, fir, fern and hammer). The original articulated characters, enemies and bosses in `src/game/models.ts` continue to run the existing movement and gameplay animations. The visual quality of these original characters is simpler than the separately licensed private cast.

For development and re-use, `models/original-cast/` includes twelve editable GLB snapshots of the actual original in-game character meshes: Fallen Knight, four enemy types, all five bosses, Lyra and the blacksmith. Named groups expose their assembly. The GLBs are snapshots, not skinned animation clips; real-time animation is implemented by the game's original runtime. Regenerate them with `node --import tsx scripts/export-original-cast.mjs`. Rebuild the public scenery compatibility detail data using `node scripts/bake-lod.mjs --open`.

Run `npm ci`, `npm test`, `npm run lint`, `npm run build` and `npm run portable`. The scene-check script can now exercise the public edition without private model files.

The separately licensed private visual edition remains available to its authorized owner, unchanged. With licensed local input archives, use `VITE_ASHEN_PRIVATE_MODELS=1 npm run dev` (or the same flag for a private build). Do not commit or publish the restricted character archive, its detail data, third-party meshes or private playtest captures.
