"use client";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { createReport } from "@/action/reports";
export function ReportMistake({ challengeId }: { challengeId: number }) {
  const [open, setOpen] = useState(false); const [message, setMessage] = useState("");
  if (!open) return <Button variant="ghost" size="sm" onClick={()=>setOpen(true)} aria-label="Report a mistake in this challenge">Report a mistake</Button>;
  return (<form className="flex gap-2" onSubmit={(e)=>{ e.preventDefault(); createReport({ challengeId, message }).then(()=>{ toast.success("Thanks — reviewers will check this."); setOpen(false); }).catch(()=>toast.error("Could not send report.")); }}>
    <label className="sr-only" htmlFor="report-message">Describe the mistake</label>
    <input id="report-message" value={message} onChange={e=>setMessage(e.target.value)} required minLength={3} placeholder="What looks wrong?" className="rounded-lg border-2 px-2 py-1 text-sm" />
    <Button type="submit" size="sm">Send</Button>
  </form>);
}
