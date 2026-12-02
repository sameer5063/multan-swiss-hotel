import { eq } from "drizzle-orm";
import QRCode from "qrcode";
import { db } from "@/db";
import { adminUsers } from "@/db/schema";
import { generateSecret, otpauthUrl, verifyTotp } from "@/lib/totp";
import { requireAdmin, logActivity } from "@/lib/auth";
import { clientIp, rateLimit } from "@/lib/security";

export const dynamic = "force-dynamic";

// GET → create a fresh secret + QR (does not enable until verified)
export async function GET() {
  const found = await requireAdmin();
  if (!found) return Response.json({ ok: false }, { status: 401 });
  if (found.admin.totpEnabled && found.admin.totpSecret) {
    return Response.json({ ok: true, alreadyEnabled: true });
  }
  const secret = generateSecret();
  await db.update(adminUsers).set({ totpSecret: secret }).where(eq(adminUsers.id, found.admin.id));
  const url = otpauthUrl(secret, found.admin.email);
  const qr = await QRCode.toDataURL(url);
  return Response.json({ ok: true, secret, otpauthUrl: url, qr });
}

// POST {code} → verify + enable
export async function POST(req: Request) {
  const found = await requireAdmin();
  if (!found) return Response.json({ ok: false }, { status: 401 });
  if (!rateLimit(`2fa-setup:${found.admin.id}`, 10, 60_000).ok)
    return Response.json({ ok: false, error: "Too many attempts. Try again in a minute." }, { status: 429 });
  // Once 2FA is on it can only be changed via DELETE (which needs a valid code) —
  // otherwise a stolen session could swap in the attacker's own authenticator.
  if (found.admin.totpEnabled)
    return Response.json({ ok: false, error: "Two-factor is already on. Turn it off first to change it." }, { status: 400 });
  const body = await req.json().catch(() => null);
  const code = String(body?.code ?? "").replace(/\s/g, "");
  // Only trust the secret we generated and stored in GET — never one sent by the browser.
  const secret = found.admin.totpSecret || "";
  if (!secret) return Response.json({ ok: false, error: "No secret. Reload and try again." }, { status: 400 });
  if (!verifyTotp(code, secret)) {
    return Response.json({ ok: false, error: "That code did not work. Check your authenticator time." }, { status: 400 });
  }
  await db
    .update(adminUsers)
    .set({ totpSecret: secret, totpEnabled: true })
    .where(eq(adminUsers.id, found.admin.id));
  await logActivity({ adminId: found.admin.id, action: "2fa_enabled", ip: clientIp(req) });
  return Response.json({ ok: true });
}

// DELETE → disable (requires code)
export async function DELETE(req: Request) {
  const found = await requireAdmin();
  if (!found) return Response.json({ ok: false }, { status: 401 });
  if (!rateLimit(`2fa-setup:${found.admin.id}`, 10, 60_000).ok)
    return Response.json({ ok: false, error: "Too many attempts. Try again in a minute." }, { status: 429 });
  const body = await req.json().catch(() => null);
  const code = String(body?.code ?? "");
  if (found.admin.totpSecret && !verifyTotp(code, found.admin.totpSecret)) {
    return Response.json({ ok: false, error: "Code did not match." }, { status: 400 });
  }
  await db
    .update(adminUsers)
    .set({ totpEnabled: false, totpSecret: null })
    .where(eq(adminUsers.id, found.admin.id));
  await logActivity({ adminId: found.admin.id, action: "2fa_disabled", ip: clientIp(req) });
  return Response.json({ ok: true });
}
