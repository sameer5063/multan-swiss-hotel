import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto grid max-w-2xl place-items-center px-4 py-20 text-center">
      <p className="kicker">404 · wrong turn off the Bypass</p>
      <h1 className="font-display mt-2 text-5xl font-semibold text-[#1c3a2e]">This room doesn&apos;t exist</h1>
      <p className="mt-3">The page moved or the link is old. The front desk is still here, though.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link href="/" className="btn btn-forest">Back home</Link>
        <Link href="/rooms" className="btn btn-ghost">See rooms</Link>
        <Link href="/contact" className="btn btn-ghost">Contact</Link>
      </div>
    </main>
  );
}
