"use client";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(()=>{ /* Sentry captures via instrumentation; avoid logging sensitive payloads */ },[error]);
  return (<main className="flex min-h-[50vh] flex-col items-center justify-center gap-4 p-6 text-center"><h1 className="text-2xl font-bold">Something went wrong</h1><p className="text-muted-foreground">Please try again. If the problem persists, contact support.</p><Button onClick={reset}>Retry</Button></main>);
}
