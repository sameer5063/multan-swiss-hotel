"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

type Props = { settings: Record<string, string> };

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/rooms", label: "Rooms" },
  { href: "/banquet", label: "Banquet & Events" },
  { href: "/gallery", label: "Gallery" },
  { href: "/reviews", label: "Reviews" },
  { href: "/contact", label: "Contact" },
];

export default function SiteHeader({ settings }: Props) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const announcement = settings.announcement?.trim();

  return (
    <>
      {announcement ? (
        <div className="bg-[#1c3a2e] text-[#faf6ef] text-center text-sm px-4 py-2" role="status">
          {announcement}
        </div>
      ) : null}
      <header className="sticky top-0 z-40 border-b border-[#e2d7bd] bg-[#faf6ef]/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-3" aria-label="Multan Swiss Hotel home">
            <span aria-hidden="true" className="grid h-10 w-10 place-items-center rounded-full bg-[#1c3a2e] text-[#e9d9a8]">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                <path d="M3 20h18M5 20V9l7-5 7 5v11" />
                <path d="M9 20v-5h6v5M9 12.5h6" />
              </svg>
            </span>
            <span className="leading-tight">
              <span className="font-display block text-[1.15rem] font-semibold text-[#1c3a2e]">Multan Swiss Hotel</span>
              <span className="block text-[0.7rem] tracking-[0.2em] uppercase text-[#6b5f46]">Northern Bypass · Multan</span>
            </span>
          </Link>
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
            {LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                aria-current={path === l.href ? "page" : undefined}
                className={`rounded-full px-3 py-2 text-sm font-medium ${
                  path === l.href ? "bg-[#1c3a2e] text-white" : "text-[#2c2a23] hover:bg-[#ece0c8]"
                }`}
              >
                {l.label}
              </Link>
            ))}
            <a href={`tel:${settings.phone}`} className="btn btn-brass ml-2 !py-2 text-sm">
              {settings.phone?.includes("[") ? "Call hotel" : settings.phone}
            </a>
          </nav>
          <button
            className="lg:hidden rounded-lg border border-[#1c3a2e] px-3 py-2 text-sm font-semibold text-[#1c3a2e]"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="mobile-nav"
          >
            {open ? "Close" : "Menu"}
          </button>
        </div>
        {open ? (
          <nav id="mobile-nav" className="border-t border-[#e2d7bd] bg-[#faf6ef] px-4 py-3 lg:hidden" aria-label="Mobile">
            <ul className="grid gap-1">
              {LINKS.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    onClick={() => setOpen(false)}
                    className={`block rounded-lg px-3 py-2.5 font-medium ${path === l.href ? "bg-[#1c3a2e] text-white" : "text-[#2c2a23]"}`}
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
              <li className="pt-2 flex gap-2">
                <a href={`tel:${settings.phone}`} className="btn btn-forest flex-1 text-sm">Call</a>
                <a
                  href={`https://wa.me/${(settings.whatsapp || "").replace(/[^\d]/g, "")}`}
                  className="btn btn-brass flex-1 text-sm"
                  target="_blank"
                  rel="noopener"
                >
                  WhatsApp
                </a>
              </li>
            </ul>
          </nav>
        ) : null}
      </header>
    </>
  );
}
