import { auth } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import db from "@/db/drizzle";
import { coupons } from "@/db/schema";
const schema = z.object({ code: z.string().trim().min(3).max(40) });
export async function POST(req: NextRequest) {
  const { userId } = await auth(); if (!userId) return NextResponse.json({error:"Unauthorized"},{status:401});
  const parsed = schema.safeParse(await req.json().catch(()=>null)); if (!parsed.success) return NextResponse.json({error:"Invalid code"},{status:400});
  const row = await db.query.coupons.findFirst({ where: eq(coupons.code, parsed.data.code.toUpperCase()) });
  const valid = !!row && row.active && (!row.expiresAt || row.expiresAt > new Date()) && (row.maxRedemptions==null || row.redeemedCount < row.maxRedemptions);
  return NextResponse.json(valid ? { valid: true, discountPercent: row.discountPercent } : { valid: false });
}
