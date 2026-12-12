import { describe, it, expect } from "vitest";
import { isSubscriptionActive, GRACE_MS } from "@/lib/subscription-status";
const now = new Date("2026-06-01T12:00:00Z").getTime();
const in3d = new Date(now + 3 * 86_400_000);
describe("hasActiveSubscription pure logic (grace period)", () => {
  it("active statuses with future period end are active", () => {
    for (const s of ["active", "authenticated", "charged", "resumed"])
      expect(isSubscriptionActive(s, in3d, now)).toBe(true);
  });
  it("inactive statuses are never active even with future end", () => {
    for (const s of [
      "cancelled",
      "halted",
      "completed",
      "paused",
      "pending",
      "created",
      null,
      undefined,
      "",
    ])
      expect(isSubscriptionActive(s as string, in3d, now)).toBe(false);
  });
  it("grace period covers 3 days after period end, then expires", () => {
    const end = new Date(now - 2 * 86_400_000);
    expect(isSubscriptionActive("active", end, now)).toBe(true);
    expect(isSubscriptionActive("active", new Date(now - GRACE_MS - 1000), now)).toBe(false);
  });
  it("missing period end with active status is treated as active (webhook not yet synced)", () => {
    expect(isSubscriptionActive("active", null, now)).toBe(true);
    expect(isSubscriptionActive("active", undefined, now)).toBe(true);
  });
});
