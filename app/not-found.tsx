import Link from "next/link";
import { Button } from "@/components/ui/button";
export default function NotFound(){ return (<main className="flex min-h-[50vh] flex-col items-center justify-center gap-4 p-6 text-center"><h1 className="text-4xl font-bold">404</h1><p>Page not found.</p><Link href="/learn"><Button>Go to lessons</Button></Link></main>); }
