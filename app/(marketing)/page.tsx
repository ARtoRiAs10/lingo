"use client";
import { useState } from "react";
import { ClerkLoaded, ClerkLoading, SignedIn, SignedOut, SignInButton, SignUpButton } from "@clerk/nextjs";
import { Flame, Gem, Heart, Loader, Languages, Repeat, ShieldCheck, Trophy } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AnimatedNumber, Reveal, Stagger, StaggerItem } from "@/lib/motion/components";
import { LANGUAGES } from "@/lib/languages";
import { PLANS, formatINR } from "@/config/plans";
import { Mascot } from "@/components/mascot";

const FEATURES = [
  { Icon: Languages, title: "27 languages, foundation to fluency", text: "20 units per course — from first greetings to debate and idioms — with speaking, listening and typing challenges." },
  { Icon: Repeat, title: "Practice that sticks", text: "Spaced repetition (SM-2) resurfaces words right before you'd forget them." },
  { Icon: Flame, title: "Streaks & leagues", text: "Timezone-aware streaks, freezes, and weekly Bronze→Diamond leagues with friends." },
  { Icon: Trophy, title: "Quests & achievements", text: "Daily goals, gem rewards and badges that celebrate real milestones." },
  { Icon: ShieldCheck, title: "Secure INR payments", text: "Pro via Razorpay subscriptions — UPI, cards, netbanking and wallets. Cancel anytime at period end." },
  { Icon: Heart, title: "Fair hearts", text: "Free hearts regenerate over time; Pro is unlimited, enforced server-side." },
] as const;
const FAQS = [
  ["Is content reviewed?", "Courses are labelled Beta until a native-speaker reviewer approves them. Report mistakes in-lesson and they'll enter the admin review queue."],
  ["How does Pro billing work?", "Monthly ₹499 or yearly ₹2,999 via Razorpay, auto-renewing until you cancel at period end in Billing (no questions, no dark patterns)."],
  ["Which languages can I learn?", "Spanish, French, German, Japanese, Korean, Russian, Chinese (Simplified), plus 20 Indian languages including Hindi, Bengali, Tamil, Telugu and Urdu."],
  ["Can I learn on mobile?", "Yes — installable PWA with a thumb-friendly bottom bar and offline caching of your current lesson."],
] as const;

export default function Home() {
  const [yearly, setYearly] = useState(true);
  const price = yearly ? PLANS.pro_yearly.amountPaise : PLANS.pro_monthly.amountPaise;
  return (<div className="w-full">
    <section className="mx-auto flex max-w-[998px] flex-col items-center gap-8 p-6 text-center lg:flex-row lg:text-left">
      <div className="relative h-[240px] w-[240px] lg:h-[380px] lg:w-[424px]"><Image src="/hero.svg" fill sizes="(max-width:1024px) 240px, 424px" alt="" priority /></div>
      <div className="flex flex-col items-center gap-6 lg:items-start">
        <Badge variant="streak">21,600+ challenges · Beta</Badge>
        <h1 className="text-display font-display font-bold text-balance">Learn a language to fluency, in minutes a day.</h1>
        <p className="max-w-[480px] text-lg text-muted-foreground">Bite-size lessons, speaking practice, streaks and leagues — from your very first “namaste” to holding a debate.</p>
        <div className="flex w-full max-w-[330px] flex-col items-center gap-3">
          <ClerkLoading><Loader className="h-5 w-5 animate-spin text-muted-foreground" aria-label="Loading" /></ClerkLoading>
          <ClerkLoaded>
            <SignedOut>
              <SignUpButton mode="modal" forceRedirectUrl="/onboarding" signInForceRedirectUrl="/learn"><Button size="lg" variant="secondary" className="w-full">Get started free</Button></SignUpButton>
              <SignInButton mode="modal" forceRedirectUrl="/learn"><Button size="lg" variant="primaryOutline" className="w-full">I already have an account</Button></SignInButton>
            </SignedOut>
            <SignedIn><Button size="lg" variant="secondary" className="w-full" asChild><Link href="/learn">Continue learning</Link></Button></SignedIn>
          </ClerkLoaded>
        </div>
        <p className="text-sm text-muted-foreground">Free forever · Pro from <span className="tabular-nums">{formatINR(PLANS.pro_monthly.amountPaise)}/month</span></p>
      </div>
    </section>

    <section aria-label="Languages" className="overflow-hidden border-y-2 py-4" dir="ltr">
      <div className="animate-marquee flex w-max gap-8 whitespace-nowrap pr-8">
        {[...LANGUAGES, ...LANGUAGES].map((l, i) => (<span key={`${l.code}-${i}`} aria-hidden={i >= LANGUAGES.length} className="font-display font-bold">{l.nativeName} <span className="font-normal text-muted-foreground">· {l.title}</span></span>))}
      </div>
    </section>

    <section className="mx-auto max-w-[998px] p-6" aria-label="Features">
      <Reveal><h2 className="text-title font-display text-center font-bold">Everything you need to actually reach fluency</h2></Reveal>
      <Stagger className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map(({ Icon, title, text }) => (<StaggerItem key={title}><div className="h-full rounded-2xl border-2 p-5 shadow-1 transition-transform duration-fast hover:-translate-y-1 hover:shadow-3"><Icon className="mb-3 h-8 w-8 text-brand" aria-hidden /><h3 className="mb-1 font-bold">{title}</h3><p className="text-sm text-muted-foreground">{text}</p></div></StaggerItem>))}
      </Stagger>
      <Reveal className="mt-8 flex flex-wrap justify-center gap-6 text-center">
        <p><strong className="font-display text-2xl tabular-nums">27</strong><br /><span className="text-muted-foreground">languages</span></p>
        <p><strong className="font-display text-2xl tabular-nums">20</strong><br /><span className="text-muted-foreground">units per course</span></p>
        <p><strong className="font-display text-2xl tabular-nums">800</strong><br /><span className="text-muted-foreground">challenges per course</span></p>
        <p><strong className="font-display text-2xl tabular-nums">12</strong><br /><span className="text-muted-foreground">interface languages</span></p>
      </Reveal>
    </section>

    <section className="mx-auto max-w-[998px] p-6 text-center" aria-label="Pricing">
      <Reveal><h2 className="text-title font-display font-bold">Simple, honest pricing</h2><p className="mt-2 text-muted-foreground">Unlimited hearts, streak freeze, all courses. Cancel at period end anytime.</p></Reveal>
      <div className="mt-6 inline-flex rounded-xl bg-muted p-1" role="group" aria-label="Billing period">
        <Button variant={!yearly ? "secondary" : "ghost"} onClick={() => setYearly(false)} aria-pressed={!yearly}>Monthly</Button>
        <Button variant={yearly ? "secondary" : "ghost"} onClick={() => setYearly(true)} aria-pressed={yearly}>Yearly −50%</Button>
      </div>
      <Reveal className="mx-auto mt-6 max-w-md rounded-2xl border-2 p-8 shadow-3">
        <h3 className="font-display text-xl font-bold">Lingo Pro</h3>
        <p className="my-4 font-display text-5xl font-bold"><AnimatedNumber value={price} format={(n) => formatINR(Math.round(n))} /></p>
        <p className="mb-6 text-muted-foreground">{yearly ? "per year · about ₹250/month" : "per month"} · billed via Razorpay (UPI, cards, netbanking, wallets)</p>
        <ul className="mb-6 space-y-2 text-left">
          <li className="flex gap-2"><Heart className="text-heart" aria-hidden /> Unlimited hearts</li>
          <li className="flex gap-2"><Flame className="text-streak" aria-hidden /> Automatic streak freeze protection</li>
          <li className="flex gap-2"><Languages className="text-brand" aria-hidden /> Every course, including Beta languages</li>
          <li className="flex gap-2"><Gem className="text-gem" aria-hidden /> Member gem rewards from quests</li>
        </ul>
        <Button size="lg" variant="secondary" className="w-full" asChild><Link href="/billing">Go Pro with Razorpay</Link></Button>
      </Reveal>
    </section>

    <section className="mx-auto max-w-[760px] p-6" aria-label="Frequently asked questions">
      <Reveal><h2 className="text-title font-display text-center font-bold">FAQ</h2></Reveal>
      <div className="mt-6 space-y-3">{FAQS.map(([q, a]) => (<details key={q} className="rounded-xl border-2 p-4"><summary className="cursor-pointer font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded">{q}</summary><p className="mt-2 text-muted-foreground">{a}</p></details>))}</div>
    </section>

    <section className="mx-auto flex max-w-[998px] flex-col items-center gap-4 p-10 text-center">
      <Mascot state="celebrating" size={120} />
      <h2 className="text-title font-display font-bold">Your first lesson takes two minutes.</h2>
      <Button size="lg" variant="secondary" asChild><Link href="/courses">Pick a language</Link></Button>
    </section>
  </div>);
}
