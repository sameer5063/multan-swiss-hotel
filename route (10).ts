import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { reviews } from "@/db/schema";
import { requireAdmin, logActivity } from "@/lib/auth";
import { REVIEW_STATUSES, badRequest } from "@/lib/validation";
import { clientIp } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const found = await requireAdmin();
  if (!found) return Response.json({ ok: false }, { status: 401 });
  const status = new URL(req.url).searchParams.get("status") || "";
  const rows = await db
    .select()
    .from(reviews)
    .where(status && (REVIEW_STATUSES as readonly string[]).includes(status) ? eq(reviews.status, status) : undefined)
    .orderBy(desc(reviews.createdAt))
    .limit(200);
  return Response.json({ ok: true, reviews: rows });
}

export async function PATCH(req: Request) {
  const found = await requireAdmin();
  if (!found) return Response.json({ ok: false }, { status: 401 });
  const body = await req.json().catch(() => null);
  const id = String(body?.id ?? "");
  const status = String(body?.status ?? "");
  if (!(REVIEW_STATUSES as readonly string[]).includes(status)) return badRequest("Bad status.");
  await db.update(reviews).set({ status }).where(eq(reviews.id, id));
  await logActivity({ adminId: found.admin.id, action: `review_${status}`, entityType: "review", entityId: id, ip: clientIp(req) });
  return Response.json({ ok: true });
}
