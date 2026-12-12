/** Pure hearts / XP / streak / SRS / league logic — unit-tested, no I/O. */
export const XP_PER_CHALLENGE = 10;
export function heartsAfterWrong(hearts: number, hasPro: boolean): number { return hasPro ? hearts : Math.max(0, hearts - 1); }
export function heartsOnPractice(hearts: number, maxHearts: number): number { return Math.min(maxHearts, hearts + 1); }
export function canAffordRefill(points: number, cost: number): boolean { return points >= cost; }
export const HEART_REGEN_MS = 4 * 60 * 60 * 1000;
export function regeneratedHearts(current: number, maxHearts: number, elapsedMs: number): number {
  if (elapsedMs < HEART_REGEN_MS || current >= maxHearts) return current;
  return Math.min(maxHearts, current + Math.floor(elapsedMs / HEART_REGEN_MS));
}
/** Timezone-aware calendar day key (YYYY-MM-DD) for a user timezone. */
export function dayKeyInTimezone(date: Date, timeZone: string): string {
  try { return new Intl.DateTimeFormat("en-CA", { timeZone, year:"numeric", month:"2-digit", day:"2-digit" }).format(date); }
  catch { return date.toISOString().slice(0,10); }
}
export function nextStreak(prevStreak: number, lastDayKey: string | null, todayKey: string, yesterdayKey: string): { streak: number; changed: boolean } {
  if (lastDayKey === todayKey) return { streak: prevStreak, changed: false };
  if (lastDayKey === yesterdayKey) return { streak: prevStreak + 1, changed: true };
  return { streak: 1, changed: true };
}
export function previousDayKey(dayKey: string): string {
  const d = new Date(`${dayKey}T12:00:00Z`); d.setUTCDate(d.getUTCDate()-1); return d.toISOString().slice(0,10);
}
/** SM-2 (simplified): quality 0..5. Returns new ease/interval/repetitions/dueDays. */
export function sm2(ease: number, interval: number, repetitions: number, quality: number): { ease: number; interval: number; repetitions: number; dueInDays: number } {
  const q = Math.min(5, Math.max(0, quality));
  let ef = ease + (0.1 - (5-q) * (0.08 + (5-q)*0.02));
  ef = Math.max(1.3, ef);
  if (q < 3) return { ease: ef, interval: 1, repetitions: 0, dueInDays: 1 };
  const reps = repetitions + 1;
  const next = reps === 1 ? 1 : reps === 2 ? 6 : Math.round(interval * ef);
  return { ease: ef, interval: next, repetitions: reps, dueInDays: next };
}
export const LEAGUES = ["bronze","silver","gold","sapphire","ruby","emerald","diamond"] as const;
export type LeagueTier = typeof LEAGUES[number];
export function leagueAfterWeek(current: LeagueTier, weeklyXp: number, rank: number, fieldSize = 30): LeagueTier {
  const idx = LEAGUES.indexOf(current);
  const promoteCutoff = Math.max(1, Math.floor(fieldSize * 0.2));
  const demoteCutoff = fieldSize - Math.max(1, Math.floor(fieldSize * 0.2));
  if (rank <= promoteCutoff) return LEAGUES[Math.min(LEAGUES.length-1, idx+1)];
  if (rank > demoteCutoff && weeklyXp === 0) return LEAGUES[Math.max(0, idx-1)];
  return current;
}
export const ACHIEVEMENTS = [
  { key:"first-lesson", title:"First lesson", description:"Complete your first challenge", threshold:10 },
  { key:"xp-100", title:"Century", description:"Earn 100 XP", threshold:100 },
  { key:"xp-1000", title:"Thousandaire", description:"Earn 1,000 XP", threshold:1000 },
  { key:"streak-7", title:"On fire", description:"7-day streak", threshold:7, metric:"streak" as const },
] as const;
export function unlockedAchievements(points: number, streak: number): string[] {
  return ACHIEVEMENTS.filter(a => ("metric" in a && a.metric==="streak") ? streak >= a.threshold : points >= a.threshold).map(a=>a.key);
}
