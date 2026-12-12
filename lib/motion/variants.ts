import type { Variants } from "framer-motion";
import { MOTION } from "./tokens";
export const fadeIn: Variants = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { duration: MOTION.duration.base } } };
export const fadeUp: Variants = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: MOTION.duration.base, ease: MOTION.ease.soft } } };
export const scaleIn: Variants = { hidden: { opacity: 0, scale: 0.96 }, show: { opacity: 1, scale: 1, transition: MOTION.spring.snappy } };
export const popIn: Variants = { hidden: { opacity: 0, scale: 0.8 }, show: { opacity: 1, scale: 1, transition: MOTION.spring.bouncy } };
export const shake: Variants = { shake: { x: [0,-10,10,-8,8,-4,0], transition: { duration: 0.4 } } };
export const staggerContainer: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.06, delayChildren: 0.05 } } };
export const listItem: Variants = { hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0, transition: { duration: MOTION.duration.base, ease: MOTION.ease.soft } } };
/** Direction-aware horizontal offset (mirrored under dir=rtl). */
export function dirX(distance: number): number {
  return typeof document !== "undefined" && document.documentElement.dir === "rtl" ? -distance : distance;
}
export const slideInFromRight: Variants = { hidden: { opacity: 0, x: 24 }, show: { opacity: 1, x: 0, transition: { duration: MOTION.duration.base } } };
