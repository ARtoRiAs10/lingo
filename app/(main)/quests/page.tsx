import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { BookOpen, Check, Crown, Flame, Gem, Lock, Target, Trophy, Zap } from "lucide-react";
import { FeedWrapper } from "@/components/feed-wrapper";
import { Promo } from "@/components/promo";
import { StickyWrapper } from "@/components/sticky-wrapper";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { UserProgress } from "@/components/user-progress";
import { ClaimQuestButton } from "@/components/friends-list";
import { QUESTS } from "@/constants";
import { getUserProgress, getUserSubscription } from "@/db/queries";
import db from "@/db/drizzle";
import { questProgress, userAchievements } from "@/db/schema";
import { ACHIEVEMENTS, dayKeyInTimezone } from "@/lib/progression";
import { cn } from "@/lib/utils";

const QUEST_KEYS = ["earn_20_xp", "earn_50_xp", "earn_100_xp"] as const;
/** Gem rewards mirror QUEST_REWARDS in action/quests.ts (kept local: server-action modules can't export constants to server components). */
const QUEST_GEM_REWARDS: Record<string, number> = {
  earn_20_xp: 10,
  earn_50_xp: 25,
  earn_100_xp: 50,
};
const ACHIEVEMENT_ICONS = {
  "first-lesson": BookOpen,
  "xp-100": Zap,
  "xp-1000": Crown,
  "streak-7": Flame,
} as const;

const QuestsPage = async () => {
  const [userProgress, userSubscription] = await Promise.all([
    getUserProgress(),
    getUserSubscription(),
  ]);
  if (!userProgress || !userProgress.activeCourse) redirect("/courses");
  const isPro = !!userSubscription?.isActive;
  const today = dayKeyInTimezone(new Date(), userProgress.timezone || "UTC");
  const [mine, claimedRows] = await Promise.all([
    db.query.userAchievements.findMany({ where: eq(userAchievements.userId, userProgress.userId) }),
    db.query.questProgress.findMany({
      where: and(
        eq(questProgress.userId, userProgress.userId),
        eq(questProgress.periodStart, today),
      ),
    }),
  ]);
  const unlocked = new Set(mine.map((a) => a.achievementKey));
  const claimed = new Set(claimedRows.filter((r) => r.claimedAt).map((r) => r.questKey));

  const stats = [
    { icon: Zap, label: "Total XP", value: userProgress.points, iconClass: "text-xp" },
    { icon: Gem, label: "Gems", value: userProgress.gems, iconClass: "fill-gem text-gem" },
    {
      icon: Flame,
      label: "Day streak",
      value: userProgress.streak,
      iconClass: "fill-streak text-streak",
    },
  ];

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
      </StickyWrapper>
      <FeedWrapper>
        <div className="w-full space-y-6">
          <PageHeader
            icon={Target}
            title="Quests"
            subtitle="Hit daily XP goals, then claim gems to spend in the shop."
            tileClassName="border-xp/30 bg-xp/10 text-xp"
          />

          <ul className="grid grid-cols-3 gap-3" aria-label="Your balances">
            {stats.map((s) => (
              <li
                key={s.label}
                className="rounded-2xl border-2 border-border bg-card p-3 text-center shadow-1 sm:p-4"
              >
                <s.icon className={cn("mx-auto h-5 w-5", s.iconClass)} aria-hidden />
                <p className="mt-1 font-display text-xl font-bold tabular-nums text-foreground">
                  {s.value}
                </p>
                <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                  {s.label}
                </p>
              </li>
            ))}
          </ul>

          <section aria-label="Daily quests" className="space-y-3">
            <h2 className="flex items-center gap-2 font-display text-xl font-bold text-foreground">
              <Target className="h-5 w-5 text-xp" aria-hidden /> Today&apos;s quests
            </h2>
            <ul className="space-y-3">
              {QUESTS.map((quest, idx) => {
                const pct = Math.min(100, Math.round((userProgress.points / quest.value) * 100));
                const complete = userProgress.points >= quest.value;
                const questKey = idx < QUEST_KEYS.length ? QUEST_KEYS[idx] : null;
                const reward = questKey ? QUEST_GEM_REWARDS[questKey] : null;
                const isClaimed = questKey ? claimed.has(questKey) : false;
                return (
                  <li
                    key={quest.title}
                    className={cn(
                      "flex items-center gap-4 rounded-2xl border-2 bg-card p-4 shadow-1",
                      complete ? "border-success/40" : "border-border",
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2",
                        complete
                          ? "border-success/30 bg-success/10 text-success"
                          : "border-xp/30 bg-xp/10 text-xp",
                      )}
                    >
                      {complete ? (
                        <Check className="h-6 w-6 stroke-[3]" aria-hidden />
                      ) : (
                        <Zap className="h-6 w-6" aria-hidden />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-bold text-foreground">{quest.title}</p>
                        {reward != null && (
                          <Badge variant="gem" className="normal-case">
                            <Gem className="h-3 w-3" aria-hidden /> +{reward} gems
                          </Badge>
                        )}
                      </div>
                      <Progress
                        value={pct}
                        className="mt-2 h-2.5"
                        aria-label={`${quest.title} progress ${pct}%`}
                      />
                      <p className="mt-1.5 text-xs font-bold tabular-nums text-muted-foreground">
                        {Math.min(userProgress.points, quest.value).toLocaleString()} /{" "}
                        {quest.value.toLocaleString()} XP · {pct}%
                      </p>
                    </div>
                    {isClaimed ? (
                      <Badge variant="success" className="shrink-0 px-3 py-1.5 text-sm normal-case">
                        <Check className="h-4 w-4" aria-hidden /> Claimed
                      </Badge>
                    ) : complete && questKey ? (
                      <ClaimQuestButton questKey={questKey} label="Claim" />
                    ) : complete ? (
                      <Badge variant="outline" className="shrink-0 px-3 py-1.5 text-sm normal-case">
                        Complete
                      </Badge>
                    ) : (
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled
                        className="shrink-0 border-2 border-border text-muted-foreground"
                        aria-label={`${quest.title} incomplete`}
                      >
                        <Lock className="mr-1 h-3.5 w-3.5" aria-hidden /> Locked
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>

          <section aria-label="Achievements" className="space-y-3">
            <h2 className="flex items-center gap-2 font-display text-xl font-bold text-foreground">
              <Trophy className="h-5 w-5 text-warning" aria-hidden /> Achievements
            </h2>
            <ul className="grid gap-3 sm:grid-cols-2">
              {ACHIEVEMENTS.map((a) => {
                const Icon = ACHIEVEMENT_ICONS[a.key as keyof typeof ACHIEVEMENT_ICONS] ?? Trophy;
                const has = unlocked.has(a.key);
                return (
                  <li
                    key={a.key}
                    className={cn(
                      "flex items-center gap-3 rounded-2xl border-2 p-4 shadow-1",
                      has ? "border-success/40 bg-success/5" : "border-border bg-card opacity-80",
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2",
                        has
                          ? "border-success/30 bg-success/10 text-success"
                          : "border-border bg-muted text-muted-foreground",
                      )}
                    >
                      {has ? (
                        <Icon className="h-6 w-6" aria-hidden />
                      ) : (
                        <Lock className="h-5 w-5" aria-hidden />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-foreground">{a.title}</p>
                      <p className="text-sm text-muted-foreground">{a.description}</p>
                    </div>
                    <Badge variant={has ? "success" : "outline"} className="shrink-0 normal-case">
                      {has ? "Unlocked" : "Locked"}
                    </Badge>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </FeedWrapper>
    </div>
  );
};
export default QuestsPage;
