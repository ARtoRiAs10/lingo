import { NextResponse, type NextRequest } from "next/server";
import db from "@/db/drizzle";
import { units } from "@/db/schema";
import { getIsAdmin } from "@/lib/admin";
import {
  buildFilterWhere,
  contentRangeHeader,
  orderByColumn,
  parseSimpleRestParams,
} from "@/lib/admin-list";
import { count } from "drizzle-orm";
import { unitBodySchema } from "@/lib/validation";
import { checkRateLimit, rateLimitExceeded } from "@/lib/rate-limit";

export const GET = async (req: NextRequest) => {
  if (!(await getIsAdmin())) return new NextResponse("Unauthorized.", { status: 401 });
  const rl = await checkRateLimit("admin:get:units", 120, 60_000);
  if (!rl.success) return rateLimitExceeded(rl);
  const { start, end, sort, order, filters } = parseSimpleRestParams(req.nextUrl.searchParams);
  const where = buildFilterWhere(units, filters);
  const [{ value: total }] = await db.select({ value: count() }).from(units).where(where);
  const data = await db.query.units.findMany({
    where,
    orderBy: orderByColumn(units, sort, order),
    limit: end - start,
    offset: start,
  });
  return NextResponse.json(data, {
    headers: { "Content-Range": contentRangeHeader("units", start, end, total) },
  });
};
export const POST = async (req: NextRequest) => {
  if (!(await getIsAdmin())) return new NextResponse("Unauthorized.", { status: 401 });
  const rl = await checkRateLimit("admin:post:units", 60, 60_000);
  if (!rl.success) return rateLimitExceeded(rl);
  const parsed = unitBodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json(
      { error: parsed.error.issues.map((i) => i.message).join(", ") },
      { status: 400 },
    );
  const data = await db.insert(units).values(parsed.data).returning();
  return NextResponse.json(data[0]);
};
