import { auth } from "@clerk/nextjs/server";
import { and, eq } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import db from "@/db/drizzle";
import { invoices } from "@/db/schema";
import { formatINR } from "@/config/plans";
export async function GET(_req: NextRequest, { params }: { params: { invoiceId: string } }) {
  const { userId } = await auth(); if (!userId) return NextResponse.json({error:"Unauthorized"},{status:401});
  const id = Number(params.invoiceId); if (!Number.isInteger(id)) return NextResponse.json({error:"Invalid id"},{status:400});
  const inv = await db.query.invoices.findFirst({ where: and(eq(invoices.id,id), eq(invoices.userId,userId)) });
  if (!inv) return NextResponse.json({error:"Not found"},{status:404});
  const body = `Lingo receipt\nInvoice #${inv.id}\nPayment: ${inv.razorpayPaymentId ?? "-"}\nAmount: ${formatINR(inv.amount)}\nStatus: ${inv.status}\nDate: ${inv.createdAt.toISOString()}\n`;
  return new NextResponse(body, { headers: { "Content-Type": "text/plain", "Content-Disposition": `attachment; filename="invoice-${inv.id}.txt"` } });
}
