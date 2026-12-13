"use client";
import { m } from "framer-motion";
import { Crown, TrendingUp } from "lucide-react";
import { Avatar, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/lib/utils";
export type LeaderRow = { userId: string; userName: string; userImageSrc: string; points: number };

const PODIUM_STYLES = ["bg-warning", "bg-xp", "bg-streak/90"] as const;
const PODIUM_HEIGHTS = ["h-24", "h-16", "h-12"] as const;

export function LeaderboardRows({
  rows,
  currentUserId,
  currentPoints,
}: {
  rows: LeaderRow[];
  currentUserId?: string;
  currentPoints?: number;
}) {
  if (!rows.length)
    return (
      <EmptyState
        title="No learners yet"
        description="Be the first to earn XP and claim the top spot."
      />
    );
  const podium = rows.slice(0, 3);
  const rest = rows.slice(3);
  const inTop = currentUserId ? rows.some((r) => r.userId === currentUserId) : false;
  return (
    <div className="space-y-4">
      {podium.length > 0 && (
        <div
          className="rounded-2xl border-2 border-border bg-card px-4 pb-0 pt-5 shadow-1"
          aria-label="Top 3"
        >
          <div className="flex items-end justify-center gap-3">
            {[podium[1], podium[0], podium[2]].map((u, pi) => {
              if (!u) return <span key={pi} className="w-24" />;
              const rank = pi === 0 ? 2 : pi === 1 ? 1 : 3;
              const mine = u.userId === currentUserId;
              return (
                <m.div
                  key={u.userId}
                  initial={{ y: 24, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: rank * 0.08, type: "spring", stiffness: 300, damping: 22 }}
                  className="flex w-24 flex-col items-center"
                >
                  <span className="relative mb-2">
                    {rank === 1 && (
                      <Crown
                        className="absolute -top-5 left-1/2 z-10 h-6 w-6 -translate-x-1/2 rotate-[-8deg] fill-warning text-warning"
                        aria-hidden
                      />
                    )}
                    <Avatar
                      className={cn(
                        "h-14 w-14 border-2 bg-brand/15",
                        rank === 1 ? "border-warning" : "border-border",
                        mine && "ring-4 ring-brand/40",
                      )}
                    >
                      <AvatarImage src={u.userImageSrc} alt="" />
                    </Avatar>
                  </span>
                  <p className={cn("max-w-full truncate text-sm font-bold", mine && "text-brand")}>
                    {u.userName}
                  </p>
                  <p className="text-xs font-bold tabular-nums text-muted-foreground">
                    {u.points.toLocaleString()} XP
                  </p>
                  <div
                    className={cn(
                      "mt-2 flex w-full items-start justify-center rounded-t-xl pt-2 font-display text-xl font-bold text-white shadow-1",
                      PODIUM_HEIGHTS[rank - 1],
                      PODIUM_STYLES[rank - 1],
                    )}
                  >
                    <span className="tabular-nums" aria-label={`Rank ${rank}`}>
                      {rank}
                    </span>
                  </div>
                </m.div>
              );
            })}
          </div>
        </div>
      )}
      <ol className="space-y-2">
        {rest.map((u, i) => {
          const mine = u.userId === currentUserId;
          return (
            <m.li
              key={u.userId}
              layout
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 30, delay: i * 0.04 }}
              className={cn(
                "flex w-full items-center gap-3 rounded-xl border-2 p-3",
                mine ? "border-brand bg-brand/5 shadow-1" : "border-border bg-card hover:bg-accent",
              )}
              aria-current={mine ? "true" : undefined}
            >
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted font-display text-base font-bold tabular-nums text-muted-foreground"
                aria-label={`Rank ${i + 4}`}
              >
                {i + 4}
              </span>
              <Avatar className="h-11 w-11 shrink-0 border-2 border-border bg-brand/10">
                <AvatarImage src={u.userImageSrc} alt="" />
              </Avatar>
              <p className="flex min-w-0 flex-1 items-center gap-2 font-bold text-foreground">
                <span className="truncate">{u.userName}</span>
                {mine && (
                  <Badge variant="default" className="shrink-0 normal-case">
                    You
                  </Badge>
                )}
              </p>
              <p className="shrink-0 font-display text-lg font-bold tabular-nums text-foreground">
                {u.points.toLocaleString()}{" "}
                <span className="text-xs font-bold uppercase text-muted-foreground">XP</span>
              </p>
            </m.li>
          );
        })}
      </ol>
      {!inTop && currentUserId && currentPoints != null && (
        <p className="flex items-center gap-2 rounded-xl border-2 border-dashed border-border p-4 text-sm font-bold text-muted-foreground">
          <TrendingUp className="h-5 w-5 shrink-0 text-brand" aria-hidden />
          You have {currentPoints.toLocaleString()} XP — not in the top 10 yet. Keep going!
        </p>
      )}
    </div>
  );
}
