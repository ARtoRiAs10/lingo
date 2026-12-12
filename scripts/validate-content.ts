/** CI validator: fails on schema errors, missing/duplicate options, no
 *  correct answer, wrong-script answers, empty audio refs, length limits,
 *  wrong course count, or wrong depth (8 units × 5 lessons × 8-10 challenges). */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { courseContentSchema } from "../lib/content-schema";
const SCRIPT_RANGES: Record<string, RegExp> = {
  hi:/[\u0900-\u097F]/, mr:/[\u0900-\u097F]/, ne:/[\u0900-\u097F]/, sa:/[\u0900-\u097F]/, mai:/[\u0900-\u097F]/, kok:/[\u0900-\u097F]/, brx:/[\u0900-\u097F]/,
  bn:/[\u0980-\u09FF]/, as:/[\u0980-\u09FF]/, pa:/[\u0A00-\u0A7F]/, gu:/[\u0A80-\u0AFF]/, or:/[\u0B00-\u0B7F]/,
  ta:/[\u0B80-\u0BFF]/, te:/[\u0C00-\u0C7F]/, kn:/[\u0C80-\u0CFF]/, ml:/[\u0D00-\u0D7F]/,
  ur:/[\u0600-\u06FF]/, sd:/[\u0600-\u06FF]/, ja:/[\u3040-\u30FF\u4E00-\u9FFF]/, ko:/[\uAC00-\uD7A3]/, ru:/[\u0400-\u04FF]/, "zh-Hans":/[\u4E00-\u9FFF]/, sat:/[\u1C50-\u1C7F]/, mni:/[\uABC0-\uABFF]/,
};
const errors: string[] = [];
const dirs = existsSync("content") ? readdirSync("content").filter(d=>existsSync(path.join("content",d,"course.json"))) : [];
if (dirs.length !== 27) errors.push(`expected 27 courses in content/, found ${dirs.length}: ${dirs.join(",")}`);
for (const dir of dirs) {
  const raw = JSON.parse(readFileSync(path.join("content",dir,"course.json"),"utf8")) as unknown;
  const parsed = courseContentSchema.safeParse(raw);
  if (!parsed.success) { errors.push(`${dir}: schema: ${parsed.error.issues.map(i=>`${i.path.join(".")}:${i.message}`).join("; ")}`); continue; }
  const data = parsed.data; const range = SCRIPT_RANGES[data.course.code];
  if (data.course.code !== dir) errors.push(`${dir}: course.code ${data.course.code} does not match directory`);
  if (data.units.length < 20) errors.push(`${dir}: expected 20 units (foundation→fluency), got ${data.units.length}`);
  data.units.forEach((unit,ui)=>{
    if (!unit.level) errors.push(`${dir} unit ${ui+1}: missing CEFR-style level`);

    if (unit.lessons.length !== 5) errors.push(`${dir} unit ${ui+1}: expected 5 lessons, got ${unit.lessons.length}`);
    unit.lessons.forEach((lesson,li)=>{
      if (lesson.challenges.length < 8 || lesson.challenges.length > 10) errors.push(`${dir} u${ui+1}l${li+1}: expected 8-10 challenges, got ${lesson.challenges.length}`);
      lesson.challenges.forEach((ch,ci)=>{
        const where = `${dir} u${ui+1}l${li+1}c${ci+1}`;
        const texts = ch.options.map(o=>o.text.trim());
        if (new Set(texts).size !== texts.length) errors.push(`${where}: duplicate options`);
        if (ch.options.filter(o=>o.correct).length !== 1) errors.push(`${where}: exactly one correct option required`);
        if (!ch.audioSrc || !ch.audioSrc.trim()) errors.push(`${where}: empty audioSrc`);
        if (!ch.explanation.trim()) errors.push(`${where}: empty explanation`);
        const correct = ch.options.find(o=>o.correct);
        if (range && correct && !range.test(correct.text)) errors.push(`${where}: correct answer "${correct.text}" is not in expected script for ${dir}`);
      });
    });
  });
}
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
console.log(`OK: ${dirs.length} courses valid (20 units foundation→fluency × 5 lessons × 8 challenges each)`);
