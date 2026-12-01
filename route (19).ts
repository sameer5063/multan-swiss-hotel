import { db } from "@/db";
import { reviews, rooms } from "@/db/schema";
import { badRequest, cleanStr } from "@/lib/validation";
import { clientIp, rateLimit, verifyTurnstile } from "@/lib/security";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const ip = clientIp(req);
    if (!rateLimit(`rev:${ip}`, 5, 60_000).ok) return badRequest("Too many requests. Please wait a bit.", 429);
    const body = await req.json().catch(() => null);
    if (!body) return badRequest("Invalid request.");
    if (body.company && String(body.company).trim() !== "") return Response.json({ ok: true });
    if (!(await verifyTurnstile(body.turnstile ?? null, ip))) return badRequest("Security check failed.", 403);

    const name = cleanStr(body.name, 60);
    const title = cleanStr(body.title, 120);
    const reviewBody = cleanStr(body.body, 2000);
    const rating = Number(body.rating);
    const roomId = body.roomId ? cleanStr(body.roomId, 50) : "";

    if (name.length < 2) return badRequest("Please tell us your name.");
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) return badRequest("Rating must be 1–5.");
    if (reviewBody.length < 10) return badRequest("Please write a little more (at least 10 characters).");
    if (roomId) {
      const r = await db.select({ id: rooms.id }).from(rooms).where(eq(rooms.id, roomId)).limit(1);
      if (!r.length) return badRequest("Unknown room.");
    }

    // Stored exactly as typed; React escapes on render so <script> shows as plain text.
    await db.insert(reviews).values({
      name,
      roomId: roomId || null,
      rating,
      title: title || null,
      body: reviewBody,
      status: "pending",
    });
    return Response.json({ ok: true });
  } catch {
    return Response.json({ ok: false, error: "Could not submit review." }, { status: 500 });
  }
}
