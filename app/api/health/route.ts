import { NextResponse } from "next/server";
import db from "@/db/drizzle";

function databaseName(): string {
  try {
    return new URL(process.env.DATABASE_URL ?? "").pathname.replace("/", "") || "unknown";
  } catch {
    return "unparseable";
  }
}

/** Public health probe: verifies the connected database matches the current schema.
 *  `databaseName` tells you which DB Vercel is pointing at (not a secret). */
export async function GET() {
  const name = databaseName();
  try {
    const rows = await db.query.courses.findMany({ columns: { id: true, code: true }, limit: 1 });
    const total = await db.query.courses.findMany({ columns: { id: true } });
    return NextResponse.json({
      ok: true,
      database: "current-schema",
      databaseName: name,
      courses: total.length,
      sampleCode: rows[0]?.code ?? null,
    });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        databaseName: name,
        error:
          "database-schema-mismatch: DATABASE_URL does not point at the migrated lingo_prod database (check Vercel env vars, then redeploy)",
      },
      { status: 503 },
    );
  }
}
