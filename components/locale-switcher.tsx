"use client";
import { useRouter } from "next/navigation";
import { SUPPORTED_LOCALES } from "@/lib/i18n";
export function LocaleSwitcher({ current }: { current: string }) {
  const router = useRouter();
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="sr-only">Interface language</span>
      <select
        aria-label="Interface language"
        value={current}
        onChange={(e) => {
          document.cookie = `NEXT_LOCALE=${e.target.value}; path=/; max-age=31536000; SameSite=Lax`;
          router.refresh();
        }}
        className="rounded-lg border-2 border-border bg-card px-2 py-1 text-sm font-bold text-foreground shadow-1"
      >
        {SUPPORTED_LOCALES.map((l) => (
          <option key={l} value={l}>
            {l.toUpperCase()}
          </option>
        ))}
      </select>
    </label>
  );
}
