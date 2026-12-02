import { clearSessionCookie, getSessionFromCookie, logActivity } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const found = await getSessionFromCookie(false).catch(() => null);
  const pending = found ? null : await getSessionFromCookie(true).catch(() => null);
  const adminId = found?.admin.id ?? pending?.admin.id ?? null;
  if (adminId) await logActivity({ adminId, action: "logout", ip: req.headers.get("x-forwarded-for") ?? "unknown" }).catch(() => {});
  await clearSessionCookie();
  return Response.json({ ok: true });
}
