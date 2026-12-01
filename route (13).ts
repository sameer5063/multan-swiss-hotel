import { db } from "@/db";
import { siteSettings } from "@/db/schema";
import { requireAdmin, logActivity } from "@/lib/auth";
import { cleanStr } from "@/lib/validation";
import { clientIp } from "@/lib/security";
import { getSettings } from "@/lib/site";

export const dynamic = "force-dynamic";
const ALLOWED = ["phone", "whatsapp", "email", "maps_link", "address", "announcement", "hotel_name", "checkin_time", "checkout_time"];

export async function GET() {
  const found = await requireAdmin();
  if (!found) return Response.json({ ok: false }, { status: 401 });
  return Response.json({ ok: true, settings: await getSettings() });
}

export async function PUT(req: Request) {
  const found = await requireAdmin();
  if (!found) return Response.json({ ok: false }, { status: 401 });
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return Response.json({ ok: false, error: "Bad request." }, { status: 400 });
  for (const key of ALLOWED) {
    if (body[key] !== undefined) {
      const value = cleanStr(body[key], 500);
      await db.insert(siteSettings).values({ key, value }).onConflictDoUpdate({ target: siteSettings.key, set: { value, updatedAt: new Date() } });
    }
  }
  await logActivity({ adminId: found.admin.id, action: "settings_updated", details: body, ip: clientIp(req) });
  return Response.json({ ok: true, settings: await getSettings() });
}
