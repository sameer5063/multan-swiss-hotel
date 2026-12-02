import { eq } from "drizzle-orm";
import { db } from "@/db";
import { adminSessions, adminUsers } from "@/db/schema";
import { verifyTotp } from "@/lib/totp";
import { clientIp, rateLimit } from "@/lib/security";
import { createSession, getSessionFromCookie, logActivity, setSessionCookie } from "@/lib/auth";
import { createHash } from "crypto";

export const dynamic = "force-dynamic";
const MAX_FAIL = 5;
const LOCK_MS = 15 * 60 * 1000;

export async function POST(req: Request) {
  try {
    const ip = clientIp(req);
    if (!rateLimit(`2fa:${ip}`, 10, 60_000).ok)
      return Response.json({ ok: false, error: "Too many attempts. Try again in a minute." }, { status: 429 });

    const pending = await getSessionFromCookie(true);
    if (!pending) return Response.json({ ok: false, error: "Session expired. Please log in again." }, { status: 401 });

    const body = await req.json().catch(() => null);
    const code = String(body?.code ?? "").replace(/\s/g, "");
    if (!/^\d{6}$/.test(code)) return Response.json({ ok: false, error: "Enter the 6-digit code." }, { status: 400 });
    if (!pending.admin.totpSecret)
      return Response.json({ ok: false, error: "Two-factor is not set up." }, { status: 400 });

    if (pending.admin.lockedUntil && pending.admin.lockedUntil.getTime() > Date.now()) {
      return Response.json({ ok: false, error: "Account is temporarily locked. Try again later." }, { status: 423 });
    }

    if (!verifyTotp(code, pending.admin.totpSecret)) {
      // Per-ACCOUNT lockout (the per-IP limiter above is only in memory and does not
      // hold across serverless instances). 6-digit codes must not be guessable.
      const fails = (pending.admin.failedAttempts ?? 0) + 1;
      const locked = fails >= MAX_FAIL;
      await db
        .update(adminUsers)
        .set({ failedAttempts: fails, lockedUntil: locked ? new Date(Date.now() + LOCK_MS) : null })
        .where(eq(adminUsers.id, pending.admin.id));
      if (locked) await db.delete(adminSessions).where(eq(adminSessions.id, pending.session.id));
      await logActivity({ adminId: pending.admin.id, action: locked ? "2fa_failed_locked" : "2fa_failed", ip });
      // Generic message
      return Response.json({ ok: false, error: "That code did not work. Try again." }, { status: 401 });
    }

    // consume pending session, issue full session
    await db.delete(adminSessions).where(eq(adminSessions.id, pending.session.id));
    const raw = await createSession(pending.admin.id, { ip });
    await setSessionCookie(raw, false);
    await db.update(adminUsers).set({ failedAttempts: 0, lockedUntil: null, lastLogin: new Date() }).where(eq(adminUsers.id, pending.admin.id));
    await logActivity({ adminId: pending.admin.id, action: "login_success_2fa", ip });
    return Response.json({ ok: true });
  } catch {
    return Response.json({ ok: false, error: "Verification failed." }, { status: 500 });
  }
}

export { createHash };
