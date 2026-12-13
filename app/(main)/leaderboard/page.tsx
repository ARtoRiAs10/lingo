import { FeedWrapper } from "@/components/feed-wrapper";
import { Promo } from "@/components/promo";
import { Quests } from "@/components/quests";
import { StickyWrapper } from "@/components/sticky-wrapper";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Avatar, AvatarImage } from "@/components/ui/avatar";
import { UserProgress } from "@/components/user-progress";
import { getTopTenUsers, getUserProgress, getUserSubscription } from "@/db/queries";
import db from "@/db/drizzle";
import { userProgress as userProgressTable } from "@/db/schema";
import { desc } from "drizzle-orm";
import { LeaderboardRows } from "@/components/leaderboard-rows";
import { auth } from "@clerk/nextjs/server";
import { CalendarDays, Crown, Medal, Trophy } from "lucide-react";
import { redirect } from "next/navigation";
import { cn } from "@/lib/utils";

const LEAGUE_VARIANTS = {
  bronze: "streak",
  silver: "xp",
  gold: "warning",
  platinum: "gem",
  diamond: "gem",
} as const;

const LeaderboardPage = async () => {
  const userProgressData = getUserProgress();
  const userSubscriptionData = getUserSubscription();
  const leaderboardData = getTopTenUsers();

  const [userProgress, userSubscription, leaderboard] = await Promise.all([
    userProgressData,
    userSubscriptionData,
    leaderboardData,
  ]);

  if (!userProgress || !userProgress.activeCourse) redirect("/courses");

  const isPro = !!userSubscription?.isActive;
  const currentUserId = (await auth()).userId ?? undefined;
  const tier = (userProgress.leagueTier || "bronze").toLowerCase();
  const tierVariant = LEAGUE_VARIANTS[tier as keyof typeof LEAGUE_VARIANTS] ?? "outline";

  return (
    <div className="flex flex-row-reverse gap-[48px] px-6">
      <StickyWrapper>
        <UserProgress
          activeCourse={userProgress.activeCourse}
          hearts={userProgress.hearts}
          points={userProgress.points}
          hasActiveSubscription={isPro}
          streak={userProgress.streak}
          gems={userProgress.gems}
        />
        {!isPro && <Promo />}
        <Quests points={userProgress.points} />
      </StickyWrapper>

      <FeedWrapper>
        <div className="w-full space-y-6">
          <PageHeader
            icon={Trophy}
            title="Leaderboard"
            subtitle="See where you stand among other learners in the community."
            tileClassName="border-warning/30 bg-warning/10 text-warning"
          />

          <section
            aria-label="Weekly league"
            className="rounded-2xl border-2 border-border bg-card p-5 shadow-1"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 font-display text-xl font-bold text-foreground">
                <Medal className="h-5 w-5 text-warning" aria-hidden /> Weekly league
              </h2>
              <Badge variant={tierVariant} className="shrink-0 px-3 py-1 text-sm capitalize">
                {tier}
              </Badge>
            </div>
            <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-2">
              <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <CalendarDays className="h-4 w-4 shrink-0" aria-hidden /> Resets every Monday · top
                learners promote, inactive demote
              </p>
              <p className="shrink-0 font-display text-xl font-bold tabular-nums text-foreground">
                {userProgress.weeklyXp.toLocaleString()}{" "}
                <span className="text-sm font-bold text-muted-foreground">XP this week</span>
              </p>
            </div>
            <WeeklyLeague currentUserId={currentUserId} />
          </section>

          <section aria-label="All-time leaderboard" className="space-y-3">
            <h2 className="flex items-center gap-2 font-display text-xl font-bold text-foreground">
              <Crown className="h-5 w-5 text-warning" aria-hidden /> All-time leaderboard
            </h2>
            <LeaderboardRows
              rows={leaderboard}
              currentUserId={currentUserId}
              currentPoints={userProgress.points}
            />
          </section>
        </div>
      </FeedWrapper>
    </div>
  );
};

const RANK_STYLES = ["bg-warning text-white", "bg-xp text-white", "bg-streak text-white"];

async function WeeklyLeague({ currentUserId }: { currentUserId?: string }) {
  const rows = await db.query.userProgress.findMany({
    orderBy: [desc(userProgressTable.weeklyXp)],
    limit: 10,
    columns: { userId: true, userName: true, userImageSrc: true, weeklyXp: true, leagueTier: true },
  });
  if (!rows.length)
    return (
      <EmptyState
        title="No weekly activity yet"
        description="Finish a lesson this week and you'll appear here."
        className="mt-4"
      />
    );
  return (
    <ol className="mt-4 space-y-2">
      {rows.map((u, i) => {
        const mine = u.userId === currentUserId;
        const tier = (u.leagueTier || "bronze").toLowerCase();
        return (
          <li
            key={u.userId}
            aria-current={mine ? "true" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-xl border-2 p-3",
              mine
                ? "border-brand bg-brand/5 shadow-1"
                : "border-border bg-background hover:bg-accent",
            )}
          >
            <span
              className={cn(
                "flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-display text-base font-bold tabular-nums",
                RANK_STYLES[i] ?? "bg-muted text-muted-foreground",
              )}
              aria-label={`Rank ${i + 1}`}
            >
              {i + 1}
            </span>
            <Avatar className="h-11 w-11 shrink-0 border-2 border-border bg-brand/10">
              <AvatarImage src={u.userImageSrc} alt="" />
            </Avatar>
            <p className="flex min-w-0 flex-1 items-center gap-2 font-bold text-foreground">
              <span className="truncate">{u.userName}</span>
              {mine && (
                <Badge variant="default" className="shrink-0 normal-case">
                  You
                </Badge>
              )}
            </p>
            <Badge
              variant={LEAGUE_VARIANTS[tier as keyof typeof LEAGUE_VARIANTS] ?? "outline"}
              className="hidden capitalize sm:inline-flex"
            >
              {tier}
            </Badge>
            <p className="shrink-0 text-right font-display text-lg font-bold tabular-nums text-foreground">
              {u.weeklyXp.toLocaleString()}{" "}
              <span className="text-xs font-bold uppercase text-muted-foreground">XP</span>
            </p>
          </li>
        );
      })}
    </ol>
  );
}
export default LeaderboardPage;
