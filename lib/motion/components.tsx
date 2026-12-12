"use client";
import { LazyMotion, MotionConfig, animate, domAnimation, m, useReducedMotion } from "framer-motion";
import { useEffect, useRef, type ReactNode } from "react";
import { MOTION } from "./tokens";
import { fadeUp, listItem, staggerContainer } from "./variants";

/** Root motion provider: LazyMotion(domAnimation) keeps bundle lean; reducedMotion="user" honours OS setting. */
export function MotionProvider({ children }: { children: ReactNode }) {
  return (<LazyMotion features={domAnimation} strict={false}><MotionConfig reducedMotion="user">{children}</MotionConfig></LazyMotion>);
}
export function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  return (<m.div className={className} initial="hidden" whileInView="show" viewport={{ once: true, margin: "-40px" }} variants={fadeUp} transition={{ delay }}>{children}</m.div>);
}
export function Stagger({ children, className }: { children: ReactNode; className?: string }) {
  return (<m.div className={className} initial="hidden" whileInView="show" viewport={{ once: true, margin: "-40px" }} variants={staggerContainer}>{children}</m.div>);
}
export function StaggerItem({ children, className }: { children: ReactNode; className?: string }) {
  return (<m.div className={className} variants={listItem}>{children}</m.div>);
}
export function PageTransition({ children }: { children: ReactNode }) {
  return (<m.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: MOTION.duration.base, ease: MOTION.ease.soft }}>{children}</m.div>);
}
export function Pressable({ children, className, onClick, ariaLabel }: { children: ReactNode; className?: string; onClick?: () => void; ariaLabel?: string }) {
  return (<m.button type="button" aria-label={ariaLabel} onClick={onClick} className={className} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }} transition={MOTION.spring.snappy}>{children}</m.button>);
}
/** Animated tabular number (XP/gems/prices). Instant under reduced motion. */
export function AnimatedNumber({ value, format, className }: { value: number; format?: (n:number)=>string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null); const prev = useRef(0); const reduce = useReducedMotion();
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const fmt = format ?? ((n:number)=>new Intl.NumberFormat().format(Math.round(n)));
    if (reduce) { el.textContent = fmt(value); prev.current = value; return; }
    const controls = animate(prev.current, value, { duration: MOTION.duration.slow, ease: "easeOut", onUpdate: (v)=>{ el.textContent = fmt(v); } });
    prev.current = value; return ()=>controls.stop();
  }, [value, format, reduce]);
  return <span ref={ref} className={`tabular-nums ${className ?? ""}`}>{new Intl.NumberFormat().format(value)}</span>;
}
/** Floating "+10 XP" reward that rises and fades (transform/opacity only). */
export function FloatingReward({ text, rewardKey }: { text: string; rewardKey: string }) {
  return (<m.span key={rewardKey} initial={{ opacity: 1, y: 0 }} animate={{ opacity: 0, y: -28 }} transition={{ duration: 0.5 }} className="pointer-events-none absolute -top-2 right-2 font-display font-bold text-xp" aria-hidden>{text}</m.span>);
}
