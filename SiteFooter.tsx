import Link from "next/link";
import { whatsappLink } from "@/lib/site";

export default function SiteFooter({ settings }: { settings: Record<string, string> }) {
  return (
    <footer className="tile-strip mt-16 text-[#f3ecdd]">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.2fr_.8fr_.8fr]">
        <div>
          <p className="kicker !text-[#cdb87a]">Assalam-o-Alaikum · خوش آمدید</p>
          <p className="font-display mt-2 text-2xl font-semibold">A small hotel that treats you like a neighbour.</p>
          <p className="mt-3 max-w-md text-[0.95rem] leading-relaxed text-[#e8dfc9]">
            12 rooms off Northern Bypass — close to DHA Multan, Buch Executive Villas and the motorway link. Families
            stop here for weddings, drivers rest here between Lahore and Karachi.
          </p>
          <p className="mt-4 text-sm text-[#cdb87a]">Photos on this page are placeholders until our own shoot — rooms are exactly as listed.</p>
        </div>
        <nav aria-label="Footer">
          <p className="text-xs font-bold tracking-[0.2em] uppercase text-[#cdb87a]">Visit</p>
          <ul className="mt-3 space-y-2 text-[0.95rem]">
            <li><Link className="underline-offset-4 hover:underline" href="/rooms">Rooms & prices (PKR)</Link></li>
            <li><Link className="underline-offset-4 hover:underline" href="/banquet">Banquet & mehndi</Link></li>
            <li><Link className="underline-offset-4 hover:underline" href="/gallery">Gallery</Link></li>
            <li><Link className="underline-offset-4 hover:underline" href="/reviews">Guest reviews</Link></li>
            <li><Link className="underline-offset-4 hover:underline" href="/privacy">Privacy policy</Link></li>
          </ul>
        </nav>
        <div>
          <p className="text-xs font-bold tracking-[0.2em] uppercase text-[#cdb87a]">Talk to us</p>
          <ul className="mt-3 space-y-2 text-[0.95rem]">
            <li>Phone: <a className="underline underline-offset-4" href={`tel:${settings.phone}`}>{settings.phone}</a></li>
            <li>Email: <a className="underline underline-offset-4" href={`mailto:${settings.email}`}>{settings.email}</a></li>
            <li>{settings.address}</li>
            <li className="pt-2 flex flex-wrap gap-2">
              <a className="btn btn-brass !py-2 text-sm" target="_blank" rel="noopener" href={whatsappLink(settings.whatsapp, "Assalam-o-Alaikum! I want to book a room.")}>WhatsApp</a>
              <a className="rounded-full border border-[#cdb87a] px-4 py-2 text-sm font-semibold hover:bg-white/10" target="_blank" rel="noopener" href={settings.maps_link}>Get directions</a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/15">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-4 text-xs text-[#d8cdae] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span>© {new Date().getFullYear()} Multan Swiss Hotel · Northern Bypass, Multan</span>
          <span>Check-in {settings.checkin_time} · Check-out {settings.checkout_time}</span>
        </div>
      </div>
    </footer>
  );
}
