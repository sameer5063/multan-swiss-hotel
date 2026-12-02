import { eq } from "drizzle-orm";
import { db } from "@/db";
import { adminUsers } from "@/db/schema";
import { cleanStr, badRequest } from "@/lib/validation";
import { clientIp, rateLimit } from "@/lib/security";
import { createSession, logActivity, setSessionCookie, verifyPassword } from "@/lib/auth";

export const dynamic = "force-dynamic";
const MAX_FAIL = 5;
const LOCK_MS = 15 * 60 * 1000;

export async function POST(req: Request) {
  try {
    const ip = clientIp(req);
    if (!rateLimit(`login:${ip}`, 10, 60_000).ok)
      return Response.json({ ok: false, error: "Too many attempts. Try again in a minute." }, { status: 429 });

    const body = await req.json().catch(() => null);
    // Generic messages only — never reveal whether the email exists.
    const fail = () => Response.json({ ok: false, error: "Email or password is incorrect." }, { status: 401 });

    const email = cleanStr(body?.email, 120).toLowerCase();
    const password = typeof body?.password === "string" ? body.password : "";
    if (!email || !password || password.length > 200) return fail();

    const rows = await db.select().from(adminUsers).where(eq(adminUsers.email, email)).limit(1);
    const user = rows[0];
    if (!user || !user.isActive) {
      // constant-time-ish: still hash something to avoid timing oracle
      verifyPassword("dummy", "00:00");
      return fail();
    }
    if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
      return Response.json({ ok: false, error: "Account is temporarily locked. Try again later." }, { status: 423 });
    }

    if (!verifyPassword(password, user.passwordHash)) {
      const fails = (user.failedAttempts ?? 0) + 1;
      await db
        .update(adminUsers)
        .set({
          failedAttempts: fails,
          lockedUntil: fails >= MAX_FAIL ? new Date(Date.now() + LOCK_MS) : null,
        })
        .where(eq(adminUsers.id, user.id));
      await logActivity({ adminId: user.id, action: "login_failed", ip, details: { email } });
      return fail();
    }

    if (user.totpEnabled && user.totpSecret) {
      // Do NOT reset the failure counter yet: someone who knows the password could
      // otherwise reset it by re-logging in and keep guessing 2FA codes forever.
      // verify-2fa resets it once the code is correct.
      const raw = await createSession(user.id, { pending2fa: true, ip });
      await setSessionCookie(raw, true);
      await logActivity({ adminId: user.id, action: "login_password_ok_pending_2fa", ip });
      return Response.json({ ok: true, requires2fa: true });
    }

    await db
      .update(adminUsers)
      .set({ failedAttempts: 0, lockedUntil: null, lastLogin: new Date() })
      .where(eq(adminUsers.id, user.id));
    const raw = await createSession(user.id, { ip });
    await setSessionCookie(raw, false);
    await logActivity({ adminId: user.id, action: "login_success_no_2fa", ip });
    return Response.json({ ok: true, requires2fa: false, mustSetup2fa: true });
  } catch {
    return Response.json({ ok: false, error: "Login failed. Try again." }, { status: 500 });
  }
}
