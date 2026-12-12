"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { updateStudySettings } from "@/action/user-progress";
const SAMPLE = [
  { q: "“The man” in Spanish?", options: ["el hombre","la mujer","el libro"], correct: 0 },
  { q: "“Thank you” in French?", options: ["bonjour","merci","eau"], correct: 1 },
  { q: "“Water” in Hindi?", options: ["पानी","घर","किताब"], correct: 0 },
  { q: "“Cat” in Japanese?", options: ["犬","猫","本"], correct: 1 },
  { q: "“Friend” in Tamil?", options: ["நண்பன்","வீடு","பள்ளி"], correct: 0 },
];
export function OnboardingForm() {
  const router = useRouter(); const [answers, setAnswers] = useState<Record<number,number>>({}); const [goal, setGoal] = useState(10); const [avatar, setAvatar] = useState("/mascot.svg");
  const [pending, start] = useTransition();
  const score = SAMPLE.reduce((s,item,i)=> s + (answers[i]===item.correct ? 1:0), 0);
  const level = score >= 4 ? "Unit 4 (intermediate start)" : score >= 2 ? "Unit 2 (elementary start)" : "Unit 1 (beginner start)";
  const save = () => start(()=>{ updateStudySettings({ dailyGoalMinutes: goal as 5|10|20, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone, avatarSrc: avatar }).then(()=>{ toast.success(`Goal saved — placement suggests ${level}.`); router.push("/learn"); }).catch(()=>toast.error("Could not save.")); });
  return (<div className="space-y-6">
    <fieldset><legend className="font-bold">Placement test (optional)</legend>
      {SAMPLE.map((item,i)=>(<div key={i} className="mt-3"><p>{item.q}</p><div className="flex gap-2">{item.options.map((o,oi)=>(<Button key={oi} type="button" variant={answers[i]===oi?"primary":"secondary"} onClick={()=>setAnswers(a=>({...a,[i]:oi}))} aria-pressed={answers[i]===oi}>{o}</Button>))}</div></div>))}
      <p className="mt-2 text-sm text-muted-foreground">Score: {score}/{SAMPLE.length} → suggested start: {level}</p></fieldset>
    <fieldset><legend className="font-bold">Daily goal</legend><div className="flex gap-2">{[5,10,20].map(m=>(<Button key={m} type="button" variant={goal===m?"primary":"secondary"} onClick={()=>setGoal(m)} aria-pressed={goal===m}>{m} min</Button>))}</div></fieldset>
    <fieldset><legend className="font-bold">Avatar</legend><div className="flex gap-2">{["/mascot.svg","/mascot_bad.svg","/mascot_sad.svg"].map(src=>(<Button key={src} type="button" variant={avatar===src?"primary":"secondary"} onClick={()=>setAvatar(src)} aria-pressed={avatar===src}>{src.includes("bad")?"Grumpy":src.includes("sad")?"Sleepy":"Happy"}</Button>))}</div></fieldset>
    <Button onClick={save} disabled={pending}>{pending?"Saving…":"Save & start learning"}</Button>
  </div>);
}
