import { z } from "zod";
export const challengeTypeSchema = z.enum(["SELECT","ASSIST","LISTEN","TRANSLATE","MATCH_PAIRS","SPEAK","TYPE"]);
export const courseOptionSchema = z.object({
  text: z.string().min(1).max(200),
  correct: z.boolean(),
  imageSrc: z.string().max(500).nullable().optional(),
  audioSrc: z.string().max(500).nullable().optional(),
  romanization: z.string().max(200).nullable().optional(),
});
export const courseChallengeSchema = z.object({
  type: challengeTypeSchema,
  question: z.string().min(1).max(300),
  order: z.number().int().positive(),
  explanation: z.string().min(1).max(1000),
  tag: z.string().min(1).max(80),
  romanization: z.string().max(500).nullable().optional(),
  audioSrc: z.string().min(1).max(500),
  options: z.array(courseOptionSchema).min(3),
});
export const courseLessonSchema = z.object({
  title: z.string().min(1).max(200),
  order: z.number().int().positive(),
  challenges: z.array(courseChallengeSchema).min(1),
});
export const courseUnitSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().min(1).max(500),
  order: z.number().int().positive(),
  level: z.enum(["foundation","elementary","intermediate","advanced","fluency"]).optional(),
  lessons: z.array(courseLessonSchema).min(1),
});
export const courseContentSchema = z.object({
  course: z.object({
    code: z.string().min(2).max(20),
    title: z.string().min(1).max(120),
    nativeName: z.string().max(120).optional(),
    imageSrc: z.string().min(1).max(500),
    icon: z.string().max(500).optional(),
    script: z.string().max(40).optional(),
    direction: z.enum(["ltr","rtl"]).default("ltr"),
    ttsLocale: z.string().max(20).optional(),
    difficulty: z.string().max(40).optional(),
    sourceLanguage: z.string().max(20).default("en"),
    category: z.string().max(60).optional(),
    popularityRank: z.number().int().min(0).optional(),
    reviewStatus: z.enum(["draft","reviewed"]).default("draft"),
    isPublished: z.boolean().default(false),
  }),
  units: z.array(courseUnitSchema).min(8),
});
export type CourseContent = z.infer<typeof courseContentSchema>;
