import type { Metadata } from "next";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { roomImages, rooms } from "@/db/schema";
import RoomCard from "@/components/RoomCard";
import Reveal from "@/components/Reveal";

export const metadata: Metadata = { title: "Rooms & PKR prices" };
export const dynamic = "force-dynamic";

export default async function RoomsPage() {
  let list: Parameters<typeof RoomCard>[0]["room"][] = [];
  let error = "";
  try {
    const r = await db.select().from(rooms).where(eq(rooms.isVisible, true)).orderBy(asc(rooms.sortOrder));
    const imgs = await db.select().from(roomImages).orderBy(asc(roomImages.sortOrder));
    list = r.map((room, i) => ({
      id: room.id,
      slug: room.slug,
      name: room.name,
      tagline: room.tagline,
      shortDescription: room.shortDescription,
      pricePkr: room.pricePkr,
      capacityAdults: room.capacityAdults,
      bedType: room.bedType,
      amenities: room.amenities ?? [],
      imageUrl: imgs.find((x) => x.roomId === room.id)?.imageUrl ?? null,
    }));
  } catch {
    error = "Rooms could not be loaded right now. Please call or WhatsApp us — we will send photos and prices.";
  }

  return (
    <main className="mx-auto max-w-6xl px-4 pt-10 sm:px-6">
      <p className="kicker">Rooms · live from our register</p>
      <h1 className="font-display mt-2 text-4xl font-semibold text-[#1c3a2e]">Twelve rooms, no surprises</h1>
      <p className="mt-2 max-w-2xl">Every room has AC, hot water, blackout curtains and free parking. Prices in PKR per night, pay at the hotel. If a room shows here, it can be requested — we confirm availability on call.</p>
      {error ? (
        <div role="alert" className="mt-6 rounded-2xl bg-[#f9e2dd] p-5 text-[#7c2d22]">{error}</div>
      ) : list.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-[#cbbb93] bg-white p-10 text-center">
          <p className="font-display text-xl text-[#1c3a2e]">No rooms listed right now</p>
          <p className="text-sm text-[#6b5f46]">We may be updating photos. Please WhatsApp us for today&apos;s availability.</p>
        </div>
      ) : (
        <div className="mt-6 grid gap-5">
          {list.map((r, i) => (
            <Reveal key={r.id}><RoomCard room={r} index={i} /></Reveal>
          ))}
        </div>
      )}
      <p className="mt-6 text-sm text-[#6b5f46]">Need 4+ rooms for a baraat? Call — we hold whole floors for wedding parties.</p>
    </main>
  );
}
