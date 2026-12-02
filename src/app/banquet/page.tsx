import type { Metadata } from "next";
import { EnquiryForm } from "@/components/Forms";
import Reveal from "@/components/Reveal";
import { SEED_PHOTOS, getSettings, whatsappLink } from "@/lib/site";

export const metadata: Metadata = { title: "Banquet & Events — weddings, mehndi, corporate" };

export default async function BanquetPage() {
  const settings = await getSettings();
  return (
    <main className="mx-auto max-w-6xl px-4 pt-10 sm:px-6">
      <p className="kicker">Banquet & events</p>
      <h1 className="font-display mt-2 max-w-3xl text-4xl font-semibold leading-tight text-[#1c3a2e]">Shaadis, mehndis and meetings — without the Gulgasht traffic</h1>
      <p className="mt-3 max-w-2xl leading-relaxed">One hall, one garden, one team that has done 200+ baraats. Tell us the date and headcount — we reply within a day with menu and availability. Hall 250–400 guests, garden 60–120.</p>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_1fr]">
        <div>
          <Reveal>
            <div className="grid grid-cols-2 gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={SEED_PHOTOS.banquet[0]} alt="Banquet hall set for a wedding dinner" className="h-52 w-full rounded-2xl border border-[#e2d7bd] object-cover" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={SEED_PHOTOS.banquet[1]} alt="Bride in traditional green dress" className="mt-8 h-52 w-full rounded-2xl border border-[#e2d7bd] object-cover" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={SEED_PHOTOS.banquet[2]} alt="Gold wedding table with flowers" className="h-44 w-full rounded-2xl border border-[#e2d7bd] object-cover" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={SEED_PHOTOS.garden} alt="Garden seating for dholki" loading="lazy" className="mt-8 h-44 w-full rounded-2xl border border-[#e2d7bd] object-cover" />
            </div>
          </Reveal>
          <div className="mt-6 rounded-2xl bg-[#1c3a2e] p-6 text-[#f3ecdd]">
            <h2 className="font-display text-xl font-semibold">What you get</h2>
            <ul className="mt-3 grid gap-2 text-[0.95rem] sm:grid-cols-2">
              {["Stage + head table", "Sound & light points", "Bridal room on event day", "Desi, BBQ & fast-food menu", "Outside caterer allowed", "Generator backup", "80+ car parking", "Rooms discount for baraat"].map((t) => (
                <li key={t} className="flex gap-2"><span aria-hidden="true" className="text-[#cdb87a]">◆</span>{t}</li>
              ))}
            </ul>
            <p className="mt-4 text-sm text-[#cdb87a]">December–February books out fast. For Friday/Saturday, ask 2–3 months ahead.</p>
            <a className="btn btn-brass mt-4" target="_blank" rel="noopener" href={whatsappLink(settings.whatsapp, "Assalam-o-Alaikum! I want the banquet hall. My date is: ")}>Check date on WhatsApp</a>
          </div>
        </div>
        <div className="lg:sticky lg:top-24 lg:self-start">
          <EnquiryForm />
          <p className="mt-3 text-center text-sm text-[#6b5f46]">Prefer talking? <a className="underline font-semibold" href={`tel:${settings.phone}`}>{settings.phone}</a></p>
        </div>
      </div>
    </main>
  );
}
