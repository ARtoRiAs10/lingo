import { describe, it, expect } from "vitest";
import { heartsAfterWrong, heartsOnPractice, canAffordRefill, regeneratedHearts, nextStreak, previousDayKey, dayKeyInTimezone, sm2, leagueAfterWeek } from "@/lib/progression";
describe("hearts & xp", ()=>{
  it("pro never loses hearts", ()=>{ expect(heartsAfterWrong(5,true)).toBe(5); expect(heartsAfterWrong(5,false)).toBe(4); expect(heartsAfterWrong(0,false)).toBe(0); });
  it("practice caps at max", ()=>{ expect(heartsOnPractice(5,5)).toBe(5); expect(heartsOnPractice(2,5)).toBe(3); });
  it("refill affordability", ()=>{ expect(canAffordRefill(10,10)).toBe(true); expect(canAffordRefill(9,10)).toBe(false); });
  it("regen 1 per 4h", ()=>{ expect(regeneratedHearts(1,5,4*3600_000)).toBe(2); expect(regeneratedHearts(1,5,3*3600_000)).toBe(1); expect(regeneratedHearts(4,5,90*3600_000)).toBe(5); });
});
describe("streak", ()=>{
  it("same day no change, next day +1, gap resets", ()=>{
    expect(nextStreak(3,"2026-01-02","2026-01-02","2026-01-01").streak).toBe(3);
    expect(nextStreak(3,"2026-01-01","2026-01-02","2026-01-01").streak).toBe(4);
    expect(nextStreak(3,"2025-12-30","2026-01-02","2026-01-01").streak).toBe(1);
    expect(previousDayKey("2026-03-01")).toBe("2026-02-28");
  });
  it("timezone day keys differ by tz", ()=>{
    const d = new Date("2026-01-01T23:30:00Z");
    expect(dayKeyInTimezone(d,"UTC")).toBe("2026-01-01");
    expect(dayKeyInTimezone(d,"Asia/Kolkata")).toBe("2026-01-02");
  });
});
describe("sm2 & leagues", ()=>{
  it("low quality resets repetitions", ()=>{ expect(sm2(2.5,0,0,1).repetitions).toBe(0); expect(sm2(2.5,0,0,5).interval).toBe(1); });
  it("promotes top ranks", ()=>{ expect(leagueAfterWeek("bronze",500,1)).toBe("silver"); expect(leagueAfterWeek("diamond",500,1)).toBe("diamond"); });
});
