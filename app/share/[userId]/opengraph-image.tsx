import { ImageResponse } from "next/og";
import { eq } from "drizzle-orm";
import db from "@/db/drizzle";
import { userProgress } from "@/db/schema";
export const size = { width: 1200, height: 630 }; export const contentType = "image/png";
export default async function OG({ params }: { params: { userId: string } }) {
  const u = await db.query.userProgress.findFirst({ where: eq(userProgress.userId, params.userId), columns:{ userName:true, streak:true, points:true } }).catch(()=>undefined);
  return new ImageResponse((<div style={{ display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", width:"100%", height:"100%", background:"#58cc02", color:"white", fontFamily:"sans-serif" }}><div style={{ fontSize:64, fontWeight:800 }}>Lingo</div><div style={{ fontSize:42, marginTop:16 }}>{u ? `${u.userName} · ${u.streak}-day streak · ${u.points} XP` : "Learn a language today"}</div></div>), size);
}
