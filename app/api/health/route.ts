import { NextResponse } from "next/server";
import db from "@/db/drizzle";

/** Public health probe: verifies the connected database matches the current schema. */
export async function GET() {
  try {
    const rows = await db.query.courses.findMany({ columns: { id: true, code: true }, limit: 1 });
    const total = await db.query.courses.findMany({ columns: { id: true } });
    const dbName = (() => {
      try {
        return new URL(process.env.DATABASE_URL ?? "").pathname.replace("/", "");
      } catch {
        return "unknown";
      }
    })();
    return NextResponse.json({
      ok: true,
      database: "current-schema",
      databaseName: dbName,
      courses: total.length,
      sampleCode: rows[0]?.code ?? null,
    });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error:
          "database-schema-mismatch: DATABASE_URL does not point at the migrated lingo_prod database (check Vercel env vars, then redeploy)",
      },
      { status: 503 },
    );
  }
}
