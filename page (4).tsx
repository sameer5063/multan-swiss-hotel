import type { Metadata } from "next";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { gallery } from "@/db/schema";
import GalleryClient from "@/components/GalleryClient";

export const metadata: Metadata = { title: "Gallery" };
export const dynamic = "force-dynamic";

export default async function GalleryPage() {
  let images: { id: string; imageUrl: string; caption: string | null; altText: string | null }[] = [];
  try {
    images = await db.select().from(gallery).where(eq(gallery.isVisible, true)).orderBy(asc(gallery.sortOrder)).limit(100);
  } catch {}
  return (
    <main className="mx-auto max-w-6xl px-4 pt-10 sm:px-6">
      <p className="kicker">Gallery · lazy-loaded</p>
      <h1 className="font-display mt-2 text-4xl font-semibold text-[#1c3a2e]">Look around</h1>
      <p className="mt-2 max-w-xl text-[#4a4436]">Tap any photo to view it big. Keyboard: ← → to move, Esc to close.</p>
      <div className="mt-6">
        <GalleryClient images={images} />
      </div>
    </main>
  );
}
