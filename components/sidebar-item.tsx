"use client";
import { m } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
type Props = { label: string; iconSrc: string; href: string };
export const SidebarItem = ({ label, iconSrc, href }: Props) => {
  const pathname = usePathname(); const active = pathname === href;
  return (<Button variant={active ? "sidebarOutline" : "sidebar"} className="relative h-[52px] justify-start" asChild>
    <Link href={href} aria-current={active ? "page" : undefined}>
      {active && <m.span layoutId="sidebar-active" className="absolute inset-0 rounded-xl bg-brand/15" transition={{ type: "spring", stiffness: 500, damping: 40 }} aria-hidden />}
      <Image src={iconSrc} alt="" className="relative mr-0 lg:mr-5" height={32} width={32} />
      <span className="relative sr-only lg:not-sr-only">{label}</span>
    </Link>
  </Button>);
};
