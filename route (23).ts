import { getSettings } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function GET() {
  const s = await getSettings();
  return Response.json({ ok: true, settings: s });
}
