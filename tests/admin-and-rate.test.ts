import { describe, it, expect, beforeEach } from "vitest";
import {
  parseAdminIds,
  isAdminUserId,
  parseAdminEmails,
  isAdminEmail,
  hasAdminPublicMetadata,
  DEFAULT_ADMIN_EMAILS,
} from "@/lib/admin";
import { checkRateLimit, __resetRateLimitForTests } from "@/lib/rate-limit";
import { serverEnvSchema } from "@/lib/env";
describe("admin allowlist", () => {
  it("parses comma and comma-space formats", () => {
    expect(parseAdminIds("user_a,user_b").has("user_b")).toBe(true);
    expect(parseAdminIds("user_a, user_b").size).toBe(2);
    expect(parseAdminIds(undefined).size).toBe(0);
  });
  it("membership is exact", () => {
    expect(isAdminUserId("user_a", parseAdminIds("user_a"))).toBe(true);
    expect(isAdminUserId("user_a ", parseAdminIds("user_a"))).toBe(false);
    expect(isAdminUserId(null, parseAdminIds("x"))).toBe(false);
  });
  it("admin emails: env + built-in owner fallback, case-insensitive", () => {
    const s = parseAdminEmails("Boss@Example.com");
    expect(isAdminEmail("boss@example.com", s)).toBe(true);
    for (const e of DEFAULT_ADMIN_EMAILS) expect(isAdminEmail(e, s)).toBe(true);
    expect(isAdminEmail("nobody@example.com", s)).toBe(false);
    expect(isAdminEmail(undefined, s)).toBe(false);
  });
  it("admin via Clerk public metadata role/isAdmin only", () => {
    expect(hasAdminPublicMetadata({ role: "admin" })).toBe(true);
    expect(hasAdminPublicMetadata({ isAdmin: true })).toBe(true);
    expect(hasAdminPublicMetadata({ role: "user" })).toBe(false);
    expect(hasAdminPublicMetadata(null)).toBe(false);
    expect(hasAdminPublicMetadata("admin")).toBe(false);
  });
});
describe("rate limit (memory fallback)", () => {
  beforeEach(() => __resetRateLimitForTests());
  it("blocks after limit", async () => {
    for (let i = 0; i < 3; i++) await checkRateLimit("t", 3, 60_000);
    const r = await checkRateLimit("t", 3, 60_000);
    expect(r.success).toBe(false);
  });
});
describe("env schema", () => {
  it("rejects invalid app url, accepts valid minimal", () => {
    expect(
      serverEnvSchema.safeParse({
        DATABASE_URL: "x",
        CLERK_SECRET_KEY: "y",
        NEXT_PUBLIC_APP_URL: "not-a-url",
      }).success,
    ).toBe(false);
    expect(serverEnvSchema.safeParse({ DATABASE_URL: "x", CLERK_SECRET_KEY: "y" }).success).toBe(
      true,
    );
  });
});
