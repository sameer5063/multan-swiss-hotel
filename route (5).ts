import { asc } from "drizzle-orm";
import { eq } from "drizzle-orm";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import { db } from "@/db";
import { gallery } from "@/db/schema";
import { requireAdmin, logActivity } from "@/lib/auth";
import { badRequest, cleanStr } from "@/lib/validation";
import { clientIp } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET() {
  const found = await requireAdmin();
  if (!found) return Response.json({ ok: false }, { status: 401 });
  const rows = await db.select().from(gallery).orderBy(asc(gallery.sortOrder));
  return Response.json({ ok: true, images: rows });
}

export async function POST(req: Request) {
  const found = await requireAdmin();
  if (!found) return Response.json({ ok: false }, { status: 401 });
  try {
    const body = await req.json();
    // Accept either {imageUrl,...} (already hosted, e.g. Supabase Storage URL)
    // or {dataUrl: "data:image/webp;base64,..."} for local demo uploads.
    const caption = cleanStr(body.caption, 160);
    const altText = cleanStr(body.altText, 160);
    let imageUrl = cleanStr(body.imageUrl, 2000);

    if (!imageUrl && typeof body.dataUrl === "string") {
      const m = /^data:(image\/(jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(body.dataUrl);
      if (!m) return badRequest("Only JPEG/PNG/WebP images are allowed.");
      const buf = Buffer.from(m[3], "base64");
      if (buf.length > 2 * 1024 * 1024) return badRequest("Image must be under 2 MB after compression.");
      // basic magic-byte check
      const isJpeg = buf[0] === 0xff && buf[1] === 0xd8;
      const isPng = buf[0] === 0x89 && buf[1] === 0x50;
      const isWebp = buf[8] === 0x57 && buf[9] === 0x45;
      if (!isJpeg && !isPng && !isWebp) return badRequest("That file is not a real image.");
      const dir = path.join(process.cwd(), "public", "uploads");
      await mkdir(dir, { recursive: true });
      const name = `${randomUUID()}.webp`;
      await writeFile(path.join(dir, name), buf);
      imageUrl = `/uploads/${name}`;
    }

    if (!imageUrl) return badRequest("Image is required.");
    if (!/^(\/|https?:\/\/)/.test(imageUrl)) return badRequest("Bad image URL.");
    const inserted = await db
      .insert(gallery)
      .values({ imageUrl, caption: caption || null, altText: altText || caption || null, sortOrder: Number(body.sortOrder) || 0, isVisible: body.isVisible !== false })
      .returning({ id: gallery.id });
    await logActivity({ adminId: found.admin.id, action: "gallery_uploaded", entityType: "gallery", entityId: inserted[0].id, ip: clientIp(req) });
    return Response.json({ ok: true, id: inserted[0].id, imageUrl });
  } catch {
    return Response.json({ ok: false, error: "Upload failed." }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const found = await requireAdmin();
  if (!found) return Response.json({ ok: false }, { status: 401 });
  const body = await req.json().catch(() => null);
  // Reorder: {order: [ids]}  or single update {id, caption, isVisible, sortOrder}
  if (Array.isArray(body?.order)) {
    const ids = body.order.map((x: unknown) => String(x)).slice(0, 200);
    for (let i = 0; i < ids.length; i++) {
      await db.update(gallery).set({ sortOrder: i }).where(eq(gallery.id, ids[i]));
    }
    await logActivity({ adminId: found.admin.id, action: "gallery_reordered", ip: clientIp(req) });
    return Response.json({ ok: true });
  }
  const id = cleanStr(body?.id, 50);
  if (!id) return badRequest("Missing id.");
  const patch: Partial<typeof gallery.$inferInsert> = {};
  if (body.caption !== undefined) patch.caption = cleanStr(body.caption, 160) || null;
  if (body.altText !== undefined) patch.altText = cleanStr(body.altText, 160) || null;
  if (body.isVisible !== undefined) patch.isVisible = !!body.isVisible;
  if (body.sortOrder !== undefined) patch.sortOrder = Number(body.sortOrder) || 0;
  await db.update(gallery).set(patch).where(eq(gallery.id, id));
  await logActivity({ adminId: found.admin.id, action: "gallery_updated", entityType: "gallery", entityId: id, ip: clientIp(req) });
  return Response.json({ ok: true });
}

export async function DELETE(req: Request) {
  const found = await requireAdmin();
  if (!found) return Response.json({ ok: false }, { status: 401 });
  const id = new URL(req.url).searchParams.get("id") || "";
  if (!id) return badRequest("Missing id.");
  await db.delete(gallery).where(eq(gallery.id, id));
  await logActivity({ adminId: found.admin.id, action: "gallery_deleted", entityType: "gallery", entityId: id, ip: clientIp(req) });
  return Response.json({ ok: true });
}
