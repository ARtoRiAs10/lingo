import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { asc, eq } from "drizzle-orm";
import db from "@/db/drizzle";
import { srsProgress, challenges } from "@/db/schema";
/** Spaced-repetition queue (SM-2 due items). */
export default async function PracticePage() {
  const { userId } = await auth(); if (!userId) redirect("/");
  const due = await db.query.srsProgress.findMany({ where: eq(srsProgress.userId, userId), orderBy: [asc(srsProgress.dueAt)], limit: 50 });
  const dueNow = due.filter(d=>d.dueAt.getTime() <= Date.now());
  const items = dueNow.length ? dueNow : due;
  return (<main className="mx-auto max-w-2xl p-6"><h1 className="text-2xl font-bold">Practice (spaced repetition)</h1>
    <p className="my-2 text-muted-foreground">{items.length} challenge{items.length===1?"":"s"} due for review. Re-doing them refreshes your memory schedule (SM-2).</p>
    <ul className="space-y-2">{items.map(item=>{ return <PracticeRow key={item.id} id={item.id} challengeId={item.challengeId} dueAt={item.dueAt} repetitions={item.repetitions} />; })}</ul>
    {!items.length && <p>No practice due yet — complete a lesson first.</p>}</main>);
}
async function PracticeRow({ challengeId, dueAt, repetitions }: { id:number; challengeId:number; dueAt:Date; repetitions:number }) {
  const ch = await db.query.challenges.findFirst({ where: eq(challenges.id, challengeId) });
  if (!ch) return null;
  return (<li className="flex items-center justify-between rounded-xl border-2 p-3"><span>{ch.question} <span className="text-muted-foreground">(reps {repetitions} · due {dueAt.toISOString().slice(0,10)})</span></span><Link className="underline" href={`/lesson/${ch.lessonId}`}>Practice</Link></li>);
}
