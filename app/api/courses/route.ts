import { NextResponse, type NextRequest } from "next/server";
import db from "@/db/drizzle";
import { courses } from "@/db/schema";
import { getIsAdmin } from "@/lib/admin";
import {
  buildFilterWhere,
  contentRangeHeader,
  orderByColumn,
  parseSimpleRestParams,
} from "@/lib/admin-list";
import { count } from "drizzle-orm";
import { courseBodySchema } from "@/lib/validation";
import { checkRateLimit, rateLimitExceeded } from "@/lib/rate-limit";

export const GET = async (req: NextRequest) => {
  if (!(await getIsAdmin())) return new NextResponse("Unauthorized.", { status: 401 });
  const rl = await checkRateLimit("admin:get:courses", 120, 60_000);
  if (!rl.success) return rateLimitExceeded(rl);
  const { start, end, sort, order, filters } = parseSimpleRestParams(req.nextUrl.searchParams);
  const where = buildFilterWhere(courses, filters);
  const [{ value: total }] = await db.select({ value: count() }).from(courses).where(where);
  const data = await db.query.courses.findMany({
    where,
    orderBy: orderByColumn(courses, sort, order),
    limit: end - start,
    offset: start,
  });
  return NextResponse.json(data, {
    headers: { "Content-Range": contentRangeHeader("courses", start, end, total) },
  });
};
export const POST = async (req: NextRequest) => {
  if (!(await getIsAdmin())) return new NextResponse("Unauthorized.", { status: 401 });
  const rl = await checkRateLimit("admin:post:courses", 60, 60_000);
  if (!rl.success) return rateLimitExceeded(rl);
  const parsed = courseBodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json(
      { error: parsed.error.issues.map((i) => i.message).join(", ") },
      { status: 400 },
    );
  const data = await db.insert(courses).values(parsed.data).returning();
  return NextResponse.json(data[0]);
};
