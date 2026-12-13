import { FeedWrapper } from "@/components/feed-wrapper";
import { PageHeader } from "@/components/page-header";
import { Quests } from "@/components/quests";
import { StickyWrapper } from "@/components/sticky-wrapper";
import { UserProgress } from "@/components/user-progress";
import { getUserProgress, getUserSubscription } from "@/db/queries";
import { Gem, Heart, ShoppingBag, Zap } from "lucide-react";
import { redirect } from "next/navigation";
import { Items } from "./items";

const ShopPage = async () => {
  const userProgressData = getUserProgress();
  const userSubscriptionData = getUserSubscription();

  const [userProgress, userSubscription] = await Promise.all([
    userProgressData,
    userSubscriptionData,
  ]);

  if (!userProgress || !userProgress.activeCourse) redirect("/courses");

  const isPro = !!userSubscription?.isActive;
  const balances = [
    { icon: Zap, label: "XP points", value: userProgress.points, className: "text-xp" },
    {
      icon: Heart,
      label: "Hearts",
      value: userProgress.hearts,
      className: "fill-heart text-heart",
    },
    { icon: Gem, label: "Gems", value: userProgress.gems, className: "fill-gem text-gem" },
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

        <Quests points={userProgress.points} />
      </StickyWrapper>

      <FeedWrapper>
        <div className="w-full space-y-6">
          <PageHeader
            icon={ShoppingBag}
            title="Shop"
            subtitle="Spend points and gems on hearts, freezes and more."
            tileClassName="border-success/30 bg-success/10 text-success"
          />

          <ul className="grid grid-cols-3 gap-3" aria-label="Your balances">
            {balances.map((b) => (
              <li
                key={b.label}
                className="flex items-center justify-center gap-2 rounded-2xl border-2 border-border bg-card p-3 shadow-1"
              >
                <b.icon className={`h-6 w-6 ${b.className}`} aria-hidden />
                <span className="text-left leading-tight">
                  <span className="block font-display text-lg font-bold tabular-nums text-foreground">
                    {b.value}
                  </span>
                  <span className="block text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                    {b.label}
                  </span>
                </span>
              </li>
            ))}
          </ul>

          <Items
            hearts={userProgress.hearts}
            points={userProgress.points}
            hasActiveSubscription={isPro}
          />
        </div>
      </FeedWrapper>
    </div>
  );
};

export default ShopPage;
