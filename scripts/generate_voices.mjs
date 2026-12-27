import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { GoogleGenAI } from '@google/genai';

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.error('GEMINI_API_KEY is missing in environment.');
  process.exit(1);
}

const audioAi = new GoogleGenAI({
  apiKey,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: { 'User-Agent': 'aistudio-build' },
  },
});

const OUT_BASE = path.resolve('public/assets/audio/voice');
fs.mkdirSync(path.join(OUT_BASE, 'en'), { recursive: true });
fs.mkdirSync(path.join(OUT_BASE, 'hi'), { recursive: true });

// Verified voices from Gemini 3.8 TTS docs: Charon, Kore, Fenrir, Puck, Zephyr
const LINES = [
  // Opening Cinematic (4 scenes)
  {
    id: 'intro_01_kingdom',
    speaker: 'Narrator',
    voice: 'Charon',
    style: 'Deep, mature male baritone narrator, slow controlled dark fantasy cinematic delivery, mysterious atmosphere with subtle dramatic pause',
    en: 'There was a time when kings commanded the heavens, and men believed that death could be conquered.',
    hi: 'एक समय था जब राजा आकाश पर शासन करते थे, और मनुष्यों को विश्वास था कि मृत्यु को भी जीता जा सकता है।',
    fx: 'warm_baritone',
  },
  {
    id: 'intro_02_catastrophe',
    speaker: 'Narrator',
    voice: 'Charon',
    style: 'Solemn dark fantasy baritone narrator, somber and weighty with rising gravity',
    en: 'But when the sovereign reached beyond mortality, the flame consumed everything he swore to protect.',
    hi: 'परंतु जब सम्राट ने अमरता की सीमा लाँघी, तो उस ज्वाला ने वह सब भस्म कर दिया जिसकी रक्षा की उसने शपथ ली थी।',
    fx: 'warm_baritone',
  },
  {
    id: 'intro_03_awakening',
    speaker: 'Narrator',
    voice: 'Charon',
    style: 'Quiet, ominous, resolute dark fantasy narrator, slow measured cadence',
    en: 'Now, from the ashes of a forgotten age, one soul rises to challenge the darkness.',
    hi: 'अब, एक भूले हुए युग की राख से, एक आत्मा अंधकार को चुनौती देने के लिए उठ रही है।',
    fx: 'warm_baritone',
  },
  {
    id: 'intro_04_lyra',
    speaker: 'Lyra',
    voice: 'Kore',
    style: 'Calm, compassionate, mysterious female spirit guide, soft yet confident emotional delivery',
    en: 'Rise, wanderer. The kingdom remembers what you have forgotten.',
    hi: 'उठो, यात्री। यह राज्य आज भी याद रखता है, जो तुम भूल चुके हो।',
    fx: 'ethereal_soft',
  },

  // Hub NPCs (Lyra, Blacksmith, Ashen Wanderer)
  {
    id: 'lyra_campfire',
    speaker: 'Lyra',
    voice: 'Kore',
    style: 'Gentle, sorrowful yet reassuring female guide speaking beside a warm fire',
    en: 'Four seals bind the shattered throne. Reclaim them from the corrupted guardians, before the last ember dies.',
    hi: 'चार मुद्राएँ इस टूटे सिंहासन को बाँधे हुए हैं। अंतिम अंगारा बुझने से पहले उन भ्रष्ट संरक्षकों से उन्हें वापस लो।',
    fx: 'ethereal_soft',
  },
  {
    id: 'lyra_sovereign_truth',
    speaker: 'Lyra',
    voice: 'Kore',
    style: 'Emotional, somber whispered revelation with deep empathy',
    en: 'You were once his shield, his closest sworn knight. Only you can grant the Sovereign peace.',
    hi: 'तुम कभी उसकी ढाल थे, उसके सबसे विश्वासी शूरवीर। केवल तुम ही सम्राट को शांति दे सकते हो।',
    fx: 'ethereal_soft',
  },
  {
    id: 'blacksmith_greet',
    speaker: 'Blacksmith',
    voice: 'Fenrir',
    style: 'Elderly rugged weathered male blacksmith, deep gravelly textured conversational tone',
    en: 'Still breathing, eh? Bring me Ashen Shards and iron stones. I will temper steel sharp enough to break a god.',
    hi: 'अभी भी साँस चल रही है, हैं? मेरे लिए राख के टुकड़े और लोहे के पत्थर लाओ। मैं ऐसी तलवार गढ़ूँगा जो देवता को भी चीर दे।',
    fx: 'warm_grit',
  },
  {
    id: 'blacksmith_upgrade',
    speaker: 'Blacksmith',
    voice: 'Fenrir',
    style: 'Gruff satisfied elder craftsman, warm gravelly sigh of pride',
    en: 'A fine edge, forged in sorrow and fire. Carry it well, friend.',
    hi: 'उम्दा धार है, दुख और अग्नि में तपी हुई। इसे संभाल कर रखना, मित्र।',
    fx: 'warm_grit',
  },
  {
    id: 'wanderer_vow',
    speaker: 'Ashen Wanderer',
    voice: 'Puck',
    style: 'Restrained, low, weary yet determined warrior male voice, emotionally grounded',
    en: 'I remember the bells... and the crown burning in the dark. I will finish what began here.',
    hi: 'मुझे वे घंटियाँ याद हैं... और अंधकार में जलता हुआ वह मुकुट। जो यहाँ शुरू हुआ था, उसे मैं ही पूरा करूँगा।',
    fx: 'dry_warrior',
  },

  // Boss Introductions
  {
    id: 'boss_iron_colossus',
    speaker: 'The Iron Colossus',
    voice: 'Fenrir',
    style: 'Massive towering metallic foundry guardian, very deep heavy slow intimidating voice',
    en: 'Another soul comes seeking salvation. The forge shall claim you, as it claimed all others.',
    hi: 'एक और आत्मा मुक्ति की तलाश में आई है। यह भट्ठी तुम्हें भी निगल जाएगी, जैसे उसने बाकियों को निगला।',
    fx: 'iron_colossus',
  },
  {
    id: 'boss_forest_king',
    speaker: 'The Hollow Forest King',
    voice: 'Puck',
    style: 'Ancient eerie whispering monarch of roots, slow hollow tragic supernatural delivery',
    en: 'These roots remember every oath your kind has broken.',
    hi: 'ये जड़ें तुम्हारी जाति की तोड़ी हुई हर शपथ को याद रखती हैं।',
    fx: 'forest_whisper',
  },
  {
    id: 'boss_frozen_titan',
    speaker: 'The Frozen Titan',
    voice: 'Fenrir',
    style: 'Monumental slow glacier giant, mournful booming glacial voice',
    en: 'Even eternity could not silence the pain of this kingdom.',
    hi: 'अनंत काल भी इस राज्य की पीड़ा को शांत नहीं कर सका।',
    fx: 'glacier_echo',
  },
  {
    id: 'boss_abyssal_leviathan',
    speaker: 'The Abyssal Leviathan',
    voice: 'Charon',
    style: 'Colossal ancient sea monster, cavernous booming supernatural ominous voice',
    en: 'The sea has swallowed kingdoms greater than yours.',
    hi: 'समुद्र ने तुमसे भी कहीं महान साम्राज्यों को निगल लिया है।',
    fx: 'ocean_abyss',
  },
  {
    id: 'boss_last_sovereign',
    speaker: 'The Last Sovereign',
    voice: 'Charon',
    style: 'Regal, tragic, heartbroken yet authoritative fallen king speaking to an old friend',
    en: 'You return at last. Tell me, old friend — was our kingdom worth saving?',
    hi: 'तुम आखिरकार लौट ही आए। बताओ, पुराने मित्र — क्या हमारा राज्य बचाने लायक था?',
    fx: 'cathedral_king',
  },
  {
    id: 'boss_sovereign_phase2',
    speaker: 'The Last Sovereign',
    voice: 'Charon',
    style: 'Raw grief turning into fierce desperate power, soaring tragic king voice',
    en: 'Then let the eclipse witness us both! Rise, Eternal Flame!',
    hi: 'तो फिर इस ग्रहण को हम दोनों का साक्षी बनने दो! जाग उठ, अनंत ज्वाला!',
    fx: 'cathedral_king',
  },

  // Victory / Ending Sequence
  {
    id: 'ending_sovereign',
    speaker: 'The Last Sovereign',
    voice: 'Charon',
    style: 'Fading whisper of a dying king finding peace and forgiveness',
    en: 'At last... the embers cool. Thank you, my faithful knight.',
    hi: 'अंततः... अंगारे ठंडे हो रहे हैं। धन्यवाद, मेरे निष्ठावान शूरवीर।',
    fx: 'cathedral_king',
  },
  {
    id: 'ending_narrator',
    speaker: 'Narrator',
    voice: 'Charon',
    style: 'Peaceful reflective cinematic baritone narrator closing an epic dark fantasy tale',
    en: 'The crown fell to dust, and dawn touched the broken stones once more. Yet in the quiet ash, memory endures.',
    hi: 'मुकुट धूल में मिल गया, और टूटे पत्थरों पर फिर से भोर की किरण पड़ी। फिर भी इस शांत राख में, स्मृतियाँ जीवित हैं।',
    fx: 'warm_baritone',
  },
];

function fxFilter(fx) {
  switch (fx) {
    case 'warm_baritone':
      return 'aresample=24000,lowshelf=g=4:f=120,highshelf=g=-1:f=6000,aecho=0.8:0.72:45:0.16';
    case 'ethereal_soft':
      return 'aresample=24000,highpass=f=120,aecho=0.8:0.86:90|180:0.22|0.12';
    case 'warm_grit':
      return 'aresample=24000,lowshelf=g=3:f=160,equalizer=f=1800:t=q:w=1.2:g=2';
    case 'dry_warrior':
      return 'aresample=24000,lowshelf=g=2.5:f=140,aecho=0.8:0.5:28:0.1';
    case 'iron_colossus':
      return 'asetrate=24000*0.76,aresample=24000,atempo=1.18,flanger=delay=4:depth=2:speed=0.6,lowshelf=g=6:f=110,aecho=0.8:0.82:70|150:0.28|0.16';
    case 'forest_whisper':
      return 'asetrate=24000*0.86,aresample=24000,atempo=1.08,chorus=0.6:0.85:45|60:0.35|0.25:0.25|0.4:1.6|2.1,aecho=0.8:0.88:110|210:0.28|0.16';
    case 'glacier_echo':
      return 'asetrate=24000*0.78,aresample=24000,atempo=1.14,lowshelf=g=5:f=100,aecho=0.8:0.9:140|280:0.32|0.18';
    case 'ocean_abyss':
      return 'asetrate=24000*0.72,aresample=24000,atempo=1.18,lowpass=f=3200,lowshelf=g=8:f=95,aecho=0.8:0.92:160|320:0.36|0.22';
    case 'cathedral_king':
      return 'asetrate=24000*0.92,aresample=24000,atempo=1.04,lowshelf=g=3:f=130,aecho=0.8:0.86:95|190:0.24|0.14';
    default:
      return 'aresample=24000';
  }
}

async function generateOne(line, lang) {
  const mp3Path = path.join(OUT_BASE, lang, `${line.id}.mp3`);
  if (fs.existsSync(mp3Path) && fs.statSync(mp3Path).size > 2000) {
    const dur = Number(
      execFileSync('ffprobe', [
        '-v', 'error', '-show_entries', 'format=duration',
        '-of', 'default=noprint_wrappers=1:nokey=1', mp3Path,
      ], { encoding: 'utf8' }).trim()
    );
    return { ok: true, skipped: true, dur };
  }

  const text = lang === 'hi' ? line.hi : line.en;
  const languageCode = lang === 'hi' ? 'hi-IN' : 'en-US';
  let lastErr;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await audioAi.interactions.create({
        model: 'gemini-3.8-flash-lite-tts',
        input: [
          {
            type: 'text',
            text,
            annotations: [{ type: 'speech_metadata', style: line.style }],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [{ language: languageCode, voice: line.voice }],
        },
        store: false,
      });
      const b64 = res.output_audio?.data;
      if (!b64) throw new Error('No output_audio.data returned');
      const tmpWav = path.join(OUT_BASE, lang, `${line.id}.tmp.wav`);
      fs.writeFileSync(tmpWav, Buffer.from(b64, 'base64'));
      execFileSync('ffmpeg', [
        '-y', '-loglevel', 'error',
        '-i', tmpWav,
        '-af', `${fxFilter(line.fx)},loudnorm=I=-16:TP=-1.5:LRA=11`,
        '-codec:a', 'libmp3lame', '-b:a', '64k', '-ac', '1',
        mp3Path,
      ]);
      fs.unlinkSync(tmpWav);
      const dur = Number(
        execFileSync('ffprobe', [
          '-v', 'error', '-show_entries', 'format=duration',
          '-of', 'default=noprint_wrappers=1:nokey=1', mp3Path,
        ], { encoding: 'utf8' }).trim()
      );
      return { ok: true, skipped: false, dur };
    } catch (err) {
      lastErr = err;
      await new Promise((r) => setTimeout(r, 800 * attempt));
    }
  }
  throw lastErr;
}

async function main() {
  const manifest = {};
  const tasks = [];
  for (const line of LINES) {
    manifest[line.id] = {
      id: line.id,
      speaker: line.speaker,
      en: { text: line.en, url: `/assets/audio/voice/en/${line.id}.mp3`, durationSec: 4 },
      hi: { text: line.hi, url: `/assets/audio/voice/hi/${line.id}.mp3`, durationSec: 4 },
    };
    tasks.push({ line, lang: 'en' });
    tasks.push({ line, lang: 'hi' });
  }

  let done = 0;
  let idx = 0;
  const concurrency = 4;
  async function worker() {
    while (idx < tasks.length) {
      const cur = tasks[idx++];
      const result = await generateOne(cur.line, cur.lang);
      manifest[cur.line.id][cur.lang].durationSec = Number(result.dur.toFixed(2));
      done++;
      console.log(`[${done}/${tasks.length}] ${cur.lang}/${cur.line.id}.mp3 (${result.dur.toFixed(2)}s)${result.skipped ? ' cached' : ''}`);
    }
  }
  await Promise.all(Array.from({ length: concurrency }, () => worker()));

  const tsOut = `// Auto-generated by scripts/generate_voices.mjs using Gemini 3.8 TTS + ffmpeg mastering
export interface LocalizedVoiceLine {
  text: string;
  url: string;
  durationSec: number;
}

export interface VoiceManifestEntry {
  id: string;
  speaker: string;
  en: LocalizedVoiceLine;
  hi: LocalizedVoiceLine;
}

export const VOICE_MANIFEST: Record<string, VoiceManifestEntry> = ${JSON.stringify(manifest, null, 2)};
`;
  fs.writeFileSync(path.resolve('src/game/voiceManifest.ts'), tsOut);
  const enSize = fs.readdirSync(path.join(OUT_BASE, 'en')).reduce((s, f) => s + fs.statSync(path.join(OUT_BASE, 'en', f)).size, 0);
  const hiSize = fs.readdirSync(path.join(OUT_BASE, 'hi')).reduce((s, f) => s + fs.statSync(path.join(OUT_BASE, 'hi', f)).size, 0);
  console.log(`Done! EN=${(enSize / 1024).toFixed(0)}KB, HI=${(hiSize / 1024).toFixed(0)}KB, total=${((enSize + hiSize) / 1024).toFixed(0)}KB`);
}

main().catch((err) => {
  console.error('Voice generation failed:', err);
  process.exit(1);
});
