import Link from "next/link";
import { LANGUAGES } from "@/lib/languages";
export const Footer = () => (
  <footer className="border-t-2 p-4">
    <nav aria-label="Popular languages" className="mx-auto flex max-w-screen-lg flex-wrap items-center justify-center gap-2">
      {LANGUAGES.slice(0, 8).map((l) => (<Link key={l.code} href="/courses" className="rounded-lg px-3 py-2 font-bold text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand" dir={l.direction === "rtl" ? "rtl" : undefined}>{l.title}</Link>))}
    </nav>
    <p className="pt-2 text-center text-sm text-muted-foreground">27 languages · <Link className="underline" href="/privacy">Privacy</Link> · <Link className="underline" href="/terms">Terms</Link> · <Link className="underline" href="/refund-policy">Refunds</Link></p>
  </footer>
);
