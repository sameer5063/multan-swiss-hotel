"use client";
import { useCallback, useEffect, useState } from "react";

export type GImg = { id: string; imageUrl: string; caption: string | null; altText: string | null };

export default function GalleryClient({ images }: { images: GImg[] }) {
  const [light, setLight] = useState<number | null>(null);
  const close = useCallback(() => setLight(null), []);

  useEffect(() => {
    if (light === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") setLight((v) => (v === null ? v : (v + 1) % images.length));
      if (e.key === "ArrowLeft") setLight((v) => (v === null ? v : (v - 1 + images.length) % images.length));
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [light, images.length, close]);

  if (!images.length) {
    return (
      <div className="rounded-2xl border border-dashed border-[#cbbb93] bg-white p-10 text-center">
        <p className="font-display text-xl text-[#1c3a2e]">Gallery is being updated</p>
        <p className="mt-1 text-sm text-[#6b5f46]">Please check back soon — or WhatsApp us and we will send fresh photos.</p>
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {images.map((g, i) => (
          <button
            key={g.id}
            onClick={() => setLight(i)}
            className="photo-frame group text-left"
            aria-label={`Open photo: ${g.caption || g.altText || "hotel photo"}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={g.imageUrl}
              alt={g.altText || g.caption || "Multan Swiss Hotel photo"}
              loading="lazy"
              decoding="async"
              className="aspect-[4/3] w-full object-cover transition duration-300 group-hover:scale-[1.02]"
            />
            {g.caption ? <span className="block truncate px-1 py-2 text-xs text-[#5c5546]">{g.caption}</span> : null}
          </button>
        ))}
      </div>
      {light !== null && images[light] ? (
        <div
          className="lightbox-backdrop fixed inset-0 z-50 grid place-items-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Photo viewer"
          onClick={close}
        >
          <figure className="max-w-3xl w-full" onClick={(e) => e.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={images[light].imageUrl}
              alt={images[light].altText || images[light].caption || "Hotel photo enlarged"}
              className="max-h-[75vh] w-full rounded-xl object-contain bg-black"
            />
            <figcaption className="mt-2 flex items-center justify-between gap-3 text-sm text-white">
              <span>{images[light].caption || ""}</span>
              <span className="flex gap-2">
                <button className="rounded-full border border-white/40 px-3 py-1" onClick={() => setLight((light - 1 + images.length) % images.length)} aria-label="Previous photo">‹</button>
                <button className="rounded-full border border-white/40 px-3 py-1" onClick={() => setLight((light + 1) % images.length)} aria-label="Next photo">›</button>
                <button className="rounded-full bg-white px-3 py-1 font-semibold text-black" onClick={close}>Close</button>
              </span>
            </figcaption>
          </figure>
        </div>
      ) : null}
    </>
  );
}
