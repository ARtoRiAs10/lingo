import Image from "next/image";
const SRC = { idle: "/mascot.svg", happy: "/mascot.png", sad: "/mascot_sad.svg", celebrating: "/finish.svg" } as const;
export type MascotState = keyof typeof SRC;
/** Mascot with semantic states (single SVG illustration style; decorative by default). */
export function Mascot({ state = "idle", size = 80, label }: { state?: MascotState; size?: number; label?: string }) {
  return <Image src={SRC[state]} alt={label ?? ""} width={size} height={size} aria-hidden={!label} role={label ? "img" : undefined} />;
}
