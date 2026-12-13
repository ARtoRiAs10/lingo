/**
 * Course → country flag artwork (SVG, 32×24 like the existing /es.svg etc.).
 * International courses use their country's flag; every Indian-language
 * course uses the Indian flag. Kept here (not only in DB `imageSrc`) so the
 * UI always shows a flag even for courses seeded before flags existed.
 * New flag files live in public/flags/ (in, kr, ru, cn); es/fr/de/jp are
 * legacy files at the public/ root.
 */
const FLAGS: Record<string, string> = {
  es: "/es.svg", // Spain
  fr: "/fr.svg", // France
  de: "/de.svg", // Germany
  ja: "/jp.svg", // Japan
  ko: "/flags/kr.svg", // South Korea
  ru: "/flags/ru.svg", // Russia
  "zh-Hans": "/flags/cn.svg", // China
};

const INDIA = "/flags/in.svg";
/** All Indian-language course codes (category "Indian languages"). */
export const INDIAN_LANGUAGE_CODES = [
  "hi",
  "bn",
  "ta",
  "te",
  "mr",
  "gu",
  "kn",
  "ml",
  "pa",
  "ur",
  "or",
  "as",
  "mai",
  "sa",
  "ne",
  "kok",
  "sd",
  "brx",
  "sat",
  "mni",
] as const;

for (const code of INDIAN_LANGUAGE_CODES) FLAGS[code] = INDIA;

export function courseFlagSrc(code?: string | null, fallback?: string | null): string {
  if (code && FLAGS[code]) return FLAGS[code];
  return fallback || "/mascot.svg";
}
