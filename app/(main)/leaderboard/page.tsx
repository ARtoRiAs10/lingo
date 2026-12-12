import { FeedWrapper } from "@/components/feed-wrapper";
import { Promo } from "@/components/promo";
import { Quests } from "@/components/quests";
import { StickyWrapper } from "@/components/sticky-wrapper";
import { Avatar, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { UserProgress } from "@/components/user-progress";
import { getTopTenUsers, getUserProgress, getUserSubscription } from "@/db/queries";
import db from "@/db/drizzle";
import { userProgress as userProgressTable } from "@/db/schema";
import { desc } from "drizzle-orm";
import Image from "next/image";
import { redirect } from "next/navigation";

const LeaderboardPage = async () => {

    const userProgressData = getUserProgress();
    const userSubscriptionData = getUserSubscription();
    const leaderboardData = getTopTenUsers();

    const [userProgress, userSubscription, leaderboard] = await Promise.all([
        userProgressData,
        userSubscriptionData,
        leaderboardData
    ])

    if (!userProgress || !userProgress.activeCourse) redirect("/courses");

    const isPro = !!userSubscription?.isActive;
    return (
        <div className="flex flex-row-reverse gap-[48px] px-6"> 
            <StickyWrapper>
                <UserProgress 
                    activeCourse={userProgress.activeCourse}
                    hearts={userProgress.hearts}
                    points={userProgress.points}
                    hasActiveSubscription={isPro}
                />
                {!isPro && <Promo />}
                <Quests points={userProgress.points} />
            </StickyWrapper>


            <FeedWrapper>
                <div className="flex w-full flex-col items-center">
                    <Image src="/leaderboard.svg" alt="Leaderboard" height={90} width={90} />

                    <h1 className="my-6 text-center text-2xl font-bold text-neutral-800">
                        Leaderboard
                    </h1>

                    <p className="mb-6 text-center text-lg text-muted-foreground">
                    See where you stand among other learners in the community.
                    </p>
                    
                    <Separator className="mb-4 h-0.5 rounded-full" />
                    <h2 className="mb-2 text-lg font-bold">Weekly league ({userProgress.leagueTier})</h2>
                    <p className="mb-4 text-sm text-muted-foreground">Top 20% promote, bottom inactive demote — resets every Monday (Vercel Cron).</p>
                    <WeeklyLeague />
                    {leaderboard.map((userProgress, i) => (
                        <div
                            key={userProgress.userId}
                            className="flex w-full items-center rounded-xl p-2 px-4 hover:bg-gray-200/50"
                        >
                            <p className="mr-4 font-bold text-lime-700">{i + 1}</p>

                            <Avatar className="ml-3 mr-6 h-12 w-12 border bg-green-500">
                                <AvatarImage 
                                    src={userProgress.userImageSrc}
                                    className="object-cover"
                                />
                            </Avatar>

                            <p className="flex-1 font-bold text-neutral-800">
                                {userProgress.userName}
                            </p>

                            <p className="text-muted-foreground">{userProgress.points} XP</p>
                        </div>
                    ))}
                    </div>
            </FeedWrapper>
        </div>

    )
}

async function WeeklyLeague() {
  const rows = await db.query.userProgress.findMany({ orderBy: [desc(userProgressTable.weeklyXp)], limit: 10, columns: { userId:true, userName:true, weeklyXp:true, leagueTier:true } });
  return (<ol className="space-y-1">{rows.map((u,i)=>(<li key={u.userId} className="flex justify-between rounded-lg border-2 p-2"><span>{i+1}. {u.userName}</span><span>{u.weeklyXp} XP · {u.leagueTier}</span></li>))}</ol>);
}
export default LeaderboardPage;