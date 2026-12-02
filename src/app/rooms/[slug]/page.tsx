import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { roomImages, rooms } from "@/db/schema";
import { BookingForm } from "@/components/Forms";
import { getSettings, whatsappLink } from "@/lib/site";
import { pkr } from "@/components/RoomCard";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  try {
    const r = await db.select().from(rooms).where(eq(rooms.slug, slug)).limit(1);
    if (r[0]) return { title: `${r[0].name} — PKR ${r[0].pricePkr.toLocaleString("en-PK")}/night` };
  } catch {}
  return { title: "Room" };
}

export default async function RoomDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const settings = await getSettings();
  let room: typeof rooms.$inferSelect | null = null;
  let images: { imageUrl: string; altText: string | null }[] = [];
  try {
    const r = await db.select().from(rooms).where(eq(rooms.slug, slug)).limit(1);
    room = r[0] ?? null;
    if (room) images = await db.select().from(roomImages).where(eq(roomImages.roomId, room.id)).orderBy(asc(roomImages.sortOrder));
  } catch {}
  if (!room || !room.isVisible) notFound();

  return (
    <main className="mx-auto max-w-6xl px-4 pt-8 sm:px-6">
      <Link href="/rooms" className="text-sm font-semibold text-[#1f5b8b] underline underline-offset-4">← All rooms</Link>
      <div className="mt-3 grid gap-8 lg:grid-cols-[1.05fr_.95fr]">
        <div>
          <p className="kicker">{room.bedType} · Sleeps {room.capacityAdults}{room.capacityChildren ? ` + ${room.capacityChildren} child` : ""}{room.sizeSqft ? ` · ${room.sizeSqft} sq ft` : ""}</p>
          <h1 className="font-display mt-1 text-4xl font-semibold text-[#1c3a2e]">{room.name}</h1>
          {room.tagline ? <p className="mt-1 italic text-[#6b5f46]">{room.tagline}</p> : null}
          <p className="mt-3 text-2xl font-bold text-[#1c3a2e]">{pkr(room.pricePkr)} <span className="text-sm font-normal text-[#6b5f46]">/ night · pay at hotel</span></p>
          <div className="mt-4 grid gap-3">
            {images.length ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={images[0].imageUrl} alt={images[0].altText || `${room.name} main photo`} className="aspect-[16/10] w-full rounded-2xl border border-[#e2d7bd] object-cover" />
                {images.length > 1 ? (
                  <div className="grid grid-cols-3 gap-3">
                    {images.slice(1, 4).map((im, i) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img key={i} src={im.imageUrl} alt={im.altText || `${room.name} photo ${i + 2}`} loading="lazy" className="h-24 w-full rounded-xl border border-[#e2d7bd] object-cover sm:h-28" />
                    ))}
                  </div>
                ) : null}
              </>
            ) : (
              <div className="grid aspect-[16/10] place-items-center rounded-2xl bg-[#ece0c8] text-[#6b5f46]">Photos coming soon</div>
            )}
          </div>
          <div className="prose mt-5 max-w-none">
            <p className="leading-relaxed whitespace-pre-line">{room.description}</p>
          </div>
          <h2 className="mt-6 font-display text-xl font-semibold text-[#1c3a2e]">In the room</h2>
          <ul className="mt-2 flex flex-wrap gap-2">
            {(room.amenities ?? []).map((a) => (
              <li key={a} className="rounded-full bg-[#f3ecdd] px-3 py-1.5 text-sm font-medium">{a}</li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-[#6b5f46]">Check-in {settings.checkin_time} · Check-out {settings.checkout_time} · CNIC required at check-in (as per local law).</p>
        </div>
        <div className="lg:sticky lg:top-24 lg:self-start">
          <BookingForm roomId={room.id} roomName={room.name} pricePkr={room.pricePkr} />
          <a className="btn btn-brass mt-3 w-full" target="_blank" rel="noopener" href={whatsappLink(settings.whatsapp, `Assalam-o-Alaikum! Is ${room.name} free?`)}>Ask on WhatsApp instead</a>
        </div>
      </div>
    </main>
  );
}
