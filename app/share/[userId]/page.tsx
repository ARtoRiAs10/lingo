import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import db from "@/db/drizzle";
import { userProgress } from "@/db/schema";
export async function generateMetadata({ params }: { params: { userId: string } }): Promise<Metadata> {
  const u = await db.query.userProgress.findFirst({ where: eq(userProgress.userId, params.userId), columns:{ userName:true, streak:true } }).catch(()=>undefined);
  const title = u ? `${u.userName} has a ${u.streak}-day streak on Lingo` : "Lingo streak";
  return { title, description: "Can you keep your streak alive? Learn a language in bite-size lessons.", openGraph: { title, description: "Learn languages with Lingo.", images: [`/share/${params.userId}/opengraph-image`] } };
}
export default async function SharePage({ params }: { params: { userId: string } }) {
  const u = await db.query.userProgress.findFirst({ where: eq(userProgress.userId, params.userId) });
  if (!u) return (<main className="p-6 text-center">User not found.</main>);
  return (<main className="mx-auto max-w-md p-6 text-center"><h1 className="text-3xl font-bold">{u.userName}</h1><p className="mt-2 text-xl">{u.streak}-day streak · {u.points} XP</p><p className="mt-4 text-muted-foreground">Share this streak with friends and challenge them on Lingo.</p><a className="mt-4 inline-block underline" href="/">Start learning</a></main>);
}
