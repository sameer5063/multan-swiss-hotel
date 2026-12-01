import { eq } from "drizzle-orm";
import { db } from "@/db";
import { roomImages, rooms } from "@/db/schema";
import { requireAdmin, logActivity } from "@/lib/auth";
import { badRequest, cleanStr } from "@/lib/validation";
import { clientIp } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const found = await requireAdmin();
  if (!found) return Response.json({ ok: false }, { status: 401 });
  const { id } = await params;
  try {
    const b = await req.json();
    const patch: Partial<typeof rooms.$inferInsert> = {};
    if (b.name !== undefined) {
      const name = cleanStr(b.name, 100);
      if (name.length < 2) return badRequest("Room name is required.");
      patch.name = name;
    }
    if (b.slug !== undefined) patch.slug = cleanStr(b.slug, 90);
    if (b.pricePkr !== undefined) {
      const price = Number(b.pricePkr);
      if (!Number.isInteger(price) || price < 1000 || price > 200000) return badRequest("Bad price.");
      patch.pricePkr = price;
    }
    if (b.tagline !== undefined) patch.tagline = cleanStr(b.tagline, 160) || null;
    if (b.description !== undefined) patch.description = cleanStr(b.description, 5000);
    if (b.shortDescription !== undefined) patch.shortDescription = cleanStr(b.shortDescription, 500);
    if (b.bedType !== undefined) patch.bedType = cleanStr(b.bedType, 40);
    if (b.capacityAdults !== undefined) patch.capacityAdults = Math.min(8, Math.max(1, Number(b.capacityAdults) || 2));
    if (b.capacityChildren !== undefined) patch.capacityChildren = Math.min(6, Math.max(0, Number(b.capacityChildren) || 0));
    if (b.sizeSqft !== undefined) patch.sizeSqft = b.sizeSqft ? Number(b.sizeSqft) : null;
    if (b.amenities !== undefined) patch.amenities = Array.isArray(b.amenities) ? b.amenities.map((x: unknown) => String(x).slice(0, 60)).slice(0, 20) : [];
    if (b.isVisible !== undefined) patch.isVisible = !!b.isVisible;
    if (b.sortOrder !== undefined) patch.sortOrder = Number(b.sortOrder) || 0;
    patch.updatedAt = new Date();

    await db.update(rooms).set(patch).where(eq(rooms.id, id));

    if (Array.isArray(b.images)) {
      await db.delete(roomImages).where(eq(roomImages.roomId, id));
      for (let i = 0; i < Math.min(b.images.length, 8); i++) {
        const url = cleanStr(b.images[i]?.imageUrl ?? b.images[i], 1000);
        if (!url) continue;
        await db.insert(roomImages).values({ roomId: id, imageUrl: url, altText: cleanStr(b.images[i]?.altText, 160) || "Room photo", sortOrder: i });
      }
    }
    await logActivity({ adminId: found.admin.id, action: "room_updated", entityType: "room", entityId: id, details: patch, ip: clientIp(req) });
    return Response.json({ ok: true });
  } catch {
    return Response.json({ ok: false, error: "Could not update room." }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const found = await requireAdmin();
  if (!found) return Response.json({ ok: false }, { status: 401 });
  const { id } = await params;
  // Hide instead of hard delete to preserve booking history
  await db.update(rooms).set({ isVisible: false, updatedAt: new Date() }).where(eq(rooms.id, id));
  await logActivity({ adminId: found.admin.id, action: "room_hidden", entityType: "room", entityId: id, ip: clientIp(req) });
  return Response.json({ ok: true });
}
