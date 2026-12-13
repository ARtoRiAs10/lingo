import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, ChevronsUpDown, Languages } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { courseFlagSrc } from "@/lib/flags";

type Props = {
  title: string;
  code?: string | null;
  imageSrc?: string | null;
  nativeName?: string | null;
  difficulty?: string | null;
  isBeta?: boolean;
};

/**
 * Sticky course bar at the top of /learn. Shows the active language's flag,
 * name + native name, difficulty/Beta badges and a change-course shortcut.
 * Theme-aware (bg-background + blur instead of plain white) and docks below
 * the fixed mobile header on small screens (top-[50px]).
 */
export const Header = ({ title, code, imageSrc, nativeName, difficulty, isBeta }: Props) => {
  const flagSrc = courseFlagSrc(code, imageSrc);
  const subtitle = [nativeName, difficulty].filter(Boolean).join(" · ");
  return (
    <header className="sticky top-[50px] z-header mb-5 border-b-2 border-border bg-background pb-3 pt-3 lg:top-0 lg:-mt-[28px] lg:pt-[28px]">
      <div
        aria-hidden
        className="mb-3 h-1 w-full rounded-full bg-gradient-to-r from-brand via-xp to-gem"
      />
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Link href="/courses" aria-label="Back to course selection" className="shrink-0">
            <Button
              variant="ghost"
              size="icon"
              className="rounded-full border-2 border-border bg-card shadow-1 transition-transform hover:bg-accent active:translate-y-px"
            >
              <ArrowLeft className="h-5 w-5 stroke-[2.5]" aria-hidden />
            </Button>
          </Link>

          <Link
            href="/courses"
            aria-label={`${title} — change course`}
            className="group flex min-w-0 items-center gap-3"
          >
            {flagSrc && (
              <span className="relative hidden h-11 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 border-border bg-card shadow-1 sm:flex">
                <Image
                  src={flagSrc}
                  alt=""
                  width={56}
                  height={44}
                  className="max-h-full w-auto object-contain p-1"
                />
              </span>
            )}
            <span className="min-w-0 text-left">
              <span className="flex items-center gap-2">
                <h1 className="truncate font-display text-lg font-bold leading-tight text-foreground">
                  {title}
                </h1>
                {isBeta && <Badge variant="warning">Beta</Badge>}
              </span>
              {subtitle && (
                <span className="block truncate text-sm capitalize leading-tight text-muted-foreground">
                  {subtitle}
                </span>
              )}
            </span>
            <ChevronsUpDown
              className="h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-brand"
              aria-hidden
            />
          </Link>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {difficulty && (
            <Badge variant="outline" className="hidden capitalize sm:inline-flex">
              {difficulty}
            </Badge>
          )}
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="hidden border-2 border-border bg-card text-foreground shadow-1 hover:bg-accent md:inline-flex"
          >
            <Link href="/courses">
              <Languages className="mr-1.5 h-4 w-4" aria-hidden />
              Change
            </Link>
          </Button>
        </div>
      </div>
    </header>
  );
};
