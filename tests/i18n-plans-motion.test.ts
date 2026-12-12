import { describe, it, expect } from "vitest";
import { resolveLocale, formatINR, formatNumber, SUPPORTED_LOCALES } from "@/lib/i18n";
import { PLANS, SHOP_ITEMS, formatINR as planFormatINR } from "@/config/plans";
import { MOTION } from "@/lib/motion/tokens";
import {
  fadeIn,
  fadeUp,
  scaleIn,
  popIn,
  shake,
  staggerContainer,
  listItem,
  slideInFromRight,
  dirX,
} from "@/lib/motion/variants";
describe("i18n locale resolution", () => {
  it("supports the 12 UI locales", () => {
    expect(SUPPORTED_LOCALES).toHaveLength(12);
    expect(SUPPORTED_LOCALES).toContain("hi");
  });
  it("cookie wins, then Accept-Language, then en", () => {
    expect(resolveLocale("ta", "fr-FR")).toBe("ta");
    expect(resolveLocale(null, "de-DE,de;q=0.9")).toBe("de");
    expect(resolveLocale("xx", "ur-PK")).toBe("en");
    expect(resolveLocale(undefined, null)).toBe("en");
  });
  it("formats numbers and INR paise with Intl", () => {
    expect(formatNumber("en-IN", 1234567)).toContain("12,34,567");
    expect(formatINR("en-IN", 49900)).toContain("499");
    expect(planFormatINR(299900)).toContain("2,999");
  });
});
describe("plans config (single source of truth)", () => {
  it("Pro amounts are integer paise in INR with recurring periods", () => {
    expect(PLANS.pro_monthly.amountPaise).toBe(49900);
    expect(PLANS.pro_monthly.period).toBe("monthly");
    expect(PLANS.pro_yearly.amountPaise).toBe(299900);
    expect(PLANS.pro_yearly.period).toBe("yearly");
    for (const p of Object.values(PLANS)) {
      expect(Number.isInteger(p.amountPaise)).toBe(true);
      expect(p.currency).toBe("INR");
      expect(p.planIdEnv).toMatch(/^RAZORPAY_PLAN_/);
    }
  });
  it("shop items are positive integer paise", () => {
    for (const i of Object.values(SHOP_ITEMS)) {
      expect(i.amountPaise).toBeGreaterThan(0);
      expect(Number.isInteger(i.amountPaise)).toBe(true);
    }
  });
});
describe("motion tokens & variants", () => {
  it("durations are 150/250/400ms and springs are spring-typed", () => {
    expect(MOTION.duration).toEqual({ fast: 0.15, base: 0.25, slow: 0.4 });
    for (const s of Object.values(MOTION.spring)) expect(s.type).toBe("spring");
  });
  it("all required variants exist with hidden/show states (shake is keyframed)", () => {
    for (const v of [
      fadeIn,
      fadeUp,
      scaleIn,
      popIn,
      staggerContainer,
      listItem,
      slideInFromRight,
    ]) {
      expect(v.hidden).toBeDefined();
      expect(v.show).toBeDefined();
    }
    expect(shake.shake).toBeDefined();
  });
  it("dirX is a no-op without a DOM document (server)", () => {
    expect(dirX(24)).toBe(24);
  });
});
