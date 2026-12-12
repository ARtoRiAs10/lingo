/** TTS pipeline: generates one MP3 per challenge audioSrc via Google Cloud
 *  Text-to-Speech when GOOGLE_TTS_API_KEY is set; otherwise reports how many
 *  clips are missing (the app falls back to browser speechSynthesis).
 *  Output dir: TTS_OUTPUT_DIR (default ./public). Upload to R2/S3/Blob and
 *  point audioSrc URLs at the bucket in a follow-up content pass.
 *  Language coverage notes: Google voices exist for most major locales;
 *  Santali, Bodo, Konkani, Maithili, Sindhi and Manipuri (Meitei) have no
 *  good Google/cloud voice — those courses rely on speechSynthesis fallback
 *  (often unavailable too) and are labelled Beta. See docs/CONTENT_REVIEW.md. */
import { existsSync, readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
async function main() {
  const key = process.env.GOOGLE_TTS_API_KEY; const outDir = process.env.TTS_OUTPUT_DIR ?? "public";
  let total = 0, done = 0;
  for (const code of readdirSync("content")) {
    const file = path.join("content", code, "course.json"); if (!existsSync(file)) continue;
    const data = JSON.parse(readFileSync(file,"utf8")) as { course:{ttsLocale?:string}; units:{lessons:{challenges:{audioSrc:string;options:{text:string;correct:boolean}[]}[]}[]}[] };
    for (const u of data.units) for (const l of u.lessons) for (const ch of l.challenges) {
      total++;
      if (!key) continue;
      const text = ch.options.find(o=>o.correct)?.text ?? ""; if (!text) continue;
      const target = path.join(outDir, ch.audioSrc); mkdirSync(path.dirname(target), { recursive: true });
      if (existsSync(target)) { done++; continue; }
      const res = await fetch(`https://texttospeech.googleapis.com/v1/text:synthesize?key=${key}`, { method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify({ input:{text}, voice:{ languageCode: data.course.ttsLocale ?? "en-US" }, audioConfig:{ audioEncoding:"MP3" } }) });
      if (!res.ok) continue;
      const json = (await res.json()) as { audioContent?: string };
      if (json.audioContent) { writeFileSync(target, Buffer.from(json.audioContent, "base64")); done++; }
    }
  }
  console.log(`audio: ${done}/${total} clips present${key ? "" : " (GOOGLE_TTS_API_KEY unset — speechSynthesis fallback will be used)"}`);
}
main().catch(e=>{ console.error(e); process.exit(1); });
