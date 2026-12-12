import { getRequestConfig } from "next-intl/server";
import { cookies, headers } from "next/headers";
import { resolveLocale } from "@/lib/i18n";
export default getRequestConfig(async () => {
  const locale = resolveLocale(cookies().get("NEXT_LOCALE")?.value, headers().get("accept-language"));
  const messages = (await import(`../messages/${locale}.json`)).default as Record<string, Record<string, string>>;
  return { locale, messages };
});
