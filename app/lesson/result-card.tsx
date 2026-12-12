import { cn } from "@/lib/utils";
import { InfinityIcon } from "lucide-react";
import { AnimatedNumber } from "@/lib/motion/components";
import Image from "next/image";

type Props = {
    value: number,
    variant: "points" | "hearts";
};


export const ResultCard = ({ value, variant }: Props) => {
    const imageSrc = variant === "points" ? "/points.svg" : "/heart.svg";

    return (
        <div
            className={cn(
                "w-full rounded-2xl border-2",
                variant === "points" && "border-xp bg-xp",
                variant === "hearts" && "border-heart bg-heart/20"
            )}
        >

            <div
                className={cn(
                    "rounded-t-xl p-1.5 text-center text-xs font-bold uppercase text-white",
                    variant === "points" && "bg-xp",
                    variant === "hearts" && "bg-heart"
                )}
            >

                {variant === "hearts" ? "Heart Left" : "Total XP"}

            </div>

            <div
                className={cn(
                    "flex items-center justify-center rounded-2xl bg-white p-6 text-lg font-bold",
                    variant === "points" && "text-xp",
                    variant === "hearts" && "text-heart"
                )}
            > 

            <Image
                src={imageSrc}
                alt={variant}
                height={30}
                width={30}
                className="mr-1.5"
            />

            {value === Infinity ? (
                <InfinityIcon className="h-6 w-6 stroke-[3]" aria-label="Unlimited" />
            ): (
                <AnimatedNumber value={value} />
            )}

            </div>

        </div>
    )
}