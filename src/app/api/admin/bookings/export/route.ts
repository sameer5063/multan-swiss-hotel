import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { bookings, rooms } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

function csvCell(v: unknown): string {
  let s = v === null || v === undefined ? "" : String(v);
  // CSV/Excel formula injection: guests type their own name/email into the public form.
  // A value like =HYPERLINK(...) would run when the manager opens the file in Excel.
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

export async function GET() {
  const found = await requireAdmin();
  if (!found) return Response.json({ ok: false }, { status: 401 });
  const rows = await db
    .select({ b: bookings, roomName: rooms.name })
    .from(bookings)
    .innerJoin(rooms, eq(bookings.roomId, rooms.id))
    .orderBy(desc(bookings.createdAt))
    .limit(1000);
  const header = ["id", "room", "check_in", "check_out", "guests", "name", "phone", "email", "status", "total_pkr", "created_at"];
  const lines = [header.join(",")];
  for (const r of rows) {
    lines.push(
      [r.b.id, r.roomName, r.b.checkIn, r.b.checkOut, r.b.guests, r.b.name, r.b.phone, r.b.email ?? "", r.b.status, r.b.totalPrice ?? "", r.b.createdAt.toISOString()]
        .map(csvCell)
        .join(",")
    );
  }
  return new Response(lines.join("\n"), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="bookings-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
