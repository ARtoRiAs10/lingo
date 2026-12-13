import { describe, it, expect, vi, beforeEach } from "vitest";
const h = vi.hoisted(() => ({
  authUserId: "user_1" as string | null,
  getIsAdmin: vi.fn(async () => false),
  challengeFindFirst: vi.fn(),
  optionFindFirst: vi.fn(),
  progressFindFirst: vi.fn(),
  coursesFindMany: vi.fn(async () => [{ id: 1, title: "Spanish" }]),
}));
vi.mock("@/lib/admin", () => ({ getIsAdmin: h.getIsAdmin }));
vi.mock("@clerk/nextjs/server", () => ({ auth: vi.fn(async () => ({ userId: h.authUserId })) }));
vi.mock("@/db/drizzle", () => ({
  default: {
    select: vi.fn(() => ({
      from: vi.fn(() => {
        const rows = Promise.resolve([{ value: 1 }]);
        return {
          where: vi.fn(() => rows),
          then: (res: (v: { value: number }[]) => unknown, rej?: (e: unknown) => unknown) =>
            rows.then(res, rej),
        };
      }),
    })),
    query: {
      courses: { findMany: h.coursesFindMany },
      challenges: { findFirst: h.challengeFindFirst },
      challengeOptions: { findFirst: h.optionFindFirst },
      challengeProgress: { findFirst: h.progressFindFirst },
      srsProgress: { findFirst: vi.fn(async () => null) },
    },
  },
}));
vi.mock("@/db/queries", () => ({
  getUserProgress: vi.fn(async () => ({
    userId: "user_1",
    hearts: 5,
    points: 0,
    streak: 0,
    lastStudyDate: null,
    timezone: "UTC",
    streakFreezes: 0,
    heartsUpdatedAt: new Date(),
  })),
}));
vi.mock("@/lib/entitlements", () => ({ hasActiveSubscription: vi.fn(async () => false) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { GET as adminCoursesGET } from "@/app/api/courses/route";
import { upsertChallengeProgress } from "@/action/challenge-progress";

describe("admin API gate (regression: unawaited getIsAdmin audit S1)", () => {
  beforeEach(() => {
    h.getIsAdmin.mockReset();
  });
  const fakeReq = { nextUrl: { searchParams: new URLSearchParams() } } as unknown as Parameters<
    typeof adminCoursesGET
  >[0];
  it("returns 401 when the server-side admin check fails", async () => {
    h.getIsAdmin.mockResolvedValue(false);
    const res = await adminCoursesGET(fakeReq);
    expect(res.status).toBe(401);
  });
  it("returns data when the server-side admin check passes", async () => {
    h.getIsAdmin.mockResolvedValue(true);
    const res = await adminCoursesGET(fakeReq);
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Range")).toBe("courses 0-0/1");
    await expect(res.json()).resolves.toEqual([{ id: 1, title: "Spanish" }]);
  });
});
describe("challenge progress server actions (audit S3/S4)", () => {
  beforeEach(() => {
    h.authUserId = "user_1";
    h.challengeFindFirst.mockReset();
    h.optionFindFirst.mockReset();
  });
  it("rejects unauthenticated callers", async () => {
    h.authUserId = null;
    await expect(upsertChallengeProgress(1, 10)).rejects.toThrow(/Unauthorized/);
  });
  it("rejects invalid input (zod) before touching the DB", async () => {
    await expect(upsertChallengeProgress(-1, 10)).rejects.toThrow(/Invalid input/);
    await expect(upsertChallengeProgress("x" as unknown as number)).rejects.toThrow(
      /Invalid input/,
    );
  });
  it("verifies the submitted option server-side: wrong option earns nothing", async () => {
    h.challengeFindFirst.mockResolvedValue({ id: 1, lessonId: 9, type: "SELECT" });
    h.optionFindFirst.mockResolvedValue({ id: 10, challengeId: 1, correct: false });
    await expect(upsertChallengeProgress(1, 10)).resolves.toEqual({ error: "incorrect" });
  });
});
