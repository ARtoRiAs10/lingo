"use client";
import { useState, useTransition } from "react";
import { m } from "framer-motion";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { followUser, unfollowUser } from "@/action/friends";
export function FollowButton({
  targetUserId,
  following,
}: {
  targetUserId: string;
  following: boolean;
}) {
  const [pending, start] = useTransition();
  const act = () =>
    start(() => {
      (following ? unfollowUser({ targetUserId }) : followUser({ targetUserId }))
        .then(() => toast.success(following ? "Unfollowed." : "Following!"))
        .catch(() => toast.error("Could not update."));
    });
  return (
    <Button
      size="sm"
      variant={following ? "secondary" : "primary"}
      disabled={pending}
      onClick={act}
    >
      {following ? "Following" : "Follow"}
    </Button>
  );
}
export function ClaimQuestButton({ questKey, label }: { questKey: string; label: string }) {
  const [pending, start] = useTransition();
  const [burst, setBurst] = useState(0);
  return (
    <span className="relative inline-flex">
      <Button
        size="sm"
        variant="primary"
        disabled={pending}
        onClick={() =>
          start(() => {
            import("@/action/quests")
              .then((m) => m.claimQuest({ questKey }))
              .then((r) => {
                setBurst(Date.now());
                toast.success(`+${r.gems} gems claimed`);
              })
              .catch(() => toast.error("Quest not complete yet."));
          })
        }
      >
        {label}
      </Button>
      {burst > 0 && (
        <span key={burst} className="pointer-events-none absolute inset-0" aria-hidden>
          {[0, 1, 2, 3, 4].map((i) => (
            <m.span
              key={i}
              initial={{ opacity: 1, scale: 1, x: 0, y: 0 }}
              animate={{
                opacity: 0,
                scale: 0.4,
                x: Math.cos(i * 1.26) * 36,
                y: Math.sin(i * 1.26) * 36,
              }}
              transition={{ duration: 0.5 }}
              className="absolute left-1/2 top-1/2 h-2 w-2 rounded-full bg-gem"
            />
          ))}
        </span>
      )}
    </span>
  );
}
