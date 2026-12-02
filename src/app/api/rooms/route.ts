import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { roomImages, rooms } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const rows = await db.select().from(rooms).where(eq(rooms.isVisible, true)).orderBy(asc(rooms.sortOrder));
    const imgs = await db.select().from(roomImages).orderBy(asc(roomImages.sortOrder));
    const byRoom = new Map<string, typeof imgs>();
    for (const im of imgs) {
      const arr = byRoom.get(im.roomId) ?? [];
      arr.push(im);
      byRoom.set(im.roomId, arr);
    }
    const data = rows.map((r) => ({
      ...r,
      images: (byRoom.get(r.id) ?? []).map((i) => ({ id: i.id, imageUrl: i.imageUrl, altText: i.altText })),
      primaryImage: (byRoom.get(r.id) ?? [])[0]?.imageUrl ?? null,
    }));
    return Response.json({ ok: true, rooms: data });
  } catch {
    return Response.json({ ok: false, error: "Could not load rooms. Please try again." }, { status: 500 });
  }
}
