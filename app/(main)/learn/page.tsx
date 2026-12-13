import { FeedWrapper } from "@/components/feed-wrapper";
import { Promo } from "@/components/promo";
import { Quests } from "@/components/quests";
import { StickyWrapper } from "@/components/sticky-wrapper";
import { UserProgress } from "@/components/user-progress";
import {
  getCourseProgress,
  getLessonPercentage,
  getUnits,
  getUserProgress,
  getUserSubscription,
} from "@/db/queries";
import { redirect } from "next/navigation";
import { Header } from "./header";
import { StreakWeek } from "@/components/streak-week";
import { Unit } from "./unit";

const LearnPage = async () => {
  const unitsData = getUnits();
  const courseProgressData = getCourseProgress();
  const lessonPercentageData = getLessonPercentage();
  const userProgressData = getUserProgress();
  const userSubscriptionData = getUserSubscription();

  const [userProgress, units, courseProgress, lessonPercentage, userSubscription] =
    await Promise.all([
      userProgressData,
      unitsData,
      courseProgressData,
      lessonPercentageData,
      userSubscriptionData,
    ]);

  if (!userProgress || !userProgress.activeCourse) {
    redirect("/courses");
  }

  if (!courseProgress) {
    redirect("/courses");
  }

  const isPro = !!userSubscription?.isActive;
  const subStatus = (userSubscription as { status?: string } | null)?.status;
  const needsPayment = subStatus === "halted" || subStatus === "pending";

  return (
    <div className="flex flex-row-reverse gap-[48px] px-6">
      {needsPayment && (
        <div
          role="alert"
          className="mb-4 w-full rounded-xl border-2 border-danger/50 bg-danger/10 p-4 text-danger"
        >
          Payment issue: your Pro subscription is {subStatus}. Please update your payment method in{" "}
          <a className="underline" href="/billing">
            Billing
          </a>{" "}
          to keep unlimited hearts.
        </div>
      )}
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
        <div className="mt-4">
          <StreakWeek
            streak={userProgress.streak}
            lastStudyDate={userProgress.lastStudyDate}
            timezone={userProgress.timezone}
          />
        </div>
      </StickyWrapper>

      <FeedWrapper>
        <Header
          code={userProgress.activeCourse.code}
          title={userProgress.activeCourse.title}
          imageSrc={userProgress.activeCourse.imageSrc}
          nativeName={userProgress.activeCourse.nativeName}
          difficulty={userProgress.activeCourse.difficulty}
          isBeta={
            userProgress.activeCourse.reviewStatus !== "reviewed" ||
            !userProgress.activeCourse.isPublished
          }
        />
        {units.map((unit) => (
          <div key={unit.id} className="mb-10">
            {/* {JSON.stringify(unit)} */}
            <Unit
              id={unit.id}
              order={unit.order}
              description={unit.description}
              title={unit.title}
              lessons={unit.lessons}
              activeLesson={
                courseProgress.activeLesson // as typeof lessons.$inferSelect & {
                //   unit: typeof unitsSchema.$inferSelect;
                // } | undefined}
              }
              activeLessonPercentage={lessonPercentage}
            />
          </div>
        ))}
      </FeedWrapper>
    </div>
  );
};
export default LearnPage;
