import { courses } from "@/db/schema";
import { Flame, Gem, InfinityIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { AnimatedNumber } from "@/lib/motion/components";
import { Button } from "./ui/button";
import { courseFlagSrc } from "@/lib/flags";
type Props = {
  activeCourse: typeof courses.$inferSelect;
  hearts: number;
  points: number;
  hasActiveSubscription: boolean;
  streak?: number;
  gems?: number;
};
export const UserProgress = ({
  activeCourse,
  hearts,
  points,
  hasActiveSubscription,
  streak,
  gems,
}: Props) => (
  <div className="flex w-full items-center justify-between gap-x-2">
    <Link href="/courses" aria-label={`Active course: ${activeCourse.title}. Change course`}>
      <Button variant="ghost">
        <Image
          src={courseFlagSrc(activeCourse.code, activeCourse.imageSrc)}
          alt=""
          className="rounded-md border object-cover"
          width={32}
          height={32}
        />
      </Button>
    </Link>
    {typeof streak === "number" && (
      <Link href="/quests" aria-label={`${streak} day streak`}>
        <Button variant="ghost" className="text-streak tabular-nums">
          <Flame className="mr-1 h-5 w-5 fill-streak" aria-hidden />
          {streak}
        </Button>
      </Link>
    )}
    {typeof gems === "number" && (
      <Link href="/shop" aria-label={`${gems} gems`}>
        <Button variant="ghost" className="text-gem tabular-nums">
          <Gem className="mr-1 h-5 w-5" aria-hidden />
          {gems}
        </Button>
      </Link>
    )}
    <Link href="/shop">
      <Button variant="ghost" className="text-warning tabular-nums" aria-label="Points">
        <Image src="/points.svg" height={28} width={28} alt="" className="mr-2" />
        <AnimatedNumber value={points} />
      </Button>
    </Link>
    <Link href="/shop">
      <Button variant="ghost" className="text-heart tabular-nums" aria-label="Hearts">
        {hasActiveSubscription ? (
          <>
            <InfinityIcon className="h-4 w-4 stroke-[3]" aria-hidden />
          </>
        ) : (
          <>
            <Image src="/heart.svg" height={22} width={22} alt="" className="mr-2" />
            {hearts}
          </>
        )}
      </Button>
    </Link>
  </div>
);
