"use client";

import { useCallback } from "react";
import { m } from "framer-motion";
import { MOTION } from "@/lib/motion/tokens";

import Image from "next/image";
import { useAudio, useKey } from "react-use";

import { challenges } from "@/db/schema";
import { cn } from "@/lib/utils";

type CardProps = {
  id: number;
  text: string;
  imageSrc: string | null;
  audioSrc: string | null;
  shortcut: string;
  selected?: boolean;
  onClick: () => void;
  status?: "correct" | "wrong" | "none";
  disabled?: boolean;
  type: (typeof challenges.$inferSelect)["type"];
};

export const Card = ({
  text,
  imageSrc,
  audioSrc,
  shortcut,
  selected,
  onClick,
  status,
  disabled,
  type,
}: CardProps) => {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [audio, _, controls] = useAudio({ src: audioSrc || "" });

  const handleClick = useCallback(() => {
    if (disabled) return;

    void controls.play();
    onClick();
  }, [disabled, onClick, controls]);

  useKey(shortcut, handleClick, {}, [handleClick]);

  return (
    <m.div
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.97 }}
      transition={MOTION.spring.snappy}
      animate={
        selected && status === "wrong"
          ? { x: [0, -10, 10, -8, 8, 0], scale: 1 }
          : selected && status === "correct"
            ? { scale: [1, 1.06, 1] }
            : { scale: 1, x: 0 }
      }
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-pressed={selected}
      aria-disabled={disabled}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleClick();
        }
      }}
      onClick={handleClick}
      className={cn(
        "h-full cursor-pointer rounded-xl border-2 border-b-4 p-4 hover:bg-accent active:border-b-2 lg:p-6",
        selected && "border-xp/60 bg-xp/15 hover:bg-xp/15",
        selected && status === "correct" && "border-success/60 bg-success/15 hover:bg-success/15",
        selected && status === "wrong" && "border-danger/60 bg-danger/15 hover:bg-danger/15",
        disabled && "pointer-events-none",
        type === "ASSIST" && "w-full lg:p-3",
      )}
    >
      {audio}
      {imageSrc && (
        <div className="relative mb-4 aspect-square max-h-[80px] w-full lg:max-h-[150px]">
          <Image src={imageSrc} fill sizes="(max-width: 1024px) 50vw, 200px" alt="" aria-hidden />
        </div>
      )}

      <div
        className={cn("flex items-center justify-between", type === "ASSIST" && "flex-row-reverse")}
      >
        {type === "ASSIST" && <div aria-hidden />}
        <p
          className={cn(
            "script-content text-sm text-muted-foreground lg:text-base",
            selected && "text-xp",
            selected && status === "correct" && "text-success",
            selected && status === "wrong" && "text-danger",
          )}
        >
          {text}
        </p>

        <div
          className={cn(
            "flex h-[20px] w-[20px] items-center justify-center rounded-lg border-2 text-xs font-semibold text-muted-foreground lg:h-[30px] lg:w-[30px] lg:text-[15px]",
            selected && "border-xp text-xp",
            selected && status === "correct" && "border-success text-success",
            selected && status === "wrong" && "border-danger text-danger",
          )}
        >
          {shortcut}
        </div>
      </div>
    </m.div>
  );
};
