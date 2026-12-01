import { desc } from "drizzle-orm";
import { db } from "@/db";
import { blockedDates } from "@/db/schema";
import { requireAdmin, logActivity } from "@/lib/auth";
import { badRequest, cleanStr, isValidDateISO } from "@/lib/validation";
import { clientIp } from "@/lib/security";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  const found = await requireAdmin();
  if (!found) return Response.json({ ok: false }, { status: 401 });
  const rows = await db.select().from(blockedDates).orderBy(desc(blockedDates.startDate)).limit(200);
  return Response.json({ ok: true, blocked: rows });
}

export async function POST(req: Request) {
  const found = await requireAdmin();
  if (!found) return Response.json({ ok: false }, { status: 401 });
  const b = await req.json().catch(() => null);
  const startDate = cleanStr(b?.startDate, 12);
  const endDate = cleanStr(b?.endDate, 12);
  const roomId = b?.roomId ? cleanStr(b.roomId, 50) : null;
  const reason = cleanStr(b?.reason, 200);
  if (!isValidDateISO(startDate) || !isValidDateISO(endDate)) return badRequest("Bad dates.");
  if (endDate < startDate) return badRequest("End must be after start.");
  const inserted = await db
    .insert(blockedDates)
    .values({ roomId: roomId || null, startDate, endDate, reason: reason || null })
    .returning({ id: blockedDates.id });
  await logActivity({ adminId: found.admin.id, action: "dates_blocked", entityType: "blocked_dates", entityId: inserted[0].id, details: { startDate, endDate, roomId }, ip: clientIp(req) });
  return Response.json({ ok: true, id: inserted[0].id });
}

export async function DELETE(req: Request) {
  const found = await requireAdmin();
  if (!found) return Response.json({ ok: false }, { status: 401 });
  const id = new URL(req.url).searchParams.get("id") || "";
  if (!id) return badRequest("Missing id.");
  await db.delete(blockedDates).where(eq(blockedDates.id, id));
  await logActivity({ adminId: found.admin.id, action: "dates_unblocked", entityType: "blocked_dates", entityId: id, ip: clientIp(req) });
  return Response.json({ ok: true });
}
