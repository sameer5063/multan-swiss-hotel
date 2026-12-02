import { and, eq, ne, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { blockedDates, bookings, rooms } from "@/db/schema";
import { cleanStr, isValidCnic, isValidDateISO, isValidEmail, isValidPhone, nightsBetween, badRequest } from "@/lib/validation";
import { clientIp, rateLimit, verifyTurnstile } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const ip = clientIp(req);
    const rl = rateLimit(`booking:${ip}`, 8, 60_000);
    if (!rl.ok) return badRequest("Too many requests. Please wait a minute and try again.", 429);

    const body = await req.json().catch(() => null);
    if (!body) return badRequest("Invalid request.");

    // Honeypot — bots fill this; humans never see it
    if (body.company && String(body.company).trim() !== "") {
      return Response.json({ ok: true }); // pretend success
    }
    if (!(await verifyTurnstile(body.turnstile ?? null, ip))) {
      return badRequest("Security check failed. Please reload and try again.", 403);
    }

    const roomId = cleanStr(body.roomId, 50);
    const checkIn = cleanStr(body.checkIn, 12);
    const checkOut = cleanStr(body.checkOut, 12);
    const name = cleanStr(body.name, 80);
    const phone = cleanStr(body.phone, 25);
    const email = cleanStr(body.email, 120);
    const cnic = cleanStr(body.cnic, 20);
    const notes = cleanStr(body.notes, 1000);
    const guests = Number(body.guests);

    if (!roomId) return badRequest("Please choose a room.");
    if (!isValidDateISO(checkIn) || !isValidDateISO(checkOut)) return badRequest("Please choose valid dates (YYYY-MM-DD).");
    const nights = nightsBetween(checkIn, checkOut);
    if (nights < 1) return badRequest("Check-out must be after check-in (at least 1 night).");
    if (nights > 60) return badRequest("For stays over 60 nights, please call us directly.");
    const today = new Date().toISOString().slice(0, 10);
    if (checkIn < today) return badRequest("Check-in cannot be in the past.");
    if (name.length < 2) return badRequest("Please tell us your name.");
    if (!isValidPhone(phone)) return badRequest("Please enter a valid phone number (e.g. 0301 2345678).");
    if (!isValidEmail(email)) return badRequest("That email does not look right.");
    if (!isValidCnic(cnic)) return badRequest("CNIC should be 13 digits, e.g. 35202-1234567-1.");
    if (!Number.isInteger(guests) || guests < 1 || guests > 8) return badRequest("Guests must be 1–8.");

    const roomRows = await db.select().from(rooms).where(eq(rooms.id, roomId)).limit(1);
    const room = roomRows[0];
    if (!room || !room.isVisible) return badRequest("That room is not available right now.");

    // Blocked dates (maintenance)
    const blocks = await db
      .select()
      .from(blockedDates)
      .where(or(eq(blockedDates.roomId, roomId), sql`${blockedDates.roomId} IS NULL`));
    for (const b of blocks) {
      if (checkIn <= b.endDate && checkOut > b.startDate) {
        return badRequest("Those dates are blocked for maintenance. Please pick nearby dates or call us.", 409);
      }
    }

    // Overlap check (app-level; DB exclusion constraint is the final guard)
    const clashes = await db
      .select({ id: bookings.id })
      .from(bookings)
      .where(
        and(
          eq(bookings.roomId, roomId),
          sql`${bookings.status} IN ('pending','confirmed','checked_in')`,
          sql`daterange(${bookings.checkIn}::date, ${bookings.checkOut}::date, '[)') && daterange(${checkIn}::date, ${checkOut}::date, '[)')`
        )
      )
      .limit(1);
    if (clashes.length) {
      return badRequest("Sorry — that room just got booked for those dates. Try nearby dates or another room.", 409);
    }

    const total = room.pricePkr * nights;
    try {
      const inserted = await db
        .insert(bookings)
        .values({
          roomId,
          checkIn,
          checkOut,
          guests,
          name,
          phone,
          email: email || null,
          cnic: cnic || null,
          notes: notes || null,
          status: "pending",
          totalPrice: total,
        })
        .returning({ id: bookings.id });
      return Response.json({ ok: true, id: inserted[0]?.id, totalPrice: total, nights });
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "";
      if (msg.includes("no_overlapping_bookings") || msg.includes("exclusion") || msg.includes("23P01")) {
        return badRequest("Sorry — that room just got booked for those dates. Try nearby dates.", 409);
      }
      throw e;
    }
  } catch {
    return Response.json({ ok: false, error: "Could not send your request. Please call or WhatsApp us." }, { status: 500 });
  }
}

// Admin list is under /api/admin/bookings — this GET is intentionally empty.
export async function GET() {
  return badRequest("Not found.", 404);
}
