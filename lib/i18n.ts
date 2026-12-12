export const SUPPORTED_LOCALES = ["en","hi","bn","ta","te","es","fr","de","ja","ko","ru","zh"] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];
export function isSupportedLocale(v: string | undefined | null): v is Locale { return !!v && (SUPPORTED_LOCALES as readonly string[]).includes(v); }
export function resolveLocale(cookieLocale?: string | null, acceptLanguage?: string | null): Locale {
  if (isSupportedLocale(cookieLocale)) return cookieLocale;
  const first = acceptLanguage?.split(",")[0]?.trim().split("-")[0];
  return isSupportedLocale(first) ? first : "en";
}
export function formatNumber(locale: string, n: number): string { return new Intl.NumberFormat(locale).format(n); }
export function formatDate(locale: string, d: Date): string { return new Intl.DateTimeFormat(locale,{dateStyle:"medium"}).format(d); }
export function formatINR(locale: string, paise: number): string { return new Intl.NumberFormat(locale,{style:"currency",currency:"INR"}).format(paise/100); }
