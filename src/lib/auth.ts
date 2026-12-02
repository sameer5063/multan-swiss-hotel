import { createHash, randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { adminSessions, adminUsers } from "@/db/schema";

const SESSION_COOKIE = "msh_admin_session";
const SESSION_TTL_MS = 30 * 60 * 1000; // 30 min inactivity logout
const PENDING_TTL_MS = 5 * 60 * 1000;

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  try {
    const [salt, hash] = stored.split(":");
    if (!salt || !hash) return false;
    const derived = scryptSync(password, salt, 64).toString("hex");
    const a = Buffer.from(hash, "hex");
    const b = Buffer.from(derived, "hex");
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

function sha256(s: string): string {
  return createHash("sha256").update(s).digest("hex");
}

export async function createSession(adminId: string, opts: { pending2fa?: boolean; ip?: string }) {
  const raw = randomBytes(32).toString("hex");
  const ttl = opts.pending2fa ? PENDING_TTL_MS : SESSION_TTL_MS;
  await db.insert(adminSessions).values({
    adminId,
    tokenHash: sha256(raw),
    expiresAt: new Date(Date.now() + ttl),
    isPending2fa: opts.pending2fa ?? false,
    ipAddress: opts.ip ?? null,
  });
  return raw;
}

export async function getSessionFromCookie(pendingOnly = false) {
  const jar = await cookies();
  const raw = jar.get(SESSION_COOKIE)?.value;
  if (!raw) return null;
  const rows = await db
    .select({ s: adminSessions, u: adminUsers })
    .from(adminSessions)
    .innerJoin(adminUsers, eq(adminSessions.adminId, adminUsers.id))
    .where(eq(adminSessions.tokenHash, sha256(raw)))
    .limit(1);
  const row = rows[0];
  if (!row) return null;
  if (row.s.expiresAt.getTime() < Date.now()) {
    await db.delete(adminSessions).where(eq(adminSessions.id, row.s.id));
    return null;
  }
  if (pendingOnly && !row.s.isPending2fa) return null;
  if (!pendingOnly && row.s.isPending2fa) return null;
  if (!row.u.isActive) return null;
  return { session: row.s, admin: row.u, raw };
}

export async function requireAdmin() {
  const found = await getSessionFromCookie(false);
  if (!found) return null;
  // sliding expiry: extend on every authenticated request (DB row AND browser cookie,
  // otherwise the cookie dies 30 min after login even if the admin is active)
  await db
    .update(adminSessions)
    .set({ expiresAt: new Date(Date.now() + SESSION_TTL_MS) })
    .where(eq(adminSessions.id, found.session.id));
  try {
    await setSessionCookie(found.raw, false);
  } catch {
    /* cookies are read-only outside route handlers — the DB expiry is still extended */
  }
  return found;
}

export async function setSessionCookie(raw: string, pending: boolean) {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, raw, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: pending ? 5 * 60 : 30 * 60,
  });
}

export async function clearSessionCookie() {
  const jar = await cookies();
  const raw = jar.get(SESSION_COOKIE)?.value;
  if (raw) {
    await db.delete(adminSessions).where(eq(adminSessions.tokenHash, sha256(raw)));
  }
  jar.set(SESSION_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
}

export async function logActivity(opts: {
  adminId: string | null;
  action: string;
  entityType?: string;
  entityId?: string;
  details?: unknown;
  ip?: string;
}) {
  const { activityLog } = await import("@/db/schema");
  await db.insert(activityLog).values({
    adminId: opts.adminId,
    action: opts.action,
    entityType: opts.entityType ?? null,
    entityId: opts.entityId ?? null,
    details: (opts.details as object) ?? null,
    ipAddress: opts.ip ?? null,
  });
}

export { SESSION_COOKIE };
export async function touchPending() {
  return getSessionFromCookie(true);
}
export { and };
