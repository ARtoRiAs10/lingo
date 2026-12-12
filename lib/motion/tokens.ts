/** Motion tokens — animate transform/opacity only; durations ≤600ms decorative. */
export const MOTION = {
  duration: { fast: 0.15, base: 0.25, slow: 0.4 },
  ease: { snappy: [0.2, 0.9, 0.25, 1] as const, soft: [0.4, 0, 0.2, 1] as const },
  spring: {
    snappy: { type: "spring", stiffness: 500, damping: 35, mass: 0.8 },
    gentle: { type: "spring", stiffness: 260, damping: 28, mass: 0.9 },
    bouncy: { type: "spring", stiffness: 320, damping: 17, mass: 0.7 },
  },
} as const;
