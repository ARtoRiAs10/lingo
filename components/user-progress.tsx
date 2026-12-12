import { courses } from "@/db/schema";
import { InfinityIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Button } from "./ui/button";

type Props = {
    // activeCourse: { imgSrc: string; title: string };
    activeCourse: typeof courses.$inferSelect
    hearts: number;
    points: number;
    hasActiveSubscription: boolean;
}

export const UserProgress = ({
    activeCourse,
    hearts,
    points,
    hasActiveSubscription,
}: Props) => {
    return (
        <div className="flex items-center justify-between gap-x-2 w-full">
            <Link href="/courses">
                <Button variant="ghost">
                    <Image
                        src={activeCourse.imageSrc}
                        alt={activeCourse.title}
                        className="rounded-md border"
                        width={32}
                        height={32}
                    />
                </Button>
            </Link>

            <Link href="/shop">
                <Button variant="ghost" className="text-warning tabular-nums" aria-label="Points">
                    <Image 
                        src ="/points.svg" height={28} width={28} alt="points" className="mr-2"
                    />
                    {points}
                </Button>   
            </Link>

            <Link href="/shop">
                <Button variant="ghost" className="text-heart tabular-nums" aria-label="Hearts">
                    <Image 
                        src ="/heart.svg" height={22} width={22} alt="Hearts" className="mr-2"
                    />
                    {hasActiveSubscription ? (
                        <InfinityIcon className="stroke-[3px] h-4 w-4 " />
                    ): (
                        hearts
                    )}
                </Button>   
            </Link>
        </div>
    )
}