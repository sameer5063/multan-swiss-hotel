import { and, desc, eq, gte, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import { bookings, eventEnquiries, rooms } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const found = await requireAdmin();
  if (!found) return Response.json({ ok: false }, { status: 401 });
  try {
    const today = new Date().toISOString().slice(0, 10);
    const monthStart = today.slice(0, 7) + "-01";
    const nextMonth = new Date(new Date(monthStart).getTime() + 32 * 86400000).toISOString().slice(0, 7) + "-01";

    const checkins = await db
      .select({ b: bookings, roomName: rooms.name })
      .from(bookings)
      .innerJoin(rooms, eq(bookings.roomId, rooms.id))
      .where(and(eq(bookings.checkIn, today), sql`${bookings.status} IN ('confirmed','pending')`))
      .orderBy(desc(bookings.createdAt))
      .limit(20);

    const pendingBookings = await db
      .select({ b: bookings, roomName: rooms.name })
      .from(bookings)
      .innerJoin(rooms, eq(bookings.roomId, rooms.id))
      .where(eq(bookings.status, "pending"))
      .orderBy(desc(bookings.createdAt))
      .limit(20);

    const newEnquiries = await db
      .select()
      .from(eventEnquiries)
      .where(eq(eventEnquiries.status, "new"))
      .orderBy(desc(eventEnquiries.createdAt))
      .limit(20);

    const monthRows = await db
      .select({ checkIn: bookings.checkIn, checkOut: bookings.checkOut, status: bookings.status })
      .from(bookings)
      .where(
        and(
          sql`${bookings.status} IN ('pending','confirmed','checked_in','checked_out')`,
          gte(bookings.checkIn, monthStart),
          lte(bookings.checkIn, nextMonth)
        )
      );

    // occupancy: booked room-nights / (rooms * days in month)
    const roomCount = (await db.select({ id: rooms.id }).from(rooms)).length || 12;
    const dim = new Date(new Date(nextMonth).getTime() - 86400000).getDate();
    let bookedNights = 0;
    for (const r of monthRows) {
      const a = new Date(Math.max(new Date(r.checkIn).getTime(), new Date(monthStart).getTime()));
      const b = new Date(Math.min(new Date(r.checkOut).getTime(), new Date(nextMonth).getTime()));
      bookedNights += Math.max(0, Math.round((b.getTime() - a.getTime()) / 86400000));
    }
    const occupancyPct = roomCount && dim ? Math.min(100, Math.round((bookedNights / (roomCount * dim)) * 100)) : 0;

    const counts = {
      pendingBookings: pendingBookings.length,
      newEnquiries: newEnquiries.length,
      todaysCheckins: checkins.length,
      occupancyPct,
      bookedNights,
      roomCount,
    };

    return Response.json({
      ok: true,
      counts,
      todaysCheckins: checkins,
      pendingBookings,
      newEnquiries,
      month: { start: monthStart, bookedNights, totalCapacity: roomCount * dim, occupancyPct },
    });
  } catch {
    return Response.json({ ok: false, error: "Could not load dashboard." }, { status: 500 });
  }
}
