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
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const OUT_BASE = path.resolve('public/assets/audio/voice');

const MISSING_PRIORITY = [
  {
    id: 'intro_03_awakening',
    lang: 'en',
    voice: 'Charon',
    style: 'Quiet, ominous, resolute dark fantasy baritone narrator, slow measured cadence with natural breath',
    text: 'Now, from the ashes of a forgotten age, one soul rises to challenge the darkness.',
    fx: 'warm_baritone',
  },
  {
    id: 'boss_iron_colossus',
    lang: 'en',
    voice: 'Fenrir',
    style: 'Massive towering metallic foundry guardian, very deep heavy slow intimidating voice',
    text: 'Another soul comes seeking salvation. The forge shall claim you, as it claimed all others.',
    fx: 'iron_colossus',
  },
  {
    id: 'boss_forest_king',
    lang: 'en',
    voice: 'Puck',
    style: 'Ancient eerie whispering monarch of roots, slow hollow tragic supernatural delivery',
    text: 'These roots remember every oath your kind has broken.',
    fx: 'forest_whisper',
  },
  {
    id: 'boss_frozen_titan',
    lang: 'en',
    voice: 'Fenrir',
    style: 'Monumental slow glacier giant, mournful booming glacial voice',
    text: 'Even eternity could not silence the pain of this kingdom.',
    fx: 'glacier_echo',
  },
  {
    id: 'boss_abyssal_leviathan',
    lang: 'en',
    voice: 'Charon',
    style: 'Colossal ancient sea monster, cavernous booming supernatural ominous voice',
    text: 'The sea has swallowed kingdoms greater than yours.',
    fx: 'ocean_abyss',
  },
  {
    id: 'boss_last_sovereign',
    lang: 'en',
    voice: 'Charon',
    style: 'Regal, tragic, heartbroken yet authoritative fallen king speaking to an old friend',
    text: 'You return at last. Tell me, old friend — was our kingdom worth saving?',
    fx: 'cathedral_king',
  },
  {
    id: 'boss_sovereign_phase2',
    lang: 'en',
    voice: 'Charon',
    style: 'Raw grief turning into fierce desperate power, soaring tragic king voice',
    text: 'Then let the eclipse witness us both! Rise, Eternal Flame!',
    fx: 'cathedral_king',
  },
  {
    id: 'ending_narrator',
    lang: 'en',
    voice: 'Charon',
    style: 'Peaceful reflective cinematic baritone narrator closing an epic dark fantasy tale',
    text: 'The crown fell to dust, and dawn touched the broken stones once more. Yet in the quiet ash, memory endures.',
    fx: 'warm_baritone',
  },
  {
    id: 'blacksmith_upgrade',
    lang: 'en',
    voice: 'Fenrir',
    style: 'Gruff satisfied elder craftsman, warm gravelly sigh of pride',
    text: 'A fine edge, forged in sorrow and fire. Carry it well, friend.',
    fx: 'warm_grit',
  },
  {
    id: 'wanderer_vow',
    lang: 'en',
    voice: 'Puck',
    style: 'Restrained, low, weary yet determined warrior male voice, emotionally grounded',
    text: 'I remember the bells... and the crown burning in the dark. I will finish what began here.',
    fx: 'dry_warrior',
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

async function generateOne(item) {
  const mp3Path = path.join(OUT_BASE, item.lang, `${item.id}.mp3`);
  if (fs.existsSync(mp3Path) && fs.statSync(mp3Path).size > 2000) {
    console.log(`SKIP (exists): ${item.lang}/${item.id}.mp3`);
    return;
  }
  const res = await audioAi.interactions.create({
    model: 'gemini-3.8-flash-tts',
    input: [
      {
        type: 'text',
        text: item.text,
        annotations: [{ type: 'speech_metadata', style: item.style }],
      },
    ],
    response_format: { type: 'audio' },
    generation_config: {
      speech_config: [{ language: item.lang === 'hi' ? 'hi-IN' : 'en-US', voice: item.voice }],
    },
    store: false,
  });
  const b64 = res.output_audio?.data;
  if (!b64) throw new Error(`No audio data for ${item.id}`);
  const tmpWav = path.join(OUT_BASE, item.lang, `${item.id}.tmp.wav`);
  fs.writeFileSync(tmpWav, Buffer.from(b64, 'base64'));
  execFileSync('ffmpeg', [
    '-y', '-loglevel', 'error',
    '-i', tmpWav,
    '-af', `${fxFilter(item.fx)},loudnorm=I=-16:TP=-1.5:LRA=11`,
    '-codec:a', 'libmp3lame', '-b:a', '64k', '-ac', '1',
    mp3Path,
  ]);
  fs.unlinkSync(tmpWav);
  const dur = Number(execFileSync('ffprobe', [
    '-v', 'error', '-show_entries', 'format=duration',
    '-of', 'default=noprint_wrappers=1:nokey=1', mp3Path,
  ], { encoding: 'utf8' }).trim());
  console.log(`OK: ${item.lang}/${item.id}.mp3 (${dur.toFixed(2)}s)`);
}

async function main() {
  for (const item of MISSING_PRIORITY) {
    try {
      await generateOne(item);
    } catch (e) {
      console.error(`ERR ${item.id}:`, e?.status || '', e?.message || e);
      if (e?.status === 429) {
        console.log('Stopping on 429 rate limit.');
        break;
      }
    }
  }
}

main();
