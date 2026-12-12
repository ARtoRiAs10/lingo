"use client";
import { m } from "framer-motion";
import { Heart, HeartCrack, InfinityIcon, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Progress } from "@/components/ui/progress";
import { useExitModal } from "@/store/use-exit-modal";
import { MOTION } from "@/lib/motion/tokens";
type Props = { hearts: number; percentage: number; hasActiveSubscription: boolean; combo?: number };
export const Header = ({ hearts, percentage, hasActiveSubscription, combo = 0 }: Props) => {
  const { open } = useExitModal();
  const prev = useRef(hearts); const [cracked, setCracked] = useState(false);
  useEffect(() => { if (hearts < prev.current) { setCracked(true); const t = setTimeout(()=>setCracked(false), 600); prev.current = hearts; return ()=>clearTimeout(t); } prev.current = hearts; }, [hearts]);
  return (<header className="mx-auto flex w-full max-w-[1140px] items-center justify-between gap-x-7 px-10 pt-[20px] lg:pt-[50px]">
    <button type="button" onClick={open} aria-label="Close lesson" className="rounded text-muted-foreground transition hover:opacity-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"><X aria-hidden /></button>
    <div className="relative flex-1"><Progress value={percentage} aria-label={`Lesson progress ${Math.round(percentage)}%`} /></div>
    {combo >= 2 && (<m.span key={combo} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={MOTION.spring.bouncy} className="flex items-center gap-1 font-display font-bold text-streak" aria-label={`Combo times ${combo}`}>×{combo} combo</m.span>)}
    <div className="flex items-center gap-1 font-bold tabular-nums text-heart" aria-label={hasActiveSubscription ? "Unlimited hearts with Pro" : `${hearts} hearts left`}>
      {hasActiveSubscription ? <InfinityIcon className="h-6 w-6 stroke-[3]" aria-hidden /> : (<>
        {cracked ? <HeartCrack className="h-6 w-6 fill-heart text-heart" aria-hidden /> : <Heart className="h-6 w-6 fill-heart text-heart" aria-hidden />}
        <m.span key={hearts} initial={{ scale: 1.4 }} animate={{ scale: 1 }} transition={MOTION.spring.snappy}>{hearts}</m.span>
      </>)}
    </div>
  </header>);
};
