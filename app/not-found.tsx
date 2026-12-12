import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Mascot } from "@/components/mascot";
import { Reveal } from "@/lib/motion/components";
export default function NotFound(){ return (<main className="flex min-h-[50vh] flex-col items-center justify-center gap-4 p-6 text-center"><Reveal><Mascot state="sad" size={110} /></Reveal><h1 className="font-display text-4xl font-bold">404</h1><p>Page not found.</p><Link href="/learn"><Button>Go to lessons</Button></Link></main>); }
