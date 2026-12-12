import { auth } from "@clerk/nextjs/server";
/** Pure allowlist parser (unit-tested). Accepts comma-separated ids with
 *  optional whitespace. */
export function parseAdminIds(value: string | undefined | null): Set<string> {
  if (!value) return new Set();
  return new Set(value.split(",").map(s=>s.trim()).filter(Boolean));
}
export function isAdminUserId(userId: string | null | undefined, allowlist: Set<string>): boolean {
  return !!userId && allowlist.has(userId);
}
/** Server-side admin gate: Clerk allowlist env OR session claim role=admin.
 *  NEVER rely on client checks for /admin or admin APIs. */
export const getIsAdmin = async (): Promise<boolean> => {
  const { userId, sessionClaims } = await auth();
  if (!userId) return false;
  if (isAdminUserId(userId, parseAdminIds(process.env.CLERK_ADMIN_IDS))) return true;
  const claims = (sessionClaims ?? {}) as Record<string, unknown>;
  return claims.role === "admin" || claims.org_role === "org:admin";
};
export async function requireAdmin(): Promise<boolean> { return getIsAdmin(); }
