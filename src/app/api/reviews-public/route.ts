import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { reviews } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const rows = await db
      .select()
      .from(reviews)
      .where(eq(reviews.status, "approved"))
      .orderBy(desc(reviews.createdAt))
      .limit(50);
    return Response.json({ ok: true, reviews: rows });
  } catch {
    return Response.json({ ok: false, error: "Could not load reviews." }, { status: 500 });
  }
}
