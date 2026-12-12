import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  sendWelcomeEmail,
  sendPaymentReceiptEmail,
  sendPaymentFailedEmail,
  sendStreakAtRiskEmail,
} from "@/lib/email";
const fetchMock = vi.fn();
beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset();
  delete process.env.RESEND_API_KEY;
});
afterEach(() => {
  vi.unstubAllGlobals();
  delete process.env.RESEND_API_KEY;
});
describe("Resend email (no secrets in logs, no-op without key)", () => {
  it("no-ops without API key and never calls fetch", async () => {
    expect(await sendWelcomeEmail("a@b.com", "Asha")).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("no-ops without recipient", async () => {
    process.env.RESEND_API_KEY = "re_test_dummy";
    expect(await sendPaymentReceiptEmail(undefined, 49900)).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("sends via Resend API with Authorization header when configured", async () => {
    process.env.RESEND_API_KEY = "re_test_dummy";
    fetchMock.mockResolvedValue({ ok: true, status: 200 });
    expect(await sendPaymentFailedEmail("a@b.com")).toBe(true);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://api.resend.com/emails");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer re_test_dummy");
    const body = JSON.parse(init.body as string) as { to: string[]; subject: string };
    expect(body.to).toEqual(["a@b.com"]);
    expect(body.subject).toMatch(/failed/i);
  });
  it("returns false (does not throw) when fetch rejects", async () => {
    process.env.RESEND_API_KEY = "re_test_dummy";
    fetchMock.mockRejectedValue(new Error("network down"));
    expect(await sendStreakAtRiskEmail("a@b.com", 7)).toBe(false);
  });
});
