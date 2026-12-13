import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap rounded-xl text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 uppercase tracking-wide",

  {
    variants: {
      variant: {
        locked:
          "bg-neutral-200 text-primary-foreground hover:bg-neutral-200/90 border-neutral-400 border-b-4 active:border-b-0",
        default:
          "bg-white text-black border-slate-200 border-2 border-b-4 active:border-b-2 hover:bg-slate-100 text-foreground/70",
        primary:
          "bg-xp text-white hover:bg-xp/90 border-xp border-b-4 active:border-b-0 active:translate-y-0.5",
        primaryOutline: "bg-white text-xp hover:bg-slate-100",
        secondary:
          "bg-brand text-white hover:bg-brand/90 border-brand border-b-4 active:border-b-0 active:translate-y-0.5",
        secondaryOutline: "bg-white text-brand hover:bg-slate-100",
        danger:
          "bg-danger text-white hover:bg-danger/90 border-danger border-b-4 active:border-b-0 active:translate-y-0.5",
        dangerOutline: "bg-white text-danger hover:bg-slate-100",
        super:
          "bg-indigo-500 text-primary-foreground hover:bg-indigo-400/90 border-indigo-600 border-b-4 active:border-b-0",
        superOutline: "bg-white text-xp hover:bg-slate-100",
        ghost: "bg-transparent text-foreground/70 border-transparent border-0 hover:bg-accent",
        sidebar:
          "bg-transparent text-foreground/70 border-2 border-transparent hover:bg-accent transition-none",
        sidebarOutline:
          "bg-sky-500/15 text-xp border-sky-300 border-2 hover:bg-sky-500/20 transition-none",
      },
      size: {
        default: "h-11 px-4 py-2",
        sm: "h-9 px-3 text-xs",
        lg: "h-12  px-8",
        icon: "h-10 w-10",
        rounded: "rounded-full",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps & { loading?: boolean }>(
  (
    { className, variant, size, asChild = false, loading = false, disabled, children, ...props },
    ref,
  ) => {
    const Comp = asChild ? Slot : "button";
    const content =
      loading && !asChild ? (
        <>
          <span
            aria-hidden
            className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
          />
          {children}
        </>
      ) : (
        children
      );
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        disabled={asChild ? undefined : disabled || loading}
        aria-busy={loading || undefined}
        {...props}
      >
        {content}
      </Comp>
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
