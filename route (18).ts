import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { gallery } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const rows = await db
      .select()
      .from(gallery)
      .where(eq(gallery.isVisible, true))
      .orderBy(asc(gallery.sortOrder));
    return Response.json({ ok: true, images: rows });
  } catch {
    return Response.json({ ok: false, error: "Could not load gallery." }, { status: 500 });
  }
}
