import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { roomImages, rooms } from "@/db/schema";
import { requireAdmin, logActivity } from "@/lib/auth";
import { badRequest, cleanStr } from "@/lib/validation";
import { clientIp } from "@/lib/security";

export const dynamic = "force-dynamic";

function slugify(s: string): string {
  return s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "room";
}

export async function GET() {
  const found = await requireAdmin();
  if (!found) return Response.json({ ok: false }, { status: 401 });
  const rows = await db.select().from(rooms).orderBy(asc(rooms.sortOrder));
  const imgs = await db.select().from(roomImages).orderBy(asc(roomImages.sortOrder));
  const byRoom = new Map<string, typeof imgs>();
  for (const im of imgs) {
    const a = byRoom.get(im.roomId) ?? [];
    a.push(im);
    byRoom.set(im.roomId, a);
  }
  return Response.json({ ok: true, rooms: rows.map((r) => ({ ...r, images: byRoom.get(r.id) ?? [] })) });
}

export async function POST(req: Request) {
  const found = await requireAdmin();
  if (!found) return Response.json({ ok: false }, { status: 401 });
  try {
    const b = await req.json();
    const name = cleanStr(b.name, 100);
    if (name.length < 2) return badRequest("Room name is required.");
    const price = Number(b.pricePkr);
    if (!Number.isInteger(price) || price < 1000 || price > 200000) return badRequest("Price must be PKR 1,000–200,000.");
    const slug = cleanStr(b.slug, 90) || slugify(name);
    const amenities = Array.isArray(b.amenities) ? b.amenities.map((x: unknown) => String(x).slice(0, 60)).slice(0, 20) : [];
    const inserted = await db
      .insert(rooms)
      .values({
        slug,
        name,
        tagline: cleanStr(b.tagline, 160) || null,
        description: cleanStr(b.description, 5000) || name,
        shortDescription: cleanStr(b.shortDescription, 500) || cleanStr(b.description, 500) || name,
        pricePkr: price,
        capacityAdults: Math.min(8, Math.max(1, Number(b.capacityAdults) || 2)),
        capacityChildren: Math.min(6, Math.max(0, Number(b.capacityChildren) || 0)),
        sizeSqft: b.sizeSqft ? Number(b.sizeSqft) : null,
        bedType: cleanStr(b.bedType, 40) || "King",
        amenities,
        isVisible: b.isVisible !== false,
        sortOrder: Number(b.sortOrder) || 0,
      })
      .returning({ id: rooms.id });
    const id = inserted[0].id;
    if (Array.isArray(b.images)) {
      for (let i = 0; i < Math.min(b.images.length, 8); i++) {
        const url = cleanStr(b.images[i]?.imageUrl ?? b.images[i], 1000);
        if (!url.startsWith("http") && !url.startsWith("/")) continue;
        await db.insert(roomImages).values({ roomId: id, imageUrl: url, altText: cleanStr(b.images[i]?.altText, 160) || name, sortOrder: i });
      }
    }
    await logActivity({ adminId: found.admin.id, action: "room_created", entityType: "room", entityId: id, details: { name }, ip: clientIp(req) });
    return Response.json({ ok: true, id });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "";
    if (msg.includes("duplicate") || msg.includes("unique")) return badRequest("That URL slug is already used. Change the name or slug.");
    return Response.json({ ok: false, error: "Could not create room." }, { status: 500 });
  }
}
