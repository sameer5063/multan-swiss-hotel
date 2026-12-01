"use client";
import { useState } from "react";

export default function ContactMap({ mapsLink, address }: { mapsLink: string; address: string }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <div className="overflow-hidden rounded-2xl border border-[#e2d7bd] bg-white card-shadow">
      <div className="p-4">
        <p className="font-display text-lg font-semibold text-[#1c3a2e]">Map</p>
        <p className="text-sm text-[#6b5f46]">{address} — map loads only when you ask (saves data).</p>
      </div>
      {!loaded ? (
        <button onClick={() => setLoaded(true)} className="grid w-full place-items-center gap-2 bg-[#f3ecdd] px-6 py-14 text-center">
          <span aria-hidden="true" className="grid h-12 w-12 place-items-center rounded-full bg-[#1c3a2e] text-white">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 21s7-5.5 7-11a7 7 0 10-14 0c0 5.5 7 11 7 11z" /><circle cx="12" cy="10" r="2.5" /></svg>
          </span>
          <span className="font-semibold text-[#1c3a2e]">Load Google Map</span>
          <span className="text-xs text-[#6b5f46]">Or <span className="underline">open directions directly</span></span>
        </button>
      ) : (
        <iframe
          title="Multan Swiss Hotel on Google Maps — Northern Bypass, Multan"
          src="https://www.google.com/maps?q=Northern+Bypass+Multan&output=embed"
          className="h-[380px] w-full border-0"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
        />
      )}
      <div className="flex flex-wrap gap-2 p-4">
        <a className="btn btn-forest text-sm" target="_blank" rel="noopener" href={mapsLink}>Get directions</a>
      </div>
    </div>
  );
}
