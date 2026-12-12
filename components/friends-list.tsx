"use client";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { followUser, unfollowUser } from "@/action/friends";
export function FollowButton({ targetUserId, following }: { targetUserId: string; following: boolean }) {
  const [pending, start] = useTransition();
  const act = () => start(()=>{ (following ? unfollowUser({targetUserId}) : followUser({targetUserId})).then(()=>toast.success(following?"Unfollowed.":"Following!")).catch(()=>toast.error("Could not update.")); });
  return <Button size="sm" variant={following?"secondary":"primary"} disabled={pending} onClick={act}>{following?"Following":"Follow"}</Button>;
}
export function ClaimQuestButton({ questKey, label }: { questKey: string; label: string }) {
  const [pending, start] = useTransition();
  return <Button size="sm" disabled={pending} onClick={()=>start(()=>{ import("@/action/quests").then(m=>m.claimQuest({questKey})).then(r=>toast.success(`+${r.gems} gems claimed`)).catch(()=>toast.error("Quest not complete yet.")); })}>{label}</Button>;
}
