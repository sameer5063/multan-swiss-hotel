"use client";
import { useState, type FormEvent } from "react";
import TurnstileWidget from "./TurnstileWidget";

function Honeypot({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div aria-hidden="true" style={{ position: "absolute", left: "-9999px", opacity: 0, height: 0, overflow: "hidden" }}>
      <label>
        Company (leave blank)
        <input tabIndex={-1} autoComplete="off" value={value} onChange={(e) => onChange(e.target.value)} name="company" />
      </label>
    </div>
  );
}

export function BookingForm({ roomId, roomName, pricePkr }: { roomId: string; roomName: string; pricePkr: number }) {
  const [s, setS] = useState({ checkIn: "", checkOut: "", guests: "2", name: "", phone: "", email: "", cnic: "", notes: "", company: "" });
  const [state, setState] = useState<{ kind: "idle" | "loading" | "ok" | "err"; msg: string }>({ kind: "idle", msg: "" });
  const set = (k: keyof typeof s) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setS((p) => ({ ...p, [k]: e.target.value }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    setState({ kind: "loading", msg: "Sending your request…" });
    try {
      const turnstile = (document.querySelector('input[name="cf-turnstile-response"]') as HTMLInputElement)?.value || null;
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ roomId, ...s, turnstile }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "Could not send booking request.");
      setState({ kind: "ok", msg: `Shukriya, ${s.name.split(" ")[0] || "guest"}! Request received for ${roomName}. We will call ${s.phone} shortly to confirm.` });
    } catch (err) {
      setState({ kind: "err", msg: err instanceof Error ? err.message : "Something went wrong." });
    }
  }

  const nights =
    s.checkIn && s.checkOut ? Math.round((new Date(s.checkOut).getTime() - new Date(s.checkIn).getTime()) / 86400000) : 0;

  return (
    <form onSubmit={submit} className="rounded-2xl border border-[#e2d7bd] bg-white p-5 sm:p-6 card-shadow" aria-label={`Booking request for ${roomName}`}>
      <h2 className="font-display text-xl font-semibold text-[#1c3a2e]">Request to book</h2>
      <p className="mt-1 text-sm text-[#6b5f46]">No advance needed now — we confirm on call/WhatsApp. Prices in PKR.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div><label className="lbl" htmlFor="bi">Check-in</label><input id="bi" className="field" type="date" required value={s.checkIn} onChange={set("checkIn")} min={new Date().toISOString().slice(0,10)} /></div>
        <div><label className="lbl" htmlFor="bo">Check-out</label><input id="bo" className="field" type="date" required value={s.checkOut} onChange={set("checkOut")} min={s.checkIn || new Date().toISOString().slice(0,10)} /></div>
        <div><label className="lbl" htmlFor="gu">Guests</label><select id="gu" className="field" value={s.guests} onChange={set("guests")}>{[1,2,3,4,5,6].map(n=><option key={n} value={n}>{n}</option>)}</select></div>
        <div><label className="lbl" htmlFor="nm">Full name</label><input id="nm" className="field" required maxLength={80} value={s.name} onChange={set("name")} placeholder="e.g. Ahmed Raza" autoComplete="name" /></div>
        <div><label className="lbl" htmlFor="ph">Phone / WhatsApp</label><input id="ph" className="field" required value={s.phone} onChange={set("phone")} placeholder="03xx xxxxxxx" autoComplete="tel" inputMode="tel" /></div>
        <div><label className="lbl" htmlFor="em">Email (optional)</label><input id="em" className="field" type="email" value={s.email} onChange={set("email")} autoComplete="email" /></div>
        <div><label className="lbl" htmlFor="cn">CNIC (optional)</label><input id="cn" className="field" value={s.cnic} onChange={set("cnic")} placeholder="35202-xxxxxxx-x" inputMode="numeric" /></div>
        <div className="sm:col-span-2"><label className="lbl" htmlFor="nt">Anything we should know? (optional)</label><textarea id="nt" className="field" rows={3} maxLength={1000} value={s.notes} onChange={set("notes")} placeholder="Late arrival, extra mattress, car parking…" /></div>
      </div>
      <Honeypot value={s.company} onChange={(v) => setS((p) => ({ ...p, company: v }))} />
      {nights > 0 ? <p className="mt-3 text-sm font-semibold text-[#1c3a2e]">≈ {nights} night{nights>1?"s":""} · est. PKR {(nights*pricePkr).toLocaleString("en-PK")} (pay at hotel)</p> : null}
      <TurnstileWidget />
      <button className="btn btn-forest mt-4 w-full" disabled={state.kind==="loading"}>{state.kind==="loading"?"Sending…":"Send booking request"}</button>
      {state.kind!=="idle" ? <p role={state.kind==="err"?"alert":"status"} className={`mt-3 rounded-xl p-3 text-sm ${state.kind==="err"?"bg-[#f9e2dd] text-[#7c2d22]":state.kind==="ok"?"bg-[#dcead9] text-[#234d28]":"bg-[#f3ecdd]"}`}>{state.msg}</p> : null}
    </form>
  );
}

export function EnquiryForm() {
  const [s, setS] = useState({ name: "", phone: "", email: "", eventType: "Wedding / Barat", eventDate: "", guestCount: "200", message: "", company: "" });
  const [state, setState] = useState<{ kind: "idle"|"loading"|"ok"|"err"; msg: string }>({ kind: "idle", msg: "" });
  const set = (k: keyof typeof s) => (e: React.ChangeEvent<HTMLInputElement|HTMLTextAreaElement|HTMLSelectElement>) => setS(p=>({...p,[k]:e.target.value}));
  async function submit(e: FormEvent) {
    e.preventDefault();
    setState({ kind: "loading", msg: "Sending…" });
    try {
      const res = await fetch("/api/enquiries", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...s, guestCount: Number(s.guestCount) }) });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "Could not send enquiry.");
      setState({ kind: "ok", msg: "Received! Our events team will call you within a day to discuss menu, hall and dates." });
    } catch (err) { setState({ kind: "err", msg: err instanceof Error ? err.message : "Failed." }); }
  }
  return (
    <form onSubmit={submit} className="rounded-2xl border border-[#e2d7bd] bg-white p-5 sm:p-6 card-shadow" aria-label="Event enquiry">
      <div className="grid gap-3 sm:grid-cols-2">
        <div><label className="lbl" htmlFor="en">Your name</label><input id="en" className="field" required maxLength={80} value={s.name} onChange={set("name")} /></div>
        <div><label className="lbl" htmlFor="ep">Phone</label><input id="ep" className="field" required value={s.phone} onChange={set("phone")} inputMode="tel" /></div>
        <div><label className="lbl" htmlFor="et">Event type</label><select id="et" className="field" value={s.eventType} onChange={set("eventType")}>{["Wedding / Barat","Mehndi / Dholki","Walima","Nikkah","Corporate event","Birthday / Family dinner","Other"].map(o=><option key={o}>{o}</option>)}</select></div>
        <div><label className="lbl" htmlFor="ed">Event date</label><input id="ed" className="field" type="date" value={s.eventDate} onChange={set("eventDate")} min={new Date().toISOString().slice(0,10)} /></div>
        <div><label className="lbl" htmlFor="eg">Guests (approx)</label><input id="eg" className="field" type="number" min={10} max={1200} value={s.guestCount} onChange={set("guestCount")} /></div>
        <div><label className="lbl" htmlFor="ee">Email (optional)</label><input id="ee" className="field" type="email" value={s.email} onChange={set("email")} /></div>
        <div className="sm:col-span-2"><label className="lbl" htmlFor="emsg">Tell us about the event</label><textarea id="emsg" className="field" rows={4} maxLength={2000} value={s.message} onChange={set("message")} placeholder="Timings, food, stage, sound…" /></div>
      </div>
      <Honeypot value={s.company} onChange={(v)=>setS(p=>({...p,company:v}))} />
      <TurnstileWidget />
      <button className="btn btn-forest mt-4 w-full" disabled={state.kind==="loading"}>{state.kind==="loading"?"Sending…":"Send event enquiry"}</button>
      {state.kind!=="idle"?<p role={state.kind==="err"?"alert":"status"} className={`mt-3 rounded-xl p-3 text-sm ${state.kind==="err"?"bg-[#f9e2dd] text-[#7c2d22]":state.kind==="ok"?"bg-[#dcead9] text-[#234d28]":"bg-[#f3ecdd]"}`}>{state.msg}</p>:null}
    </form>
  );
}

export function ReviewForm({ rooms }: { rooms: { id: string; name: string }[] }) {
  const [s, setS] = useState({ name: "", roomId: "", rating: "5", title: "", body: "", company: "" });
  const [state, setState] = useState<{ kind: "idle"|"loading"|"ok"|"err"; msg: string }>({ kind: "idle", msg: "" });
  const set = (k: keyof typeof s) => (e: React.ChangeEvent<HTMLInputElement|HTMLTextAreaElement|HTMLSelectElement>) => setS(p=>({...p,[k]:e.target.value}));
  async function submit(e: FormEvent) {
    e.preventDefault();
    setState({ kind: "loading", msg: "Sending…" });
    try {
      const res = await fetch("/api/reviews", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...s, rating: Number(s.rating), roomId: s.roomId || null }) });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "Could not send review.");
      setState({ kind: "ok", msg: "Shukriya! Your review is waiting for approval and will appear here once checked." });
      setS({ name: "", roomId: "", rating: "5", title: "", body: "", company: "" });
    } catch (err) { setState({ kind: "err", msg: err instanceof Error ? err.message : "Failed." }); }
  }
  return (
    <form onSubmit={submit} className="rounded-2xl border border-[#e2d7bd] bg-white p-5 sm:p-6 card-shadow" aria-label="Leave a review">
      <h2 className="font-display text-xl font-semibold text-[#1c3a2e]">Stayed with us? Tell others</h2>
      <p className="text-sm text-[#6b5f46]">Only real, approved reviews appear. We never invent reviews.</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div><label className="lbl" htmlFor="rn">Your name</label><input id="rn" className="field" required maxLength={60} value={s.name} onChange={set("name")} /></div>
        <div><label className="lbl" htmlFor="rr">Rating</label><select id="rr" className="field" value={s.rating} onChange={set("rating")}>{[5,4,3,2,1].map(n=><option key={n} value={n}>{n} star{n>1?"s":""}</option>)}</select></div>
        <div><label className="lbl" htmlFor="rm">Room (optional)</label><select id="rm" className="field" value={s.roomId} onChange={set("roomId")}><option value="">—</option>{rooms.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></div>
        <div><label className="lbl" htmlFor="rt">Headline (optional)</label><input id="rt" className="field" maxLength={120} value={s.title} onChange={set("title")} /></div>
        <div className="sm:col-span-2"><label className="lbl" htmlFor="rb">Your review</label><textarea id="rb" className="field" required rows={4} maxLength={2000} value={s.body} onChange={set("body")} placeholder="How was the room, food, staff?" /></div>
      </div>
      <Honeypot value={s.company} onChange={(v)=>setS(p=>({...p,company:v}))} />
      <TurnstileWidget />
      <button className="btn btn-forest mt-4" disabled={state.kind==="loading"}>{state.kind==="loading"?"Sending…":"Submit review"}</button>
      {state.kind!=="idle"?<p role={state.kind==="err"?"alert":"status"} className={`mt-3 rounded-xl p-3 text-sm ${state.kind==="err"?"bg-[#f9e2dd] text-[#7c2d22]":state.kind==="ok"?"bg-[#dcead9] text-[#234d28]":"bg-[#f3ecdd]"}`}>{state.msg}</p>:null}
    </form>
  );
}
