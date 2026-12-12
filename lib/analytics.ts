"use client";
/** PostHog capture (lazy). No-ops without NEXT_PUBLIC_POSTHOG_KEY. Never send PII/secrets/card data. */
export function track(event: string, properties?: Record<string, unknown>) {
  try {
    const w = window as unknown as { posthog?: { capture: (e:string,p?:Record<string,unknown>)=>void } };
    w.posthog?.capture(event, properties);
  } catch { /* analytics must never break UX */ }
}
export async function initAnalytics() {
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  if (!key || typeof window === "undefined") return;
  const posthog = (await import("posthog-js")).default;
  posthog.init(key, { api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://us.i.posthog.com", capture_pageview: false });
}
