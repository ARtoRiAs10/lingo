import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { asc, eq, ilike } from "drizzle-orm";
import db from "@/db/drizzle";
import { follows, userProgress } from "@/db/schema";
import { FollowButton } from "@/components/friends-list";
export default async function FriendsPage({ searchParams }: { searchParams: { q?: string } }) {
  const { userId } = await auth();
  if (!userId) redirect("/");
  const q = (searchParams.q ?? "").trim();
  const users = q
    ? await db.query.userProgress.findMany({
        where: ilike(userProgress.userName, `%${q}%`),
        limit: 20,
        columns: { userId: true, userName: true, streak: true, points: true },
      })
    : await db.query.userProgress.findMany({
        orderBy: [asc(userProgress.userName)],
        limit: 20,
        columns: { userId: true, userName: true, streak: true, points: true },
      });
  const myFollows = await db.query.follows.findMany({ where: eq(follows.followerId, userId) });
  const followingIds = new Set(myFollows.map((f) => f.followingId));
  const me = await db.query.userProgress.findFirst({ where: eq(userProgress.userId, userId) });
  return (
    <main className="mx-auto max-w-2xl p-6 space-y-4">
      <h1 className="text-2xl font-bold">Friends</h1>
      {me?.referralCode && (
        <p>
          Refer a friend, you both get 7 Pro days:{" "}
          <code className="rounded bg-muted px-1">{me.referralCode}</code> — share link{" "}
          <a className="underline" href={`/share/${userId}`}>
            your streak card
          </a>
        </p>
      )}
      <form method="get" role="search">
        <label className="sr-only" htmlFor="friend-q">
          Search users by name
        </label>
        <input
          id="friend-q"
          name="q"
          defaultValue={q}
          placeholder="Search by name…"
          className="rounded-xl border-2 px-3 py-2"
        />
        <button className="ml-2 rounded-xl border-2 px-3 py-2 font-bold" type="submit">
          Search
        </button>
      </form>
      <ul className="space-y-2">
        {users.map((u) => (
          <li key={u.userId} className="flex items-center justify-between rounded-xl border-2 p-3">
            <span>
              {u.userName} · {u.points} XP · {u.streak}-day streak
            </span>
            {u.userId !== userId && (
              <FollowButton targetUserId={u.userId} following={followingIds.has(u.userId)} />
            )}
          </li>
        ))}
      </ul>
      {!users.length && <p className="text-muted-foreground">No users found.</p>}
    </main>
  );
}
