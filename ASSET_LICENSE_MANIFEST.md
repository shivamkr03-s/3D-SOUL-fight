# ASHEN REALM — Asset License Manifest

All assets bundled in this repository are **original / generated for this project** with no proprietary commercial game files or copyrighted dialogue copied.

| Asset | Location | Source / License |
| --- | --- | --- |
| English Voice Acting Pack (16/16 MP3s) | `/public/assets/audio/voice/en/*.mp3` | Original dialogue synthesized via Gemini 3.8 TTS & mastered with `ffmpeg` |
| Hindi Voice Acting Pack (7/16 native MP3s) | `/public/assets/audio/voice/hi/*.mp3` | Original Hindi dialogue synthesized via Gemini 3.8 TTS & mastered with `ffmpeg` (remaining 9 secondary boss/ending lines display Hindi subtitles with English MP3 fallback due to free-tier 10/day TTS quota) |
| Voice Manifest & Timing Metadata | `/src/game/voiceManifest.ts` | Generated from `ffprobe`-measured durations of local MP3 files |
| Cobblestone PBR Albedo | `/src/assets/images/tex_stone_cobble_*.jpg` | Original generated image asset for this project |
| Ruined Masonry PBR Albedo | `/src/assets/images/tex_ruined_masonry_*.jpg` | Original generated image asset for this project |
| Ash Ground PBR Albedo | `/src/assets/images/tex_ash_ground_*.jpg` | Original generated image asset for this project |
| Hammered Plate Steel PBR Albedo | `/src/assets/images/tex_armor_steel_*.jpg` | Original generated image asset for this project |
| Mossy Gothic Stone Wall PBR Albedo | `/src/assets/images/tex_gothic_wall_*.jpg` | Original generated image asset for this project |
| Gnarled Oak Bark PBR Albedo | `/src/assets/images/tex_forest_bark_*.jpg` | Original generated image asset for this project |
| Woven Crimson Wool Cloth PBR Albedo | `/src/assets/images/tex_cloth_banner_*.jpg` | Original generated image asset for this project |
| Normal & Roughness Maps | Runtime offscreen canvas in `/src/game/textures.ts` | Procedural derivation from project albedo maps |
| 3D Characters, NPCs, Bosses, Throne, Shipwrecks | `/src/game/models.ts`, `/src/game/world.ts` | Original procedural Three.js geometry (incl. Lyra, Forgotten Blacksmith, Obsidian Throne, Abyssal shipwrecks, fallen knight relics) |
| GLSL Shaders (Sky, Lava, Ocean, Fire, Mist, Rays) | `/src/game/shaders.ts` | Original project GLSL code |
| Adaptive 5-Bus Score, Ambience & SFX | `/src/game/audio.ts` | Original Web Audio synthesis (master, ducked voice, orchestral score, biome ambience, SFX) |
| UE 5.4 C++ Project Scaffold | `/unreal/AshenRealm/` | Original project source code (Apache-2.0 compatible) |
| Fonts | Google Fonts (`Cinzel`, `Source Serif 4`, `JetBrains Mono`) | Open Font License (OFL) |
