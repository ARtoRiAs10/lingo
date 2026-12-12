import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { courseContentSchema } from "@/lib/content-schema";
function load(code: string) {
  const raw = JSON.parse(
    readFileSync(path.join(process.cwd(), "content", code, "course.json"), "utf8"),
  ) as unknown;
  const parsed = courseContentSchema.safeParse(raw);
  if (!parsed.success) throw new Error(parsed.error.issues.map((i) => i.message).join(", "));
  return parsed.data;
}
describe("course content on disk (sampled: es, hi, ja, ur)", () => {
  for (const code of ["es", "hi", "ja", "ur"]) {
    it(`${code}: 20 units foundation→fluency, 5 lessons, 8 challenges, one correct answer each`, () => {
      const data = load(code);
      expect(data.course.code).toBe(code);
      expect(data.course.reviewStatus).toBe("draft");
      expect(data.units).toHaveLength(20);
      expect(data.units[0].level).toBe("foundation");
      expect(data.units[19].level).toBe("fluency");
      const levels = data.units.map((u) => u.level);
      expect(levels).not.toContain(undefined);
      for (const unit of data.units) {
        expect(unit.lessons).toHaveLength(5);
        for (const lesson of unit.lessons) {
          expect(lesson.challenges.length).toBeGreaterThanOrEqual(8);
          for (const ch of lesson.challenges) {
            expect(ch.options.filter((o) => o.correct)).toHaveLength(1);
            expect(new Set(ch.options.map((o) => o.text)).size).toBe(ch.options.length);
            expect(ch.explanation.length).toBeGreaterThan(0);
            expect(ch.audioSrc.length).toBeGreaterThan(0);
          }
        }
      }
    });
  }
  it("hi: correct answers are in Devanagari (not Latin/romanized)", () => {
    const data = load("hi");
    const correct = data.units.flatMap((u) =>
      u.lessons.flatMap((l) =>
        l.challenges.map((c) => c.options.find((o) => o.correct)?.text ?? ""),
      ),
    );
    expect(correct.every((t) => /[\u0900-\u097F]/.test(t))).toBe(true);
  });
  it("ur: correct answers are in Arabic script and course is RTL", () => {
    const data = load("ur");
    expect(data.course.direction).toBe("rtl");
    const correct = data.units.flatMap((u) =>
      u.lessons.flatMap((l) =>
        l.challenges.map((c) => c.options.find((o) => o.correct)?.text ?? ""),
      ),
    );
    expect(correct.every((t) => /[\u0600-\u06FF]/.test(t))).toBe(true);
  });
});
