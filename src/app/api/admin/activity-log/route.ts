import { desc } from "drizzle-orm";
import { db } from "@/db";
import { activityLog, adminUsers } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  const found = await requireAdmin();
  if (!found) return Response.json({ ok: false }, { status: 401 });
  const rows = await db
    .select({ log: activityLog, email: adminUsers.email })
    .from(activityLog)
    .leftJoin(adminUsers, eq(activityLog.adminId, adminUsers.id))
    .orderBy(desc(activityLog.createdAt))
    .limit(200);
  return Response.json({ ok: true, logs: rows });
}
