"use client"

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Check, Crown, Star } from "lucide-react";
import Link from "next/link";
import { m } from "framer-motion";

import { CircularProgressbarWithChildren } from "react-circular-progressbar";

type LessonButtonProps = {
    id: number;
    index: number;
    totalCount: number;
    current?: boolean;
    locked?: boolean;
    percentage: number;
};


export const LessonButton = ({
    id,
    index,
    totalCount,
    current,
    locked,
    percentage,
}: LessonButtonProps) => {

    const cycleLength = 8;
    const cycleIndex = index % cycleLength;
    let indentationLevel;

    if (cycleIndex <= 2) indentationLevel = cycleIndex;
    else if (cycleIndex <= 4) indentationLevel = 4 - cycleIndex;
    else if (cycleIndex <= 6) indentationLevel = 4 - cycleIndex;
    else indentationLevel = cycleIndex - 8;

    const rightPosition = indentationLevel * 20;
    const isFirst = index === 0;
    const isLast = index === totalCount;

    const isCompleted = !current && !locked;

    const Icon = isCompleted ? Check : isLast ? Crown : Star;
    const CheckDraw = () => (<svg viewBox="0 0 24 24" className="h-10 w-10 fill-none stroke-[4]" aria-hidden><m.path d="M4 12.5 L9.5 18 L20 6.5" stroke="currentColor" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true }} transition={{ duration: 0.5 }} /></svg>);
    
    const href = isCompleted ? `/lesson/${id}` : "/lesson";
    return (
        <Link
            href={href}
            aria-disabled={locked}
            style={{ pointerEvents: locked ? "none" : "auto"}}
        >
            <m.div
                className="relative"
                initial={{ opacity: 0, scale: 0.8 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ delay: Math.min(index * 0.06, 0.5), type: "spring", stiffness: 320, damping: 20 }}
                whileTap={locked ? { x: [0, -6, 6, -4, 0] } : { scale: 0.95 }}
                style={{
                    right: `${rightPosition}px`,
                    marginTop: isFirst && !isCompleted ? 60 : 24,
                }}
            >
                {current ? (
                    <div className="relative h-[102px] w-[102px]" >
                        <div className="absolute -top-6 left-2.5 z-10 animate-bounce rounded-xl border-2 bg-white px-3 py-2.5 font-bold uppercase tracking-wide text-green-500">
                            Start 
                            <div
                                className="absolute -bottom-2 left-1/2 h-0 w-0 -translate-x-1/2 transform border-x-8 border-t-8 border-x-transparent"
                                aria-hidden
                            />
                        </div>
                        <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-brand/25" />
                        <CircularProgressbarWithChildren
                            value={Number.isNaN(percentage) ? 0 : percentage}
                            styles={{
                                path: {
                                    stroke: "#4ade80",
                                },
                                trail: {
                                    stroke: "#e5e7eb",
                                },
                            }}
                        >

                            <Button
                                size="rounded"
                                variant={locked ? "locked": "secondary"}
                                className="h-[70px] w-[70px] border-b-8"
                            >
                                isCompleted ? <CheckDraw /> : <Icon className="h-10 w-10 fill-primary-foreground stroke-primary-foreground" />
                            </Button>

                        </CircularProgressbarWithChildren>
                    </div>
                ): (
                    <Button
                        size="rounded"
                        variant={locked ? "locked": "secondary"}
                        className="h-[70px] w-[70px] border-b-8"
                    >
                        <Icon
                            className={cn(
                                "h-10 w-10",
                                locked
                                    ? "fill-neutral-400 stroke-neutral-400 text-neutral-400"
                                    : "fill-primary-foreground text-primary-foreground",
                                isCompleted && "fill-none stroke-[4]"
                            )}
                        />

                    </Button>
                )}
            </m.div>

        </Link>
    )
}