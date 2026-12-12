import { cn } from "@/lib/utils";
export function EmptyState({ title, description, action, className }: { title: string; description?: string; action?: React.ReactNode; className?: string }) {
  return (<div role="status" className={cn("flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-border p-8 text-center", className)}><p className="font-bold">{title}</p>{description && <p className="text-sm text-muted-foreground">{description}</p>}{action}</div>);
}
