/** Idempotent course seeder: npm run db:seed -- --lang=ja  (repeatable) or no flag = all.
 *  Rebuilds one course's curriculum in FK order. The Neon HTTP driver has no
 *  interactive transactions, so atomicity is per-course rebuild + unique
 *  constraints; a failed run can simply be re-run safely. */
import "dotenv/config";
import { eq } from "drizzle-orm";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import path from "node:path";
import db from "../db/drizzle";
import { courses, units, lessons, challenges, challengeOptions } from "../db/schema";
import { courseContentSchema } from "../lib/content-schema";
async function seedOne(code: string) {
  const file = path.join("content", code, "course.json");
  const parsed = courseContentSchema.safeParse(JSON.parse(readFileSync(file,"utf8")));
  if (!parsed.success) throw new Error(`${code}: invalid content: ${parsed.error.issues.map(i=>i.message).join(", ")}`);
  const { course, units: unitData } = parsed.data;
  const [row] = await db.insert(courses).values(course).onConflictDoUpdate({ target: courses.code, set: course }).returning({ id: courses.id });
  await db.delete(units).where(eq(units.courseId, row.id)); // cascades lessons/challenges/options
  for (const u of unitData) {
    const [unit] = await db.insert(units).values({ title: u.title, description: u.description, order: u.order, level: u.level ?? 'foundation', courseId: row.id }).returning({ id: units.id });
    for (const l of u.lessons) {
      const [lesson] = await db.insert(lessons).values({ title: l.title, order: l.order, unitId: unit.id }).returning({ id: lessons.id });
      for (const ch of l.challenges) {
        const [challenge] = await db.insert(challenges).values({ lessonId: lesson.id, type: ch.type, question: ch.question, order: ch.order, explanation: ch.explanation, tag: ch.tag, romanization: ch.romanization ?? null, audioSrc: ch.audioSrc }).returning({ id: challenges.id });
        await db.insert(challengeOptions).values(ch.options.map(o=>({ challengeId: challenge.id, text: o.text, correct: o.correct, imageSrc: o.imageSrc ?? null, audioSrc: o.audioSrc ?? null, romanization: o.romanization ?? null })));
      }
    }
  }
  console.log(`seeded ${code} (course ${row.id})`);
}
async function main() {
  const langs = process.argv.filter(a=>a.startsWith("--lang=")).map(a=>a.split("=")[1]);
  const codes = langs.length ? langs : readdirSync("content").filter(d=>existsSync(path.join("content",d,"course.json")));
  for (const c of codes) await seedOne(c);
}
main().catch(e=>{ console.error(e instanceof Error? e.message:"seed failed"); process.exit(1); });
