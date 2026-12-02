import { db } from "@/db";
import { siteSettings } from "@/db/schema";
import { requireAdmin, logActivity } from "@/lib/auth";
import { cleanStr, isValidEmail } from "@/lib/validation";
import { clientIp } from "@/lib/security";
import { getSettings } from "@/lib/site";

export const dynamic = "force-dynamic";
const ALLOWED = ["phone", "whatsapp", "email", "maps_link", "address", "announcement", "hotel_name", "checkin_time", "checkout_time"];

// These values end up inside href="" links on every public page, so reject anything
// that could be a javascript: URL or other junk. "[PLACEHOLDER..." is allowed so the
// untouched defaults still save.
function checkSetting(key: string, value: string): string | null {
  if (!value || value.startsWith("[PLACEHOLDER")) return null;
  if (key === "maps_link" && !/^https:\/\/\S+$/i.test(value)) return "Maps link must start with https://";
  if (key === "phone" && !/^[\d+\-\s()]{7,25}$/.test(value)) return "Phone can only contain digits, spaces, + - ( )";
  if (key === "whatsapp" && !/^\+?[\d\s-]{10,20}$/.test(value)) return "WhatsApp must be a number like 923001234567";
  if (key === "email" && !isValidEmail(value)) return "That email does not look right.";
  return null;
}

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
      const problem = checkSetting(key, cleanStr(body[key], 500));
      if (problem) return Response.json({ ok: false, error: problem }, { status: 400 });
    }
  }
  for (const key of ALLOWED) {
    if (body[key] !== undefined) {
      const value = cleanStr(body[key], 500);
      await db.insert(siteSettings).values({ key, value }).onConflictDoUpdate({ target: siteSettings.key, set: { value, updatedAt: new Date() } });
    }
  }
  await logActivity({ adminId: found.admin.id, action: "settings_updated", details: body, ip: clientIp(req) });
  return Response.json({ ok: true, settings: await getSettings() });
}
