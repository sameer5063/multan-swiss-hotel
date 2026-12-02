import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { reviews, rooms } from "@/db/schema";
import { ReviewForm } from "@/components/Forms";

export const metadata: Metadata = { title: "Guest reviews — only approved, real stays" };
export const dynamic = "force-dynamic";

export default async function ReviewsPage() {
  let list: { id: string; name: string; rating: number; title: string | null; body: string; createdAt: Date }[] = [];
  let roomOpts: { id: string; name: string }[] = [];
  try {
    list = await db.select().from(reviews).where(eq(reviews.status, "approved")).orderBy(desc(reviews.createdAt)).limit(100);
    roomOpts = (await db.select({ id: rooms.id, name: rooms.name }).from(rooms)).map((r) => ({ id: r.id, name: r.name }));
  } catch {}
  return (
    <main className="mx-auto max-w-6xl px-4 pt-10 sm:px-6">
      <p className="kicker">Reviews · moderated</p>
      <h1 className="font-display mt-2 text-4xl font-semibold text-[#1c3a2e]">What guests say</h1>
      <p className="mt-2 max-w-2xl">Only reviews approved by our team appear here. We never invent reviews — if this page is short, it means we are still earning them.</p>
      <div className="mt-8 grid gap-8 lg:grid-cols-[1.1fr_.9fr]">
        <div>
          {list.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#cbbb93] bg-white p-8 text-center">
              <p className="font-display text-xl text-[#1c3a2e]">No approved reviews yet</p>
              <p className="mt-1 text-sm text-[#6b5f46]">Be the first — if you stayed with us, your words help other families choose.</p>
            </div>
          ) : (
            <ul className="space-y-4">
              {list.map((r) => (
                <li key={r.id} className="rounded-2xl border border-[#e2d7bd] bg-white p-5 card-shadow">
                  <p aria-label={`${r.rating} out of 5 stars`} className="text-[#8a6d34]">{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</p>
                  {r.title ? <p className="mt-1 font-semibold text-[#1c3a2e]">{r.title}</p> : null}
                  <p className="mt-1 leading-relaxed">{r.body}</p>
                  <p className="mt-2 text-sm text-[#6b5f46]">— {r.name} · {new Date(r.createdAt).toLocaleDateString("en-PK", { year: "numeric", month: "short", day: "numeric" })}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="lg:sticky lg:top-24 lg:self-start">
          <ReviewForm rooms={roomOpts} />
        </div>
      </div>
    </main>
  );
}
