#!/usr/bin/env node
/**
 * Generate the StarNomina voice-guide audio files with ElevenLabs.
 *
 *   node scripts/generate-voice.mjs            # only new / changed phrases
 *   node scripts/generate-voice.mjs --force    # regenerate everything
 *   node scripts/generate-voice.mjs --only welcome,order_step1
 *
 * Reads ELEVENLABS_API_KEY (required) and optionally ELEVENLABS_VOICE_ID,
 * ELEVENLABS_VOICE_ID_FR / _EN / _AR, ELEVENLABS_MODEL (+ _FR / _EN / _AR) from the environment
 * or from web/.env.dev / web/.env (values are never printed).
 *
 * Output: public/voice/<lang>/<id>.mp3 + public/voice/manifest.json
 * The manifest stores a hash of each text so edited phrases get regenerated,
 * and tells the browser which files exist (missing ones fall back to the
 * browser's built-in voice).
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PHRASES = JSON.parse(fs.readFileSync(path.join(ROOT, "src/lib/voice-guide/phrases.json"), "utf8"));
const OUT_DIR = path.join(ROOT, "public/voice");
const MANIFEST = path.join(OUT_DIR, "manifest.json");
const LANGS = ["fr", "en", "ar"];

// ── env (process.env wins, then .env.dev, then .env) ──
function loadEnvFile(file) {
  const p = path.join(ROOT, file);
  if (!fs.existsSync(p)) return;
  for (const line of fs.readFileSync(p, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!m || process.env[m[1]] !== undefined) continue;
    process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}
loadEnvFile(".env.dev");
loadEnvFile(".env");

const API_KEY = process.env.ELEVENLABS_API_KEY;
if (!API_KEY) {
  console.error("✖ ELEVENLABS_API_KEY manquant. Ajoutez-le dans web/.env.dev (ELEVENLABS_API_KEY=...)");
  process.exit(1);
}
// "Sarah" — soft, warm premade female voice. Override per language if you pick another in the Voice Library.
const DEFAULT_VOICE = process.env.ELEVENLABS_VOICE_ID || "EXAVITQu4vr4xnSDxMaL";
const voiceFor = (lang) => process.env[`ELEVENLABS_VOICE_ID_${lang.toUpperCase()}`] || DEFAULT_VOICE;
const MODEL = process.env.ELEVENLABS_MODEL || "eleven_multilingual_v2";
const modelFor = (lang) => process.env[`ELEVENLABS_MODEL_${lang.toUpperCase()}`] || MODEL;

const args = process.argv.slice(2);
const FORCE = args.includes("--force");
const onlyIdx = args.indexOf("--only");
const ONLY = onlyIdx >= 0 ? new Set((args[onlyIdx + 1] || "").split(",").filter(Boolean)) : null;

const manifest = fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, "utf8")) : {};
const hash = (s) => crypto.createHash("sha1").update(s).digest("hex").slice(0, 12);

async function tts(text, lang) {
  const voice = voiceFor(lang);
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_128`, {
    method: "POST",
    headers: { "xi-api-key": API_KEY, "Content-Type": "application/json", Accept: "audio/mpeg" },
    body: JSON.stringify({
      text,
      model_id: modelFor(lang),
      voice_settings: { stability: 0.45, similarity_boost: 0.8, style: 0.3, use_speaker_boost: true },
    }),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`ElevenLabs ${res.status}: ${body.slice(0, 300)}`);
  }
  return { buf: Buffer.from(await res.arrayBuffer()), voice };
}

let made = 0, skipped = 0, failed = 0;
for (const [id, texts] of Object.entries(PHRASES)) {
  if (ONLY && !ONLY.has(id)) continue;
  for (const lang of LANGS) {
    const text = texts[lang];
    if (!text) continue;
    const file = path.join(OUT_DIR, lang, `${id}.mp3`);
    const h = hash(`${modelFor(lang)}|${voiceFor(lang)}|${text}`);
    if (!FORCE && manifest[lang]?.[id] === h && fs.existsSync(file)) { skipped++; continue; }
    try {
      const { buf } = await tts(text, lang);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, buf);
      (manifest[lang] ??= {})[id] = h;
      made++;
      console.log(`✔ ${lang}/${id}.mp3 (${(buf.length / 1024).toFixed(0)} KB)`);
    } catch (e) {
      failed++;
      console.error(`✖ ${lang}/${id}: ${e.message}`);
    }
  }
}
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + "\n");
console.log(`\n${made} généré(s), ${skipped} inchangé(s), ${failed} échec(s).`);
process.exit(failed ? 1 : 0);
