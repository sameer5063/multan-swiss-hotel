import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { eventEnquiries } from "@/db/schema";
import { requireAdmin, logActivity } from "@/lib/auth";
import { ENQUIRY_STATUSES, badRequest } from "@/lib/validation";
import { clientIp } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const found = await requireAdmin();
  if (!found) return Response.json({ ok: false }, { status: 401 });
  const status = new URL(req.url).searchParams.get("status") || "";
  const rows = await db
    .select()
    .from(eventEnquiries)
    .where(status && (ENQUIRY_STATUSES as readonly string[]).includes(status) ? eq(eventEnquiries.status, status) : undefined)
    .orderBy(desc(eventEnquiries.createdAt))
    .limit(200);
  return Response.json({ ok: true, enquiries: rows });
}

export async function PATCH(req: Request) {
  const found = await requireAdmin();
  if (!found) return Response.json({ ok: false }, { status: 401 });
  const body = await req.json().catch(() => null);
  const id = String(body?.id ?? "");
  const status = String(body?.status ?? "");
  if (!(ENQUIRY_STATUSES as readonly string[]).includes(status)) return badRequest("Bad status.");
  await db.update(eventEnquiries).set({ status, updatedAt: new Date() }).where(eq(eventEnquiries.id, id));
  await logActivity({ adminId: found.admin.id, action: `enquiry_${status}`, entityType: "event_enquiry", entityId: id, ip: clientIp(req) });
  return Response.json({ ok: true });
}
