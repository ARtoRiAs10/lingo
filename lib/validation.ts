import { z } from "zod";
export const positiveInt = z.number().int().positive().max(2_147_483_647);
export const idParamSchema = z.string().regex(/^\d+$/, "id must be an integer").transform(Number).pipe(positiveInt);
export function parseIdParam(v: string): number | null { const p = idParamSchema.safeParse(v); return p.success ? p.data : null; }
export const courseBodySchema = z.object({
  title: z.string().trim().min(1).max(120),
  imageSrc: z.string().trim().min(1).max(500),
  code: z.string().trim().min(2).max(20).optional(),
  nativeName: z.string().trim().max(120).optional(),
  script: z.string().trim().max(40).optional(),
  direction: z.enum(["ltr","rtl"]).optional(),
  icon: z.string().trim().max(500).optional(),
  difficulty: z.string().trim().max(40).optional(),
  ttsLocale: z.string().trim().max(20).optional(),
  sourceLanguage: z.string().trim().max(20).optional(),
  category: z.string().trim().max(60).optional(),
  popularityRank: z.number().int().min(0).max(100000).optional(),
  reviewStatus: z.enum(["draft","reviewed"]).optional(),
  isPublished: z.boolean().optional(),
});
export const unitBodySchema = z.object({ title: z.string().trim().min(1).max(200), description: z.string().trim().min(1).max(500), courseId: positiveInt, order: positiveInt.max(10000) });
export const lessonBodySchema = z.object({ title: z.string().trim().min(1).max(200), unitId: positiveInt, order: positiveInt.max(10000) });
export const challengeType = z.enum(["SELECT","ASSIST","LISTEN","TRANSLATE","MATCH_PAIRS","SPEAK","TYPE"]);
export const challengeBodySchema = z.object({ lessonId: positiveInt, type: challengeType, question: z.string().trim().min(1).max(1000), order: positiveInt.max(10000), explanation: z.string().max(1000).optional(), tag: z.string().trim().max(80).optional(), romanization: z.string().trim().max(500).optional(), audioSrc: z.string().trim().max(500).optional() });
export const challengeOptionBodySchema = z.object({ challengeId: positiveInt, text: z.string().trim().min(1).max(500), correct: z.boolean(), imageSrc: z.string().trim().max(500).optional().nullable(), audioSrc: z.string().trim().max(500).optional().nullable(), romanization: z.string().trim().max(500).optional() });
export function parseActionInput<T>(schema: z.ZodType<T>, value: unknown): T { const r = schema.safeParse(value); if (!r.success) throw new Error(`Invalid input: ${r.error.issues.map(i=>i.message).join(", ")}`); return r.data; }
