import Link from "next/link";
import { CheckCircle2, Target, Zap } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { QUESTS } from "@/constants";
import { cn } from "@/lib/utils";

type QuestsProps = { points: number };

export const Quests = ({ points }: QuestsProps) => {
  return (
    <div className="rounded-2xl border-2 border-border bg-card p-4 shadow-1">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="flex items-center gap-2 font-display text-lg font-bold text-foreground">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border-2 border-xp/30 bg-xp/10 text-xp">
            <Target className="h-[18px] w-[18px]" aria-hidden />
          </span>
          Quests
        </h3>
        <Link href="/quests" aria-label="View all quests">
          <Button
            size="sm"
            variant="ghost"
            className="border-2 border-border text-foreground shadow-1 hover:bg-accent"
          >
            View all
          </Button>
        </Link>
      </div>

      <ul className="w-full space-y-3.5">
        {QUESTS.map((quest) => {
          const pct = Math.min(100, Math.round((points / quest.value) * 100));
          const done = points >= quest.value;
          return (
            <li key={quest.title} className="flex w-full items-center gap-3">
              <span
                className={cn(
                  "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2",
                  done
                    ? "border-success/30 bg-success/10 text-success"
                    : "border-xp/20 bg-xp/10 text-xp",
                )}
              >
                {done ? (
                  <CheckCircle2 className="h-5 w-5" aria-hidden />
                ) : (
                  <Zap className="h-5 w-5" aria-hidden />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="truncate text-sm font-bold text-foreground">{quest.title}</p>
                  <p
                    className={cn(
                      "shrink-0 text-xs font-bold tabular-nums",
                      done ? "text-success" : "text-muted-foreground",
                    )}
                  >
                    {pct}%
                  </p>
                </div>
                <Progress
                  value={pct}
                  className="mt-1.5 h-2"
                  aria-label={`${quest.title} progress ${pct}%`}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
};
