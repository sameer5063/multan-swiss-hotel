import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { gallery, reviews, roomImages, rooms } from "@/db/schema";
import Hero3D from "@/components/Hero3D";
import Reveal from "@/components/Reveal";
import RoomCard from "@/components/RoomCard";
import { getSettings, SEED_PHOTOS, whatsappLink } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const settings = await getSettings();
  let roomList: { id: string; slug: string; name: string; tagline: string | null; shortDescription: string; pricePkr: number; capacityAdults: number; bedType: string; amenities: string[]; imageUrl: string | null }[] = [];
  let galleryImgs: { imageUrl: string; caption: string | null; altText: string | null }[] = [];
  let approvedReviews: { name: string; rating: number; title: string | null; body: string }[] = [];
  try {
    const r = await db.select().from(rooms).where(eq(rooms.isVisible, true)).orderBy(asc(rooms.sortOrder)).limit(3);
    const imgs = await db.select().from(roomImages).orderBy(asc(roomImages.sortOrder));
    roomList = r.map((room) => ({
      id: room.id,
      slug: room.slug,
      name: room.name,
      tagline: room.tagline,
      shortDescription: room.shortDescription,
      pricePkr: room.pricePkr,
      capacityAdults: room.capacityAdults,
      bedType: room.bedType,
      amenities: room.amenities ?? [],
      imageUrl: imgs.find((i) => i.roomId === room.id)?.imageUrl ?? null,
    }));
    galleryImgs = (await db.select().from(gallery).where(eq(gallery.isVisible, true)).orderBy(asc(gallery.sortOrder)).limit(6)).map((g) => ({ imageUrl: g.imageUrl, caption: g.caption, altText: g.altText }));
    approvedReviews = (await db.select().from(reviews).where(eq(reviews.status, "approved")).orderBy(asc(reviews.createdAt)).limit(3)).map((x) => ({ name: x.name, rating: x.rating, title: x.title, body: x.body }));
  } catch {
    // show static fallback content below
  }

  return (
    <main>
      {/* HERO — asymmetric editorial */}
      <section className="mx-auto grid max-w-6xl gap-8 px-4 pt-10 sm:px-6 lg:grid-cols-[1.1fr_.9fr] lg:items-center lg:pt-14">
        <div>
          <p className="kicker">Boutique hotel · Northern Bypass, Multan</p>
          <h1 className="font-display mt-3 text-[clamp(2.2rem,6vw,3.8rem)] font-semibold leading-[1.04] text-[#1c3a2e]">
            Rest easy off the Bypass. <span className="italic text-[#8a6d34]">Wake up to mangoes.</span>
          </h1>
          <p className="urdu mt-2 text-lg text-[#1f5b8b]" lang="ur">السلام علیکم — ملتان سوئس ہوٹل میں خوش آمدید</p>
          <p className="mt-4 max-w-xl text-[1.02rem] leading-relaxed">
            Twelve rooms, a shaded garden and a proper banquet hall — ten minutes from DHA Multan and the motorway
            link. Built for families in town for a shaadi, and drivers who need a quiet, honest bed.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/rooms" className="btn btn-forest">See rooms & prices</Link>
            <a className="btn btn-brass" target="_blank" rel="noopener" href={whatsappLink(settings.whatsapp, "Assalam-o-Alaikum! I want to check room availability.")}>WhatsApp us</a>
            <a className="btn btn-ghost" href={`tel:${settings.phone}`}>Call {settings.phone?.includes("[") ? "hotel" : settings.phone}</a>
          </div>
          <dl className="mt-8 grid max-w-lg grid-cols-3 gap-4 border-t border-[#e2d7bd] pt-4 text-sm">
            <div><dt className="font-bold text-[#1c3a2e] text-xl">12</dt><dd className="text-[#6b5f46]">rooms, ground + first floor</dd></div>
            <div><dt className="font-bold text-[#1c3a2e] text-xl">400</dt><dd className="text-[#6b5f46]">guests in the banquet hall</dd></div>
            <div><dt className="font-bold text-[#1c3a2e] text-xl">24/7</dt><dd className="text-[#6b5f46]">front desk + parking</dd></div>
          </dl>
        </div>
        <div className="rounded-2xl border border-[#e2d7bd] bg-[#f3ecdd] p-4 card-shadow">
          <Hero3D />
          <div className="grid grid-cols-2 gap-3 pb-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={SEED_PHOTOS.courtyard} alt="Sandstone courtyard similar to our garden seating" className="h-36 w-full rounded-xl object-cover" loading="eager" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={SEED_PHOTOS.rooms[1]} alt="Bright twin room with wood accents" className="mt-6 h-36 w-full rounded-xl object-cover" loading="eager" />
          </div>
          <p className="px-1 pb-1 text-xs text-[#6b5f46]">Medallion turns slowly · inspired by Multan&apos;s blue tiles. Stays still if you prefer reduced motion.</p>
        </div>
      </section>

      {/* ROOMS PREVIEW */}
      <section className="mx-auto max-w-6xl px-4 pt-16 sm:px-6" aria-labelledby="rooms-h">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="kicker">Rooms</p>
              <h2 id="rooms-h" className="font-display text-3xl font-semibold text-[#1c3a2e]">Small hotel, honest rooms</h2>
              <p className="mt-1 max-w-xl text-[#4a4436]">High ceilings, blackout curtains, hot water that actually runs hot. Prices in PKR, pay at the hotel.</p>
            </div>
            <Link href="/rooms" className="btn btn-ghost text-sm">All 12 rooms →</Link>
          </div>
        </Reveal>
        <div className="mt-6 grid gap-5">
          {roomList.length ? roomList.map((r, i) => (
            <Reveal key={r.id} delay={i * 0.05}><RoomCard room={r} index={i} /></Reveal>
          )) : (
            <div className="rounded-2xl border border-dashed border-[#cbbb93] bg-white p-8 text-center">
              <p className="font-semibold text-[#1c3a2e]">Rooms are loading…</p>
              <p className="text-sm text-[#6b5f46]">If this stays, call us — we always pick up. <a className="underline" href={`tel:${settings.phone}`}>{settings.phone}</a></p>
            </div>
          )}
        </div>
      </section>

      {/* GARDEN + BANQUET — asymmetric */}
      <section className="mx-auto max-w-6xl px-4 pt-16 sm:px-6" aria-labelledby="garden-h">
        <div className="grid gap-6 lg:grid-cols-[.9fr_1.1fr]">
          <Reveal className="photo-frame rotate-[-1deg]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={SEED_PHOTOS.garden} alt="Shaded garden with swing and tea seating" loading="lazy" className="aspect-[4/5] w-full object-cover" />
            <p className="px-1 py-2 text-sm text-[#5c5546]">Evening chai spot — families sit out here after dinner.</p>
          </Reveal>
          <div>
            <Reveal>
              <p className="kicker">Garden & banquet</p>
              <h2 id="garden-h" className="font-display text-3xl font-semibold text-[#1c3a2e]">Mehndis under fairy lights, board meetings with breakfast</h2>
              <p className="mt-3 leading-relaxed">The hall seats 250–400 with a stage, sound points and a separate food street area. The garden handles dholkis and nikkah mornings for 60–120. Our cook does desi + BBQ; outside caterers allowed with a small kitchen fee.</p>
              <ul className="mt-4 grid gap-2 text-[0.95rem] sm:grid-cols-2">
                {["Bridal room included", "Generator backup (no load-shedding pause)", "Parking for 80+ cars", "Decorator + sound partners on call"].map((t) => (
                  <li key={t} className="flex gap-2"><span aria-hidden="true" className="text-[#b08d4a]">◆</span><span>{t}</span></li>
                ))}
              </ul>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link href="/banquet" className="btn btn-forest">Plan your event</Link>
                <Link href="/gallery" className="btn btn-ghost">See the hall</Link>
              </div>
            </Reveal>
            <div className="mt-6 grid grid-cols-3 gap-3">
              {SEED_PHOTOS.banquet.map((src, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={i} src={src} alt={["Banquet tables with lights", "Bride in green traditional dress", "Gold wedding table setting"][i]} loading="lazy" className="h-28 w-full rounded-xl border border-[#e2d7bd] object-cover sm:h-32" />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* GALLERY STRIP */}
      <section className="mx-auto max-w-6xl px-4 pt-16 sm:px-6" aria-labelledby="gal-h">
        <Reveal>
          <p className="kicker">Gallery</p>
          <h2 id="gal-h" className="font-display text-3xl font-semibold text-[#1c3a2e]">Real corners of the hotel</h2>
        </Reveal>
        <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3">
          {(galleryImgs.length ? galleryImgs : [{ imageUrl: SEED_PHOTOS.aerial, caption: "Courtyard from above", altText: "Courtyard" }, { imageUrl: SEED_PHOTOS.pavilion, caption: "Stone pavilion", altText: "Pavilion" }, { imageUrl: SEED_PHOTOS.courtyard, caption: "Evening light", altText: "Courtyard" }]).map((g, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={i} src={g.imageUrl} alt={g.altText || g.caption || "Hotel photo"} loading="lazy" className="h-44 w-full rounded-xl border border-[#e2d7bd] object-cover sm:h-56" />
          ))}
        </div>
        <Link href="/gallery" className="btn btn-ghost mt-5 text-sm">Open full gallery →</Link>
      </section>

      {/* LOCATION + REVIEWS */}
      <section className="mx-auto grid max-w-6xl gap-6 px-4 pt-16 sm:px-6 lg:grid-cols-2">
        <Reveal>
          <div className="h-full rounded-2xl bg-[#1c3a2e] p-6 text-[#f3ecdd] sm:p-8">
            <p className="kicker !text-[#cdb87a]">Find us</p>
            <h2 className="font-display mt-1 text-2xl font-semibold">Northern Bypass — easy in, easy out</h2>
            <p className="mt-2 text-[0.95rem] text-[#e8dfc9]">Opposite the fuel stations row, 8 min from DHA Multan gate, 15 min from Gulgasht. Rickshaws and Careem reach here day and night. Free parking inside.</p>
            <p className="mt-3 text-sm">{settings.address}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <a className="btn btn-brass text-sm" target="_blank" rel="noopener" href={settings.maps_link}>Open in Google Maps</a>
              <Link href="/contact" className="rounded-full border border-[#cdb87a] px-4 py-2.5 text-sm font-semibold hover:bg-white/10" >Contact page</Link>
            </div>
            <div className="rule-brass mt-6" />
            <p className="mt-4 text-sm text-[#cdb87a]">Check-in {settings.checkin_time} · Check-out {settings.checkout_time} · Early arrival? Call — if the room is free, it&apos;s yours.</p>
          </div>
        </Reveal>
        <Reveal delay={0.08}>
          <div className="h-full rounded-2xl border border-[#e2d7bd] bg-white p-6 sm:p-8 card-shadow">
            <p className="kicker">Guest reviews</p>
            <h2 className="font-display mt-1 text-2xl font-semibold text-[#1c3a2e]">Only real stays, only approved words</h2>
            {approvedReviews.length ? (
              <ul className="mt-4 space-y-4">
                {approvedReviews.map((r, i) => (
                  <li key={i} className="border-l-2 border-[#b08d4a] pl-3">
                    <p className="text-sm" aria-label={`${r.rating} out of 5 stars`}>{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</p>
                    <p className="mt-1 text-[0.95rem] leading-relaxed">{r.body}</p>
                    <p className="mt-1 text-sm font-semibold text-[#6b5f46]">— {r.name}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 rounded-xl bg-[#f3ecdd] p-4 text-[0.95rem]">We are collecting our first verified reviews here — nothing invented, nothing copied. Stayed with us? <Link href="/reviews" className="underline font-semibold">Leave one</Link>.</p>
            )}
            <Link href="/reviews" className="btn btn-ghost mt-5 text-sm">Read & write reviews →</Link>
          </div>
        </Reveal>
      </section>

      {/* CONTACT CTA */}
      <section className="mx-auto max-w-6xl px-4 pt-14 sm:px-6">
        <Reveal>
          <div className="rounded-2xl border border-[#1c3a2e] bg-[#f3ecdd] p-6 sm:p-10 text-center">
            <p className="kicker">Talk to a human</p>
            <p className="font-display mx-auto mt-2 max-w-xl text-2xl font-semibold text-[#1c3a2e] sm:text-3xl">Call for tonight, WhatsApp for next month&apos;s shaadi.</p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <a className="btn btn-forest" href={`tel:${settings.phone}`}>Call {settings.phone?.includes("[") ? "hotel" : settings.phone}</a>
              <a className="btn btn-brass" target="_blank" rel="noopener" href={whatsappLink(settings.whatsapp, "Assalam-o-Alaikum! I need a room.")}>WhatsApp</a>
              <Link href="/contact" className="btn btn-ghost">All contact options</Link>
            </div>
          </div>
        </Reveal>
      </section>
    </main>
  );
}
