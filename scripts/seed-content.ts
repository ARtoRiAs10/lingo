/** Idempotent course seeder: npm run db:seed -- --lang=ja (repeatable) or no flag = all.
 *  Batched inserts (units → lessons → challenges → options, mapped by order keys) so a full
 *  27-course rebuild is ~4 queries per course level instead of per-row round trips.
 *  The Neon HTTP driver has no interactive transactions; a failed run is simply re-run safely. */
import "dotenv/config";
import { eq } from "drizzle-orm";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import path from "node:path";
import db from "../db/drizzle";
import { courses, units, lessons, challenges, challengeOptions } from "../db/schema";
import { courseContentSchema, type CourseContent } from "../lib/content-schema";

const CHUNK = 500;
async function insertMany<T, R>(rows: T[], run: (chunk: T[]) => Promise<R[]>): Promise<R[]> {
  const out: R[] = [];
  for (let i = 0; i < rows.length; i += CHUNK) out.push(...(await run(rows.slice(i, i + CHUNK))));
  return out;
}

async function seedOne(code: string) {
  const file = path.join("content", code, "course.json");
  const parsed = courseContentSchema.safeParse(JSON.parse(readFileSync(file, "utf8")) as unknown);
  if (!parsed.success)
    throw new Error(
      `${code}: invalid content: ${parsed.error.issues.map((i) => i.message).join(", ")}`,
    );
  const { course, units: unitData } = parsed.data as CourseContent;
  const [row] = await db
    .insert(courses)
    .values(course)
    .onConflictDoUpdate({ target: courses.code, set: course })
    .returning({ id: courses.id });
  await db.delete(units).where(eq(units.courseId, row.id)); // cascades lessons/challenges/options

  const unitRows = await insertMany(unitData, (chunk) =>
    db
      .insert(units)
      .values(
        chunk.map((u) => ({
          title: u.title,
          description: u.description,
          order: u.order,
          level: u.level ?? "foundation",
          courseId: row.id,
        })),
      )
      .returning({ id: units.id, order: units.order }),
  );
  const unitIdByOrder = new Map(unitRows.map((u) => [u.order, u.id]));

  type LessonIn = { title: string; order: number; unitOrder: number };
  const lessonFlat: LessonIn[] = unitData.flatMap((u) =>
    u.lessons.map((l) => ({ title: l.title, order: l.order, unitOrder: u.order })),
  );
  const lessonRows = await insertMany(lessonFlat, (chunk) =>
    db
      .insert(lessons)
      .values(
        chunk.map((l) => ({
          title: l.title,
          order: l.order,
          unitId: unitIdByOrder.get(l.unitOrder)!,
        })),
      )
      .returning({ id: lessons.id, order: lessons.order, unitId: lessons.unitId }),
  );
  const realUnitOrder = new Map(
    Array.from(unitIdByOrder.entries()).map(([order, id]) => [id, order]),
  );
  const lessonIdByKey = new Map<string, number>();
  for (const r of lessonRows) lessonIdByKey.set(`${realUnitOrder.get(r.unitId)}:${r.order}`, r.id);

  type ChalIn = {
    lessonKey: string;
  } & CourseContent["units"][number]["lessons"][number]["challenges"][number];
  const chalFlat: ChalIn[] = unitData.flatMap((u) =>
    u.lessons.flatMap((l) =>
      l.challenges.map((ch) => ({ ...ch, lessonKey: `${u.order}:${l.order}` })),
    ),
  );
  const chalRows = await insertMany(chalFlat, (chunk) =>
    db
      .insert(challenges)
      .values(
        chunk.map((ch) => ({
          lessonId: lessonIdByKey.get(ch.lessonKey)!,
          type: ch.type,
          question: ch.question,
          order: ch.order,
          explanation: ch.explanation,
          tag: ch.tag,
          romanization: ch.romanization ?? null,
          audioSrc: ch.audioSrc,
        })),
      )
      .returning({ id: challenges.id, order: challenges.order, lessonId: challenges.lessonId }),
  );
  const realLessonKey = new Map(lessonIdByKey);
  const chalIdByKey = new Map<string, number>();
  const lessonKeyByRealId = new Map(Array.from(realLessonKey.entries()).map(([k, id]) => [id, k]));
  for (const r of chalRows)
    chalIdByKey.set(`${lessonKeyByRealId.get(r.lessonId)}:${r.order}`, r.id);

  type OptIn = {
    chalKey: string;
    text: string;
    correct: boolean;
    imageSrc: string | null;
    audioSrc: string | null;
    romanization: string | null;
  };
  const optFlat: OptIn[] = unitData.flatMap((u) =>
    u.lessons.flatMap((l) =>
      l.challenges.flatMap((ch) =>
        ch.options.map((o) => ({
          chalKey: `${u.order}:${l.order}:${ch.order}`,
          text: o.text,
          correct: o.correct,
          imageSrc: o.imageSrc ?? null,
          audioSrc: o.audioSrc ?? null,
          romanization: o.romanization ?? null,
        })),
      ),
    ),
  );
  await insertMany(optFlat, (chunk) =>
    db
      .insert(challengeOptions)
      .values(
        chunk.map((o) => ({
          challengeId: chalIdByKey.get(o.chalKey)!,
          text: o.text,
          correct: o.correct,
          imageSrc: o.imageSrc,
          audioSrc: o.audioSrc,
          romanization: o.romanization,
        })),
      )
      .returning({ id: challengeOptions.id }),
  );
  console.log(
    `seeded ${code} (course ${row.id}): ${unitData.length} units, ${chalFlat.length} challenges, ${optFlat.length} options`,
  );
}

async function main() {
  const langs = process.argv.filter((a) => a.startsWith("--lang=")).map((a) => a.split("=")[1]);
  const codes = langs.length
    ? langs
    : readdirSync("content").filter((d) => existsSync(path.join("content", d, "course.json")));
  for (const c of codes) await seedOne(c);
  console.log(`done: ${codes.length} course(s)`);
}
main().catch((e) => {
  console.error(e instanceof Error ? e.message : "seed failed");
  process.exit(1);
});
