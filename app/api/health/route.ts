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
 *  `databaseName` tells you which DB this deployment is pointing at (not a secret).
 *  A schema mismatch here surfaces in browsers as the opaque Next.js digest error
 *  ("An error occurred in the Server Components render") on every DB-backed page. */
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
          "database-schema-mismatch: DATABASE_URL database is not migrated+seeded with the current schema. Local .env uses lingo_prod; the Vercel/Neon integration sets neondb on the same endpoint — BOTH must stay migrated+seeded (see README: Deployment databases)",
      },
      { status: 503 },
    );
  }
}
