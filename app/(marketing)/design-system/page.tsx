import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { ThemeToggle } from "@/components/theme-toggle";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Mascot } from "@/components/mascot";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Design system" };
export default function DesignSystemPage() {
  return (<main className="mx-auto max-w-4xl space-y-8 p-6">
    <header className="flex items-center justify-between"><h1 className="font-display text-title font-bold">Design system</h1><ThemeToggle /></header>
    <p className="text-muted-foreground">Tokens in <code>app/globals.css</code> + <code>tailwind.config.ts</code>; motion in <code>lib/motion</code>. Stories: <code>stories/primitives.stories.tsx</code> (Ladle: <code>npx ladle serve</code>). Toggle the theme above for light/dark; reduced-motion is honoured globally.</p>
    <Tabs defaultValue="buttons"><TabsList><TabsTrigger value="buttons">Buttons</TabsTrigger><TabsTrigger value="badges">Badges</TabsTrigger><TabsTrigger value="surfaces">Surfaces</TabsTrigger></TabsList>
      <TabsContent value="buttons" className="flex flex-wrap gap-2 pt-4"><Button>Default</Button><Button variant="primary">Primary</Button><Button variant="secondary">Chunky brand</Button><Button loading>Saving</Button></TabsContent>
      <TabsContent value="badges" className="flex gap-2 pt-4"><Badge>Brand</Badge><Badge variant="xp">XP</Badge><Badge variant="streak">Streak</Badge><Badge variant="heart">Heart</Badge></TabsContent>
      <TabsContent value="surfaces" className="pt-4"><Card className="shadow-3"><CardHeader><CardTitle>Progress & input</CardTitle></CardHeader><CardContent className="space-y-3"><Progress value={60} aria-label="Example progress" /><Skeleton className="h-4 w-1/2" /><Input placeholder="Type here" aria-label="Example input" /></CardContent></Card></TabsContent>
    </Tabs>
    <div className="flex items-end gap-4"><Mascot state="idle" /><Mascot state="happy" /><Mascot state="sad" /><Mascot state="celebrating" /></div>
  </main>);
}
