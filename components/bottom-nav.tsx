"use client";
import { m } from "framer-motion";
import { Crown, Home, ShoppingBag, Target, Trophy } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
const ITEMS = [
  { href: "/learn", label: "Learn", Icon: Home }, { href: "/leaderboard", label: "Ranks", Icon: Trophy },
  { href: "/quests", label: "Quests", Icon: Target }, { href: "/shop", label: "Shop", Icon: ShoppingBag },
  { href: "/billing", label: "Pro", Icon: Crown },
] as const;
/** Mobile bottom tab bar (44px targets, safe-area inset, sliding indicator). */
export function BottomNav() {
  const pathname = usePathname();
  return (<nav aria-label="Primary" className="fixed inset-x-0 bottom-0 z-nav border-t bg-background/95 backdrop-blur lg:hidden" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
    <ul className="flex">{ITEMS.map(({ href, label, Icon }) => { const active = pathname === href || pathname.startsWith(`${href}/`);
      return (<li key={href} className="flex-1"><Link href={href} aria-current={active?"page":undefined} className="relative flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] font-bold">
        {active && <m.span layoutId="bottom-active" className="absolute inset-x-3 top-0 h-1 rounded-full bg-brand" transition={{ type:"spring", stiffness:500, damping:40 }} aria-hidden />}
        <Icon className={active ? "text-brand" : "text-muted-foreground"} aria-hidden /> <span className={active?"text-brand":"text-muted-foreground"}>{label}</span>
      </Link></li>); })}</ul>
  </nav>);
}
