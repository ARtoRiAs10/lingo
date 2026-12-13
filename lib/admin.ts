import { auth, clerkClient } from "@clerk/nextjs/server";

/** Pure allowlist parser (unit-tested). Accepts comma-separated ids with
 *  optional whitespace. */
export function parseAdminIds(value: string | undefined | null): Set<string> {
  if (!value) return new Set();
  return new Set(
    value
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
  );
}
export function isAdminUserId(userId: string | null | undefined, allowlist: Set<string>): boolean {
  return !!userId && allowlist.has(userId);
}

/** Admin emails: CLERK_ADMIN_EMAILS env (comma-separated) plus the built-in
 *  owner fallback so production keeps admin access even if the Vercel env
 *  var is unset/overwritten by the Neon/Clerk integration. */
export const DEFAULT_ADMIN_EMAILS: readonly string[] = ["gauravkum2002@gmail.com"];
export function parseAdminEmails(value: string | undefined | null): Set<string> {
  const fromEnv = value
    ? value
        .split(",")
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean)
    : [];
  return new Set([...fromEnv, ...DEFAULT_ADMIN_EMAILS]);
}
export function isAdminEmail(email: string | null | undefined, allowlist: Set<string>): boolean {
  return !!email && allowlist.has(email.trim().toLowerCase());
}

/** Clerk public_metadata shape accepted as admin: { role: "admin" } or { isAdmin: true }. */
export function hasAdminPublicMetadata(metadata: unknown): boolean {
  if (!metadata || typeof metadata !== "object") return false;
  const m = metadata as Record<string, unknown>;
  return m.role === "admin" || m.isAdmin === true;
}

async function getClerkUser(userId: string) {
  try {
    const client = await clerkClient();
    return await client.users.getUser(userId);
  } catch {
    return null; // fail closed: Clerk outage => not admin (env/claim paths still apply above/below)
  }
}

/** Server-side admin gate. Grants access via ANY of:
 *  1. CLERK_ADMIN_IDS env allowlist (user ids), or
 *  2. session claim role=admin / org_role=org:admin, or
 *  3. Clerk public_metadata { role: "admin" } / { isAdmin: true } (Backend API lookup), or
 *  4. primary email in CLERK_ADMIN_EMAILS (+ built-in owner fallback).
 *  NEVER rely on client checks for /admin or admin APIs. */
export const getIsAdmin = async (): Promise<boolean> => {
  const { userId, sessionClaims } = await auth();
  if (!userId) return false;
  if (isAdminUserId(userId, parseAdminIds(process.env.CLERK_ADMIN_IDS))) return true;
  const claims = (sessionClaims ?? {}) as Record<string, unknown>;
  if (claims.role === "admin" || claims.org_role === "org:admin") return true;
  const user = await getClerkUser(userId);
  if (!user) return false;
  if (hasAdminPublicMetadata(user.publicMetadata)) return true;
  const email = user.primaryEmailAddress?.emailAddress ?? user.emailAddresses?.[0]?.emailAddress;
  return isAdminEmail(email, parseAdminEmails(process.env.CLERK_ADMIN_EMAILS));
};
export async function requireAdmin(): Promise<boolean> {
  return getIsAdmin();
}
