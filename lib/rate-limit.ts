/** In-memory token bucket fallback; uses Upstash REST when configured.
 *  Suitable for single-instance dev/CI. Production multi-instance deploys
 *  should set UPSTASH_REDIS_REST_URL/TOKEN (see lib/env.ts). */
type Bucket = { count: number; resetAt: number };
const store = new Map<string, Bucket>();
export type RateLimitResult = { success: boolean; remaining: number; resetAt: number; limit: number };
export async function checkRateLimit(key: string, limit = 60, windowMs = 60_000): Promise<RateLimitResult> {
  const now = Date.now();
  const url = process.env.UPSTASH_REDIS_REST_URL; const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) {
    try {
      const res = await fetch(`${url}/incr/${encodeURIComponent(key)}`, { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(2000) });
      if (res.ok) {
        const count = Number(await res.text());
        if (count === 1) await fetch(`${url}/expire/${encodeURIComponent(key)}/${Math.ceil(windowMs/1000)}`, { headers: { Authorization: `Bearer ${token}` } }).catch(()=>undefined);
        return { success: count <= limit, remaining: Math.max(0, limit-count), resetAt: now+windowMs, limit };
      }
    } catch { /* fall through to memory */ }
  }
  const b = store.get(key);
  if (!b || b.resetAt <= now) { store.set(key,{count:1,resetAt:now+windowMs}); return {success:true,remaining:limit-1,resetAt:now+windowMs,limit}; }
  b.count++;
  return { success: b.count <= limit, remaining: Math.max(0, limit-b.count), resetAt: b.resetAt, limit };
}
export function rateLimitExceeded(r: RateLimitResult) {
  return new Response(JSON.stringify({ error: "Too many requests" }), { status: 429, headers: { "Retry-After": String(Math.ceil((r.resetAt-Date.now())/1000)), "Content-Type":"application/json" } });
}
export function __resetRateLimitForTests(){ store.clear(); }
