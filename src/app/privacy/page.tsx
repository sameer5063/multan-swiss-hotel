import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy policy" };

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 pt-10 sm:px-6">
      <p className="kicker">Privacy</p>
      <h1 className="font-display mt-2 text-4xl font-semibold text-[#1c3a2e]">What we keep, and why</h1>
      <div className="mt-5 space-y-4 leading-relaxed">
        <p>When you send a booking request, event enquiry or review, we keep your name, phone number and the dates you gave us — so we can call back and hold your room or hall. We ask for CNIC only because hotels in Pakistan must record it at check-in.</p>
        <p>We never sell your data. We never show your phone number or CNIC on this website. Reviews show only your name and words, after our team approves them.</p>
        <p>Photos you see in booking messages stay between you and the front desk. To change or delete anything you sent us, call the hotel number on the <a className="underline" href="/contact">contact page</a> and we will do it.</p>
        <p>Public forms use Cloudflare Turnstile (spam check) and basic rate limits. Admin pages are private, logged, and locked after 30 minutes of no activity.</p>
        <p className="text-sm text-[#6b5f46]">Last updated: November 2026 · Questions? Email us — address on the contact page.</p>
      </div>
    </main>
  );
}
