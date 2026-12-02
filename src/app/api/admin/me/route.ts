import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const found = await requireAdmin();
  if (!found) return Response.json({ ok: false }, { status: 401 });
  return Response.json({
    ok: true,
    admin: { id: found.admin.id, email: found.admin.email, totpEnabled: found.admin.totpEnabled },
  });
}
