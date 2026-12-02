import type { Metadata } from "next";
import { getSettings, whatsappLink } from "@/lib/site";
import ContactMap from "@/components/ContactMap";

export const metadata: Metadata = { title: "Contact — call, WhatsApp, directions" };

export default async function ContactPage() {
  const settings = await getSettings();
  return (
    <main className="mx-auto max-w-6xl px-4 pt-10 sm:px-6">
      <p className="kicker">Contact</p>
      <h1 className="font-display mt-2 text-4xl font-semibold text-[#1c3a2e]">We pick up. Day and night.</h1>
      <p className="urdu mt-2 text-lg text-[#1f5b8b]" lang="ur">کال کریں یا واٹس ایپ پر لکھیں — ہم حاضر ہیں</p>
      <div className="mt-6 grid gap-6 lg:grid-cols-[.9fr_1.1fr]">
        <div className="space-y-3">
          {[
            { label: "Phone (front desk)", value: settings.phone, href: `tel:${settings.phone}` },
            { label: "WhatsApp", value: settings.whatsapp, href: whatsappLink(settings.whatsapp, "Assalam-o-Alaikum!") },
            { label: "Email", value: settings.email, href: `mailto:${settings.email}` },
            { label: "Address", value: settings.address, href: settings.maps_link },
          ].map((c) => (
            <a key={c.label} href={c.href} target={c.href.startsWith("http") ? "_blank" : undefined} rel="noopener" className="block rounded-2xl border border-[#e2d7bd] bg-white p-4 card-shadow hover:border-[#b08d4a]">
              <span className="text-xs font-bold uppercase tracking-[0.15em] text-[#6b5f46]">{c.label}</span>
              <span className="block truncate font-semibold text-[#1c3a2e]">{c.value}</span>
            </a>
          ))}
          <p className="rounded-2xl bg-[#f3ecdd] p-4 text-sm">Check-in {settings.checkin_time} · Check-out {settings.checkout_time}. Coming late? Tell us — we keep the desk open.</p>
        </div>
        <ContactMap mapsLink={settings.maps_link} address={settings.address} />
      </div>
    </main>
  );
}
