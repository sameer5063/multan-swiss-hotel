import { and, desc, eq, gte, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import { bookings, rooms } from "@/db/schema";
import { requireAdmin, logActivity } from "@/lib/auth";
import { BOOKING_STATUSES, badRequest } from "@/lib/validation";
import { clientIp } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const found = await requireAdmin();
  if (!found) return Response.json({ ok: false }, { status: 401 });
  const url = new URL(req.url);
  const status = url.searchParams.get("status") || "";
  const from = url.searchParams.get("from") || "";
  const to = url.searchParams.get("to") || "";
  const q = url.searchParams.get("q") || "";

  const conds = [];
  if (status && (BOOKING_STATUSES as readonly string[]).includes(status)) conds.push(eq(bookings.status, status));
  if (from) conds.push(gte(bookings.checkIn, from));
  if (to) conds.push(lte(bookings.checkIn, to));
  if (q) conds.push(sql`(${bookings.name} ILIKE ${"%" + q + "%"} OR ${bookings.phone} ILIKE ${"%" + q + "%"})`);

  const rows = await db
    .select({ b: bookings, roomName: rooms.name, roomSlug: rooms.slug })
    .from(bookings)
    .innerJoin(rooms, eq(bookings.roomId, rooms.id))
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(desc(bookings.createdAt))
    .limit(200);
  return Response.json({ ok: true, bookings: rows });
}

export async function PATCH(req: Request) {
  const found = await requireAdmin();
  if (!found) return Response.json({ ok: false }, { status: 401 });
  const body = await req.json().catch(() => null);
  const id = String(body?.id ?? "");
  const status = String(body?.status ?? "");
  if (!id) return badRequest("Missing id.");
  if (!(BOOKING_STATUSES as readonly string[]).includes(status)) return badRequest("Bad status.");
  // If confirming, re-check overlap
  if (status === "confirmed" || status === "checked_in") {
    const cur = await db.select().from(bookings).where(eq(bookings.id, id)).limit(1);
    const bk = cur[0];
    if (bk) {
      const clash = await db
        .select({ id: bookings.id })
        .from(bookings)
        .where(
          and(
            eq(bookings.roomId, bk.roomId),
            sql`${bookings.id} != ${id}`,
            sql`${bookings.status} IN ('confirmed','checked_in')`,
            sql`daterange(${bookings.checkIn}::date, ${bookings.checkOut}::date, '[)') && daterange(${bk.checkIn}::date, ${bk.checkOut}::date, '[)')`
          )
        )
        .limit(1);
      if (clash.length) return badRequest("That overlaps an already-confirmed booking.", 409);
    }
  }
  await db.update(bookings).set({ status, updatedAt: new Date() }).where(eq(bookings.id, id));
  await logActivity({ adminId: found.admin.id, action: `booking_${status}`, entityType: "booking", entityId: id, ip: clientIp(req) });
  return Response.json({ ok: true });
}
