import { cn } from "@/lib/utils";
import { Check } from "lucide-react";
import Image from "next/image";
import { courseFlagSrc } from "@/lib/flags";
type Props = {
  title: string;
  nativeName?: string | null;
  direction?: string;
  isBeta?: boolean;
  betaLabel?: string;
  id: number;
  code?: string | null;
  imageSrc: string;
  onClick: (id: number) => void;
  disabled?: boolean;
  active?: boolean;
};
export const Card = ({
  title,
  nativeName,
  direction,
  isBeta,
  betaLabel,
  id,
  code,
  imageSrc,
  onClick,
  disabled,
  active,
}: Props) => (
  <div
    role="button"
    tabIndex={disabled ? -1 : 0}
    aria-pressed={!!active}
    aria-disabled={disabled}
    aria-label={`${title}${nativeName ? ` (${nativeName})` : ""}`}
    onClick={() => !disabled && onClick(id)}
    onKeyDown={(e) => {
      if (!disabled && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        onClick(id);
      }
    }}
    className={cn(
      "h-full border-2 rounded-xl border-b-4 hover:bg-accent cursor-pointer active:border-b-2 flex flex-col items-center justify-between p-3 pb-6 min-h-[217px] min-w-[200px]",
      disabled && "pointer-events-none opacity-50",
    )}
  >
    <div className="w-full flex items-center justify-between">
      {isBeta ? (
        <span className="rounded-md border-2 border-warning/40 bg-warning/15 px-2 py-1 text-xs font-bold text-warning">
          {betaLabel ?? "Beta"}
        </span>
      ) : (
        <span />
      )}
      {active && (
        <div className="flex items-center justify-center rounded-md bg-brand p-1.5">
          <Check className="h-4 w-4 stroke-[4] text-white" aria-hidden />
        </div>
      )}
    </div>
    <Image
      src={courseFlagSrc(code, imageSrc)}
      alt=""
      height={70}
      width={93}
      className="rounded-lg border object-cover drop-shadow-md"
    />
    <p
      className="mt-3 text-center font-bold text-foreground"
      dir={direction === "rtl" ? "rtl" : undefined}
    >
      {nativeName ? `${title} · ${nativeName}` : title}
    </p>
  </div>
);
