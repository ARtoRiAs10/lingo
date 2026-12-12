/** Pure subscription-status logic (no I/O) — unit-testable without DB/env. */
export const GRACE_MS = 3 * 86_400_000;
export const ACTIVE_SUBSCRIPTION_STATUSES = [
  "active",
  "authenticated",
  "charged",
  "resumed",
] as const;
export function isSubscriptionActive(
  status: string | null | undefined,
  periodEnd: Date | null | undefined,
  now = Date.now(),
  graceMs = GRACE_MS,
): boolean {
  if (
    !status ||
    !ACTIVE_SUBSCRIPTION_STATUSES.includes(status as (typeof ACTIVE_SUBSCRIPTION_STATUSES)[number])
  )
    return false;
  if (!periodEnd) return true;
  return periodEnd.getTime() + graceMs > now;
}
