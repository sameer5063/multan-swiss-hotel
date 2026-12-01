import { db } from "@/db";
import { eventEnquiries } from "@/db/schema";
import { badRequest, cleanStr, isValidDateISO, isValidEmail, isValidPhone } from "@/lib/validation";
import { clientIp, rateLimit, verifyTurnstile } from "@/lib/security";

export const dynamic = "force-dynamic";

const TYPES = ["Wedding / Barat", "Mehndi / Dholki", "Walima", "Nikkah", "Corporate event", "Birthday / Family dinner", "Other"];

export async function POST(req: Request) {
  try {
    const ip = clientIp(req);
    if (!rateLimit(`enq:${ip}`, 8, 60_000).ok) return badRequest("Too many requests. Please wait a minute.", 429);
    const body = await req.json().catch(() => null);
    if (!body) return badRequest("Invalid request.");
    if (body.company && String(body.company).trim() !== "") return Response.json({ ok: true });
    if (!(await verifyTurnstile(body.turnstile ?? null, ip))) return badRequest("Security check failed.", 403);

    const name = cleanStr(body.name, 80);
    const phone = cleanStr(body.phone, 25);
    const email = cleanStr(body.email, 120);
    const eventType = cleanStr(body.eventType, 60);
    const eventDate = cleanStr(body.eventDate, 12);
    const message = cleanStr(body.message, 2000);
    const guestCount = Number(body.guestCount);

    if (name.length < 2) return badRequest("Please tell us your name.");
    if (!isValidPhone(phone)) return badRequest("Please enter a valid phone number.");
    if (!isValidEmail(email)) return badRequest("That email does not look right.");
    if (!TYPES.includes(eventType)) return badRequest("Please choose an event type.");
    if (eventDate && !isValidDateISO(eventDate)) return badRequest("Invalid event date.");
    if (!Number.isInteger(guestCount) || guestCount < 10 || guestCount > 1200)
      return badRequest("Guest count must be 10–1200.");

    const inserted = await db
      .insert(eventEnquiries)
      .values({
        name,
        phone,
        email: email || null,
        eventType,
        eventDate: eventDate || null,
        guestCount,
        message: message || null,
        status: "new",
      })
      .returning({ id: eventEnquiries.id });
    return Response.json({ ok: true, id: inserted[0]?.id });
  } catch {
    return Response.json({ ok: false, error: "Could not send enquiry. Please WhatsApp us." }, { status: 500 });
  }
}
