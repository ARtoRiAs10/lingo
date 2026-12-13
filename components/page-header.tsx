import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** Consistent page heading for the main sections: tinted icon tile + display
 *  title + muted subtitle. Replaces the old centered illustration + bare h1. */
export function PageHeader({
  icon: Icon,
  title,
  subtitle,
  tileClassName,
}: {
  icon: LucideIcon;
  title: string;
  subtitle?: string;
  tileClassName?: string;
}) {
  return (
    <div className="flex items-start gap-4">
      <span
        className={cn(
          "flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-2 shadow-1",
          tileClassName ?? "border-brand/30 bg-brand/10 text-brand",
        )}
      >
        <Icon className="h-7 w-7" aria-hidden />
      </span>
      <div className="min-w-0 pt-1">
        <h1 className="font-display text-3xl font-bold leading-tight text-foreground">{title}</h1>
        {subtitle && <p className="mt-1 text-muted-foreground">{subtitle}</p>}
      </div>
    </div>
  );
}
