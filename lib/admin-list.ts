import { and, asc, desc, eq, type SQL } from "drizzle-orm";
import type { PgTable } from "drizzle-orm/pg-core";

/**
 * ra-data-simple-rest list semantics for the admin APIs (app/api/{courses,
 * units,lessons,challenges,challengeOptions}):
 *   GET ?_sort=id&_order=ASC&_start=0&_end=25&_filters={}
 *   -> JSON array page + `Content-Range: <resource> <start>-<end-1>/<total>`
 * Without the header react-admin cannot compute pagination and discards the
 * list ("Content-Range header is missing" + empty grid), so every admin
 * list endpoint must go through these helpers.
 */
export type SimpleRestParams = {
  start: number;
  /** exclusive */
  end: number;
  sort?: string;
  order: "ASC" | "DESC";
  filters: Record<string, string>;
};

export function parseSimpleRestParams(sp: URLSearchParams): SimpleRestParams {
  const start = Math.max(0, Number.parseInt(sp.get("_start") ?? "0", 10) || 0);
  const rawEnd = Number.parseInt(sp.get("_end") ?? "", 10);
  const end = Number.isFinite(rawEnd) && rawEnd > start ? rawEnd : start + 25;
  const sort = sp.get("_sort") || undefined;
  const order = (sp.get("_order") || "ASC").toUpperCase() === "DESC" ? "DESC" : "ASC";
  let filters: Record<string, string> = {};
  try {
    const parsed = JSON.parse(sp.get("_filters") ?? "{}") as Record<string, unknown>;
    if (parsed && typeof parsed === "object")
      filters = Object.fromEntries(
        Object.entries(parsed)
          .filter(([, v]) => v !== undefined && v !== null && v !== "")
          .map(([k, v]) => [k, String(v)]),
      );
  } catch {
    filters = {};
  }
  return { start, end, sort, order, filters };
}

/** `courses 0-24/27` style header. `end` is exclusive (react-admin convention). */
export function contentRangeHeader(
  resource: string,
  start: number,
  end: number,
  total: number,
): string {
  if (total <= 0) return `${resource} 0-0/0`;
  const last = Math.max(start, Math.min(end, total) - 1);
  return `${resource} ${start}-${last}/${total}`;
}

type AnyColumnLike = { dataType?: unknown };
function columnOf(table: PgTable, field: string): AnyColumnLike | undefined {
  const cols = table as unknown as Record<string, unknown>;
  const candidate = cols[field];
  if (candidate && typeof candidate === "object" && "dataType" in candidate)
    return candidate as AnyColumnLike;
  return undefined;
}

/** Sort column by field name, falling back to `id` (or the first column). */
export function orderByColumn(
  table: PgTable,
  sort: string | undefined,
  order: "ASC" | "DESC",
): SQL {
  const col =
    (sort ? columnOf(table, sort) : undefined) ??
    columnOf(table, "id") ??
    Object.values(table as unknown as Record<string, unknown>).find(
      (v): v is AnyColumnLike => !!v && typeof v === "object" && "dataType" in (v as object),
    );
  if (!col) throw new Error("admin-list: table has no columns");
  return (order === "DESC" ? desc : asc)(col as never);
}

/** Equality filters for known columns only; numeric/boolean values coerced
 *  to the column's native type so pg comparisons type-check server-side. */
export function buildFilterWhere(table: PgTable, filters: Record<string, string>): SQL | undefined {
  const conds: SQL[] = [];
  for (const [field, raw] of Object.entries(filters)) {
    const col = columnOf(table, field);
    if (!col) continue;
    if (col.dataType === "number") {
      const n = Number(raw);
      if (Number.isNaN(n)) continue;
      conds.push(eq(col as never, n as never));
    } else if (col.dataType === "boolean") {
      conds.push(eq(col as never, (raw === "true") as never));
    } else {
      conds.push(eq(col as never, raw as never));
    }
  }
  return conds.length ? and(...conds) : undefined;
}
