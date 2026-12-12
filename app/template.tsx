"use client";
import { usePathname } from "next/navigation";
import { PageTransition } from "@/lib/motion/components";
/** Keyed App-Router template: enter transition per route (exit animations are
 *  intentionally fade-only via MotionConfig to avoid FrozenRouter complexity). */
export default function Template({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return <PageTransition key={pathname}>{children}</PageTransition>;
}
