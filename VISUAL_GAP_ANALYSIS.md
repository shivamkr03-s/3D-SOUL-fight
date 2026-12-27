# ASHEN REALM — Visual, Story & Audio Gap Analysis (V4 Report)

## 1. Inspected Host Hardware & Tooling (Verified)
- **Operating System:** Linux `4.19.0-gvisor` (`x86_64`)
- **CPU / Memory:** 4 logical CPUs, `4.0 GiB` RAM
- **Disk:** `756G` virtual filesystem
- **Audio Processing:** `/usr/bin/ffmpeg` and `ffprobe` available and used to master all 23 voice MP3s.
- **GPU & Native Tools:** **No dedicated GPU detected** (`nvidia-smi` absent), **no Unreal Engine 5 / UnrealBuildTool**, **no Blender**, **no Meshy AI CLI/plugin**. Browser verification runs on headless Chromium software WebGL2 (SwiftShader).
- **External Repo / Hosting Limits:** No GitHub or Vercel push access from this sandbox; Vercel deployment URL (`3-d-soul-fight-118f.vercel.app`) cannot be modified remotely from here. The browser edition remains fully build-ready for deployment (`npm run build`).
- **Physical Laptop GPU Constraint:** This session executes inside a remote Linux sandbox and cannot access a physical RTX 3050 GPU directly.

## 2. Reference Accessibility
- **Directly Inspected:** The 2 user-attached V3 target visual screenshots (6 panels: Opening story cinematic, Story character dialogues / Lyra, Boss introduction & combat, Realistic exploration, Ocean boss battle, Emotional final confrontation) and live running captures (`v4-title.png`, `v4-intro.png`, `v4-gameplay.png`, `v4-sanctuary.png`).
- **Inaccessible Links:** The external YouTube video (`youtu.be/EgxSL5SyuW8`) and `chatgpt.com/s/...` share links were not directly inspectable frame-by-frame in this environment.

## 3. V4 Story, Voice Acting, Audio & Cinematic Additions
- **23 Real Mastered Voice Acting MP3 Files (`1.68 MB` total):**
  - Synthesized via Gemini 3.8 TTS (`gemini-3.8-flash-lite-tts` & `gemini-3.8-flash-tts`) and mastered via `ffmpeg` character-specific EQ, pitch/chorus/reverb, and `loudnorm` normalization.
  - **English (`public/assets/audio/voice/en/` — 16/16 complete):** Full opening narration (4 scenes), Lyra (2 lines), Forgotten Blacksmith (2 lines), Ashen Wanderer vow, all 5 boss intros, Last Sovereign Phase II line, and Epilogue narrator.
  - **Hindi (`public/assets/audio/voice/hi/` — 7/16 native MP3s):** Complete Opening Intro (4 scenes), Lyra (2 lines), and Blacksmith greeting. Due to free-tier TTS quota (`10 requests/day` per model), the remaining 9 secondary boss/ending lines display native Hindi subtitles paired cleanly with the real English MP3 audio (`nativeAudio: false` in `voiceManifest.ts`, zero 404s).
- **5-Bus Adaptive Web Audio Engine (`src/game/audio.ts`):**
  - Separate `master`, `voice` (with automatic music/ambience ducking), `music` (adaptive multi-layer orchestral bed per mood: `menu`, `intro`, `explore`, `combat`, `boss_p1`, `boss_p2`, `victory`, `ending`), `ambience` (biome-tuned filtered noise: ash wind, forge roar, forest spores, blizzard, ocean swell), and `sfx` (thunder, bell tolls, UI ticks, terrain-aware footsteps, combat foley).
- **Decoupled Dialogue & Event System (`src/game/dialogueEngine.ts`):**
  - Priority interruption, queueing, one-shot `heardIds` deduplication, subtitle sync timer, EN/HI switching, history log (up to 40 lines), and clickable NPC choices (`4/4` dialogue tests passing; `16/16` total unit tests passing).
- **In-Engine Real-Time Cinematics & Story Characters (`src/game/models.ts`, `world.ts`, `engine.ts`, `CinematicOverlay.tsx`):**
  - **Opening Story Cinematic (4 Acts):** Letterbox framing, eclipse sky & cathedral sweep, synchronized narration subtitles, progress indicators, and `Skip Intro` (`Esc`/`Space`/`Enter`).
  - **Boss Introduction Cinematics (All 5 Bosses):** Low dramatic orbit camera, boss nameplate & title card, thunder & bell toll, synchronized boss dialogue, and skip support.
  - **New 3D Story Set Pieces:** Spectral hooded **Lyra** with floating orb, **Forgotten Blacksmith** with anvil & hammer, **fallen knight relics** (helm, planted sword, shield), towering carved **Obsidian Throne** flanked by twin blazing braziers behind the Last Sovereign, and **2 shipwrecked wooden galleys** in the Abyssal Coast ocean biome.
- **Upgraded Menus & Settings (`TitleScreen.tsx`, `HudOverlay.tsx`, `SanctuaryModal.tsx`):**
  - Title screen now offers `New Game` / `Continue`, `Watch Intro`, `Character`, `Settings`, `Controls`, `Credits`, and quick `EN / हिंदी` voice language switcher.
  - HUD includes active quest objective line and synchronized subtitle/choice panel.
  - Sanctuary adds `Cinematic` graphics tier, 5-bus audio mixer sliders, Voice Language & Subtitles toggles, `Story Log`, `Controls`, and `Credits` tabs.

## 4. Honest Internal Scorecard (Browser WebGL2 Edition)
Evaluated strictly from live running screenshots (`v4-title.png`, `v4-intro.png`, `v4-gameplay.png`, `v4-sanctuary.png`) and verified console output (`0 errors, 0 warnings`):

| Category | Max | V1 Baseline | V3 Reconstruction | V4 Current | Remaining Gap to Native UE5 / Studio |
| --- | ---: | ---: | ---: | ---: | --- |
| Character realism | 15 | 4 | 8 | 9 | Procedural lathe/primitive silhouettes (incl. Lyra & Smith) vs sculpted high-poly FBX + skin/hair/cloth sim |
| Environment realism | 20 | 5 | 12 | 14 | Added Obsidian Throne, shipwrecks & fallen relics; still lacks Nanite micro-geometry & sculpted terrain |
| Materials & textures | 15 | 5 | 11 | 11 | 256px derived Sobel normals vs authored 2K–4K Substance PBR + AO/parallax |
| Lighting & shadows | 15 | 6 | 10 | 11 | Single PCF shadow map + RoomEnvironment IBL vs Lumen GI + Virtual Shadow Maps |
| Character animations | 10 | 4 | 6 | 6 | Procedural rig rotations vs Mocap/Mixamo root-motion & facial lip-sync |
| Combat & VFX | 10 | 6 | 7 | 7 | Swept hit-detection + particles/slash ribbon vs Niagara GPU sparks/fluid smoke |
| Story, Voice & Audio | 10 | 2 | 3 | 8 | Real 23 mastered MP3 voices + 5-bus ducking score + cinematics; lacks 9 native HI boss lines & real recorded symphony |
| Interface presentation | 5 | 4 | 4 | 5 | Clean Souls-like HUD, letterbox cinematics, 9-tab Sanctuary, 0 console warnings |
| **Total** | **100** | **36 / 100** | **61 / 100** | **71 / 100** | **~20–25 pts gap requiring native UE5 + sculpted FBX/GLB + human studio voice/orchestra** |

## 5. Path to 90+/100 (Requires Local Windows GPU + Native Pipeline)
1. Open `/unreal/AshenRealm/AshenRealm.uproject` on a Windows RTX 3050 machine with Unreal Engine 5.4 and Visual Studio 2022.
2. Replace procedural meshes with sculpted 2K–4K PBR characters, bosses, gothic kits, and shipwrecks (Blender / Meshy AI / Fab) plus Poly Haven HDRIs.
3. Import Mixamo/authored locomotion and combat montages with `AnimNotify` states, plus MetaHuman facial animation for Lyra's close-up dialogues.
4. Generate the remaining 9 native Hindi boss/ending MP3s (once TTS daily quota resets or via ElevenLabs/studio voice talent) and optionally drop in licensed orchestral WAV/OGG stems for the 5-bus engine.
5. Enable Lumen GI, Nanite, Virtual Shadow Maps, TSR, and Niagara VFX scaled for RTX 3050 1080p.
