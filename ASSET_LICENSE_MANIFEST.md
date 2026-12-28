# ASHEN REALM — Asset License Manifest

## V5 game build

The character and environment pack is integrated in the playable build. The model licences remain with the suppliers. Source releases omit the restricted archive, source meshes, animation packs, character textures and build caches. The project's reference screenshots are excluded from the playable release.

| Content | Origin | Usage |
| --- | --- | --- |
| Armoured knight, goblin, witch, weapons and motion clips | [Bento Pack knight](https://darkplates.itch.io/dark-fantasy-knight-free), [goblin](https://darkplates.itch.io/dark-fantasy-goblin-free), [witch](https://darkplates.itch.io/dark-fantasy-witch-free) | Direct game licence, packed end product only. The creator reports generative tools and third-party motions. |
| Drowned Bellwarden, Graft Aurochs, Ossuary Regent | [The Eightfold Archive](https://darkplates.itch.io/the-eightfold-archive) by Bento Models | Commercial asset licence v1.0, integrated gameplay only. No model redistribution. |
| Statue, tree trunk, mossy rocks, cliff, castle door, hammer, fern and fir | [Poly Haven](https://polyhaven.com/) | CC0. Asset IDs in the build script. |
| Mossy cobblestone, castle brick, medieval blocks and Bellapais Abbey Ruins radiance | [Poly Haven](https://polyhaven.com/) | CC0. Three sets of colour, normal and packed material maps plus the HDR environment. |
| Sovereign menu artwork | Original AI-generated image for this project | Title artwork only. All combat frames use the 3D engine. |
| Last Vigil | Original instrumental generated with OpenAI Sound for this game | Music bus with volume changes during encounters and dialogue |
| UI libraries | React, React DOM, Three.js, Lucide, meshoptimizer, Cinzel, Source Serif 4 and JetBrains Mono | See the bundled licence notices, including the font licences. |

## Public 3D model edition

| Public model files | Origin / permission |
| --- | --- |
| `public/assets/world/open-models/{fir,statue,door,stone,fern,cliff,tree,hammer}.glb` | Independently processed [Poly Haven CC0 assets](https://polyhaven.com/license). Exact asset IDs, URLs, byte sizes and SHA-256 checksums are in the neighboring manifest.json. No licensed character material is included. |
| `public/assets/world/open-models/open-detail.bin` | Rebuilt compatibility indices using only the eight CC0 GLBs. |
| `models/original-cast/*.glb` | Exported from original project character builders and original procedural/project materials, with no external skeletal data, source meshes or animation clips. Their live equivalents run from the original source. |

The restricted Bento/Eightfold assets listed above are **not part of the public repository**, and remain unavailable to the public build. The original project runtime and CC0 scenery provide a complete independent playable edition.

## Existing project assets and fallback systems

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
| Fallback characters, throne and shipwrecks | `/src/game/models.ts`, `/src/game/world.ts` | Original procedural Three.js geometry (incl. Lyra, Forgotten Blacksmith, Obsidian Throne, Abyssal shipwrecks, fallen knight relics) |
| GLSL Shaders (Sky, Lava, Ocean, Fire, Mist, Rays) | `/src/game/shaders.ts` | Original project GLSL code |
| Adaptive 5-Bus Score, Ambience & SFX | `/src/game/audio.ts` | Original Web Audio synthesis (master, ducked voice, orchestral score, biome ambience, SFX) |
| UE 5.4 C++ Project Scaffold | `/unreal/AshenRealm/` | Original project source code (Apache-2.0 compatible) |
| Fonts | Google Fonts (`Cinzel`, `Source Serif 4`, `JetBrains Mono`) | Open Font License (OFL) |
