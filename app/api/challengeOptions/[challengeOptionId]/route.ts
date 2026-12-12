import { eq } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import db from "@/db/drizzle";
import { challengeOptions } from "@/db/schema";
import { getIsAdmin } from "@/lib/admin";
import { challengeOptionBodySchema, parseIdParam } from "@/lib/validation";
import { checkRateLimit, rateLimitExceeded } from "@/lib/rate-limit";

type Ctx = { params: { challengeOptionId: string } };
export const GET = async (_req: NextRequest, { params }: Ctx) => {
  if (!(await getIsAdmin())) return new NextResponse("Unauthorized.", { status: 401 });
  const id = parseIdParam(params.challengeOptionId); if (id === null) return NextResponse.json({error:"Invalid id"},{status:400});
  const data = await db.query.challengeOptions.findFirst({ where: eq(challengeOptions.id, id) });
  return NextResponse.json(data ?? {});
};
export const PUT = async (req: NextRequest, { params }: Ctx) => {
  if (!(await getIsAdmin())) return new NextResponse("Unauthorized.", { status: 401 });
  const rl = await checkRateLimit("admin:put:challengeOptions", 60, 60_000); if (!rl.success) return rateLimitExceeded(rl);
  const id = parseIdParam(params.challengeOptionId); if (id === null) return NextResponse.json({error:"Invalid id"},{status:400});
  const parsed = challengeOptionBodySchema.partial().safeParse(await req.json().catch(()=>null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues.map(i=>i.message).join(", ") }, { status: 400 });
  const patch = parsed.data as Record<string, unknown>;
  const data = await db.update(challengeOptions).set(patch).where(eq(challengeOptions.id, id)).returning();
  return NextResponse.json(data[0] ?? {});
};
export const DELETE = async (_req: NextRequest, { params }: Ctx) => {
  if (!(await getIsAdmin())) return new NextResponse("Unauthorized.", { status: 401 });
  const id = parseIdParam(params.challengeOptionId); if (id === null) return NextResponse.json({error:"Invalid id"},{status:400});
  const data = await db.delete(challengeOptions).where(eq(challengeOptions.id, id)).returning();
  return NextResponse.json(data[0] ?? {});
};
