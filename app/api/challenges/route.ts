import { NextResponse, type NextRequest } from "next/server";
import db from "@/db/drizzle";
import { challenges } from "@/db/schema";
import { getIsAdmin } from "@/lib/admin";
import {
  buildFilterWhere,
  contentRangeHeader,
  orderByColumn,
  parseSimpleRestParams,
} from "@/lib/admin-list";
import { count } from "drizzle-orm";
import { challengeBodySchema } from "@/lib/validation";
import { checkRateLimit, rateLimitExceeded } from "@/lib/rate-limit";

export const GET = async (req: NextRequest) => {
  if (!(await getIsAdmin())) return new NextResponse("Unauthorized.", { status: 401 });
  const rl = await checkRateLimit("admin:get:challenges", 120, 60_000);
  if (!rl.success) return rateLimitExceeded(rl);
  const { start, end, sort, order, filters } = parseSimpleRestParams(req.nextUrl.searchParams);
  const where = buildFilterWhere(challenges, filters);
  const [{ value: total }] = await db.select({ value: count() }).from(challenges).where(where);
  const data = await db.query.challenges.findMany({
    where,
    orderBy: orderByColumn(challenges, sort, order),
    limit: end - start,
    offset: start,
  });
  return NextResponse.json(data, {
    headers: { "Content-Range": contentRangeHeader("challenges", start, end, total) },
  });
};
export const POST = async (req: NextRequest) => {
  if (!(await getIsAdmin())) return new NextResponse("Unauthorized.", { status: 401 });
  const rl = await checkRateLimit("admin:post:challenges", 60, 60_000);
  if (!rl.success) return rateLimitExceeded(rl);
  const parsed = challengeBodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json(
      { error: parsed.error.issues.map((i) => i.message).join(", ") },
      { status: 400 },
    );
  const data = await db.insert(challenges).values(parsed.data).returning();
  return NextResponse.json(data[0]);
};
