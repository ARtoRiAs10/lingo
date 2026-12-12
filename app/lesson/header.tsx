import { Progress } from "@/components/ui/progress";
import { useExitModal } from "@/store/use-exit-modal";
import { InfinityIcon, X } from "lucide-react";
import Image from "next/image";

type Props = {
    hearts: number;
    percentage: number;
    hasActiveSubscription: boolean;
};

export const Header = ({
    hearts,
    percentage,
    hasActiveSubscription,
}: Props) => {

    const {open } = useExitModal();
    return(
        <header className="mx-auto flex w-full max-w-[1140px] items-center justify-between gap-x-7 px-10 pt-[20px] lg:pt-[50px]">

            <button type="button" onClick={open} aria-label="Close lesson" className="cursor-pointer text-slate-500 transition hover:opacity-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded"><X aria-hidden /></button>

            <Progress value={percentage} />

        <div>
            <Image 
                src="/heart.svg"
                height={28}
                width={28}
                alt="Heart"
                className="mr-2"
            />

            {hasActiveSubscription ? (
                <InfinityIcon className ="h-6 w-6 shrink-0 stroke-[3]" />
            ): (
                hearts
            )}
        </div>

        </header>
    )
}
