"use client";
import { m } from "framer-motion";
import { Check, Flame } from "lucide-react";
/** Week view: last 7 days ending today (or last study day); check marks stagger in. */
export function StreakWeek({ streak, lastStudyDate, timezone }: { streak: number; lastStudyDate: string | null; timezone: string }) {
  const days: { key: string; label: string; done: boolean }[] = [];
  const todayKey = new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  for (let i = 6; i >= 0; i--) {
    const d = new Date(`${todayKey}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - i);
    const key = d.toISOString().slice(0, 10);
    const done = lastStudyDate ? (streak > 0 && i < streak && key <= lastStudyDate) : false;
    days.push({ key, label: d.toLocaleDateString("en", { weekday: "narrow" }), done });
  }
  return (<section aria-label="Your week" className="space-y-2 rounded-xl border-2 p-4">
    <h3 className="flex items-center gap-2 font-bold"><Flame className="text-streak fill-streak" aria-hidden /> {streak}-day streak</h3>
    <div className="flex justify-between">{days.map((d, i) => (<m.span key={d.key} initial={{ opacity: 0, scale: 0.6 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ delay: i * 0.06 }} className="flex flex-col items-center gap-1 text-xs"><span aria-hidden>{d.label}</span><span className={`flex h-8 w-8 items-center justify-center rounded-full ${d.done ? "bg-streak text-white" : "bg-muted text-muted-foreground"}`}>{d.done ? <Check className="h-4 w-4" aria-hidden /> : <span aria-hidden>·</span>}</span><span className="sr-only">{d.key}: {d.done ? "studied" : "not studied"}</span></m.span>))}</div>
  </section>);
}
