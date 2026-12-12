"use client";
import { m } from "framer-motion";
import { Avatar, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
export type LeaderRow = { userId: string; userName: string; userImageSrc: string; points: number };
export function LeaderboardRows({ rows, currentUserId }: { rows: LeaderRow[]; currentUserId?: string }) {
  const podium = rows.slice(0, 3); const rest = rows.slice(3);
  const heights = ["h-24", "h-16", "h-12"];
  return (<div className="space-y-4">
    {podium.length > 0 && (<div className="flex items-end justify-center gap-3" aria-label="Top 3">
      {[podium[1], podium[0], podium[2]].map((u, pi) => { if (!u) return <span key={pi} className="w-24" />; const rank = pi === 0 ? 2 : pi === 1 ? 1 : 3; return (
        <m.div key={u.userId} initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: rank * 0.08, type: "spring", stiffness: 300, damping: 22 }} className="flex w-24 flex-col items-center">
          <Avatar className={cn("mb-2 h-14 w-14 border-2 bg-brand", u.userId===currentUserId && "ring-4 ring-brand/40")}><AvatarImage src={u.userImageSrc} alt="" /></Avatar>
          <p className="max-w-full truncate text-sm font-bold">{u.userName}</p>
          <div className={cn("flex w-full items-start justify-center rounded-t-xl pt-2 font-display font-bold text-white", heights[rank-1] ?? "h-12", rank===1?"bg-warning":rank===2?"bg-xp/70":"bg-streak/80")}><span className="tabular-nums">{rank}</span></div>
        </m.div>); })}
    </div>)}
    <ol className="space-y-1">{rest.map((u, i) => (
      <m.li key={u.userId} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ type: "spring", stiffness: 300, damping: 30 }} className={cn("flex w-full items-center rounded-xl p-2 px-4 hover:bg-muted/60", u.userId===currentUserId && "border-2 border-brand bg-brand/10")} aria-current={u.userId===currentUserId ? "true" : undefined}>
        <p className="mr-4 font-bold text-brand tabular-nums">{i + 4}</p>
        <Avatar className="ml-3 mr-6 h-12 w-12 border bg-brand/20"><AvatarImage src={u.userImageSrc} alt="" /></Avatar>
        <p className="flex-1 font-bold">{u.userName}{u.userId===currentUserId && <span className="text-brand"> (you)</span>}</p>
        <p className="tabular-nums text-muted-foreground">{u.points} XP</p>
      </m.li>))}</ol>
  </div>);
}
