"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

type Tab = "overview" | "rooms" | "bookings" | "calendar" | "enquiries" | "gallery" | "reviews" | "settings" | "activity" | "security";

const TABS: { id: Tab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "rooms", label: "Rooms" },
  { id: "bookings", label: "Bookings" },
  { id: "calendar", label: "Calendar" },
  { id: "enquiries", label: "Enquiries" },
  { id: "gallery", label: "Gallery" },
  { id: "reviews", label: "Reviews" },
  { id: "settings", label: "Settings" },
  { id: "activity", label: "Activity" },
  { id: "security", label: "2FA" },
];

async function api(path: string, opts?: RequestInit) {
  const res = await fetch(path, { ...opts, headers: { "content-type": "application/json", ...(opts?.headers || {}) } });
  if (res.status === 401) throw new Error("SESSION_EXPIRED");
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) throw new Error(data.error || "Request failed.");
  return data;
}

function useIdleLogout() {
  const router = useRouter();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const logout = useCallback(async () => {
    await fetch("/api/admin/logout", { method: "POST" }).catch(() => {});
    router.replace("/admin");
  }, [router]);
  useEffect(() => {
    const reset = () => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(logout, 30 * 60 * 1000);
    };
    const events = ["click", "keydown", "touchstart", "mousemove"];
    events.forEach((e) => window.addEventListener(e, reset, { passive: true }));
    reset();
    const ping = setInterval(() => fetch("/api/admin/me").catch(() => {}), 5 * 60 * 1000);
    return () => {
      events.forEach((e) => window.removeEventListener(e, reset));
      if (timer.current) clearTimeout(timer.current);
      clearInterval(ping);
    };
  }, [logout]);
  return logout;
}

export default function Dashboard() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("overview");
  const [me, setMe] = useState<{ email: string } | null>(null);
  const logout = useIdleLogout();

  useEffect(() => {
    fetch("/api/admin/me")
      .then((r) => (r.status === 401 ? router.replace("/admin") : r.json()))
      .then((d) => d?.admin && setMe(d.admin))
      .catch(() => router.replace("/admin"));
  }, [router]);

  return (
    <main className="mx-auto max-w-6xl px-3 py-4 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#e2d7bd] bg-white p-4">
        <div>
          <p className="kicker">Hotel manager</p>
          <h1 className="font-display text-xl font-semibold text-[#1c3a2e]">Dashboard {me ? <span className="text-sm font-normal text-[#6b5f46]">· {me.email}</span> : null}</h1>
        </div>
        <div className="flex gap-2">
          <Link href="/" className="rounded-full border border-[#1c3a2e] px-3 py-2 text-sm font-semibold">View site</Link>
          <button onClick={logout} className="btn btn-forest !py-2 text-sm">Log out</button>
        </div>
      </header>

      <nav className="sticky top-0 z-30 mt-3 flex gap-1.5 overflow-x-auto rounded-2xl border border-[#e2d7bd] bg-[#faf6ef] p-2" aria-label="Admin sections">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            aria-current={tab === t.id ? "page" : undefined}
            className={`whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-semibold ${tab === t.id ? "bg-[#1c3a2e] text-white" : "bg-white text-[#2c2a23] border border-[#e2d7bd]"}`}
          >
            {t.label}
          </button>
        ))}
      </nav>

      <section className="mt-3" aria-live="polite">
        {tab === "overview" && <Overview />}
        {tab === "rooms" && <Rooms />}
        {tab === "bookings" && <Bookings />}
        {tab === "calendar" && <Calendar />}
        {tab === "enquiries" && <Enquiries />}
        {tab === "gallery" && <Gallery />}
        {tab === "reviews" && <Reviews />}
        {tab === "settings" && <Settings />}
        {tab === "activity" && <Activity />}
        {tab === "security" && <Security />}
      </section>
    </main>
  );
}

function Panel({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-[#e2d7bd] bg-white p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-lg font-semibold text-[#1c3a2e]">{title}</h2>
        {action}
      </div>
      {children}
    </div>
  );
}

// ── Overview ──────────────────────────────────────────
function Overview() {
  const [data, setData] = useState<{ counts: Record<string, number | string>; todaysCheckins: { b: Record<string, string>; roomName: string }[]; pendingBookings: { b: Record<string, string>; roomName: string }[]; newEnquiries: Record<string, string>[] } | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    api("/api/admin/dashboard").then(setData).catch((e) => setErr(e.message === "SESSION_EXPIRED" ? "Session expired." : "Could not load dashboard."));
  }, []);
  if (err) return <Panel title="Today"><p role="alert" className="text-sm text-red-800">{err}</p></Panel>;
  if (!data) return <Panel title="Today"><p className="text-sm">Loading today&apos;s numbers…</p></Panel>;
  const c = data.counts;
  return (
    <div className="grid gap-3">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[["Check-ins today", c.todaysCheckins], ["Pending bookings", c.pendingBookings], ["New enquiries", c.newEnquiries], ["Occupancy (month)", `${c.occupancyPct}%`]].map(([l, v]) => (
          <div key={l} className="rounded-2xl border border-[#e2d7bd] bg-white p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#6b5f46]">{l}</p>
            <p className="font-display text-3xl font-semibold text-[#1c3a2e]">{String(v)}</p>
          </div>
        ))}
      </div>
      <Panel title="Today's check-ins">
        {data.todaysCheckins.length === 0 ? <p className="text-sm text-[#6b5f46]">No arrivals today. Quiet day — good time to deep-clean.</p> : (
          <ul className="space-y-2 text-sm">
            {data.todaysCheckins.map((r) => (
              <li key={r.b.id} className="flex justify-between gap-2 border-b border-[#f0e8d3] pb-2"><span><strong>{r.b.name}</strong> · {r.roomName} · {r.b.phone}</span><span className="badge badge-pending">{r.b.status}</span></li>
            ))}
          </ul>
        )}
      </Panel>
      <Panel title="Pending bookings">
        {data.pendingBookings.length === 0 ? <p className="text-sm text-[#6b5f46]">Nothing waiting. All caught up.</p> : (
          <ul className="space-y-2 text-sm">
            {data.pendingBookings.map((r) => (
              <li key={r.b.id} className="flex justify-between gap-2 border-b border-[#f0e8d3] pb-2"><span><strong>{r.b.name}</strong> · {r.roomName} · {r.b.checkIn} → {r.b.checkOut}</span><span className="badge badge-pending">pending</span></li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}

// ── Rooms ─────────────────────────────────────────────
function Rooms() {
  const [rooms, setRooms] = useState<(Record<string, unknown> & { id: string; name: string; pricePkr: number; isVisible: boolean; images: { imageUrl: string }[] })[]>([]);
  const [err, setErr] = useState("");
  const [form, setForm] = useState({ name: "", pricePkr: "", description: "", shortDescription: "", bedType: "King", capacityAdults: "2", amenities: "AC, Hot water, Free WiFi, Parking" });
  const load = useCallback(() => api("/api/admin/rooms").then((d) => setRooms(d.rooms)).catch((e) => setErr(e.message)), []);
  useEffect(() => { load(); }, [load]);

  async function create() {
    try {
      await api("/api/admin/rooms", { method: "POST", body: JSON.stringify({ ...form, pricePkr: Number(form.pricePkr), amenities: form.amenities.split(",").map((s) => s.trim()).filter(Boolean) }) });
      setForm({ name: "", pricePkr: "", description: "", shortDescription: "", bedType: "King", capacityAdults: "2", amenities: "AC, Hot water, Free WiFi, Parking" });
      load();
    } catch (e) { setErr(e instanceof Error ? e.message : "Failed"); }
  }
  async function toggle(r: { id: string; isVisible: boolean }) {
    await api(`/api/admin/rooms/${r.id}`, { method: "PUT", body: JSON.stringify({ isVisible: !r.isVisible }) });
    load();
  }
  async function savePrice(r: { id: string }, price: string) {
    const p = Number(price);
    if (!Number.isInteger(p)) return;
    await api(`/api/admin/rooms/${r.id}`, { method: "PUT", body: JSON.stringify({ pricePkr: p }) });
    load();
  }

  return (
    <div className="grid gap-3">
      <Panel title="Rooms — add, price, hide">
        {err ? <p role="alert" className="mb-2 text-sm text-red-800">{err}</p> : null}
        {rooms.length === 0 ? <p className="text-sm">Loading rooms…</p> : (
          <div className="overflow-x-auto">
            <table className="admin-table">
              <thead><tr><th>Room</th><th>Price (PKR)</th><th>Visible</th><th>Photo</th><th></th></tr></thead>
              <tbody>
                {rooms.map((r) => (
                  <tr key={r.id}>
                    <td><strong>{r.name}</strong><br /><span className="text-xs text-[#6b5f46]">{String(r.slug)}</span></td>
                    <td><input key={r.id + r.pricePkr} defaultValue={r.pricePkr} inputMode="numeric" className="field !w-28 !py-1" aria-label={`Price for ${r.name}`} onBlur={(e) => savePrice(r, e.target.value)} /></td>
                    <td><span className={`badge ${r.isVisible ? "badge-confirmed" : "badge-cancelled"}`}>{r.isVisible ? "shown" : "hidden"}</span></td>
                    <td className="text-xs text-[#6b5f46]">{r.images?.length ? `${r.images.length} photo(s)` : "no photo"}</td>
                    <td><button className="rounded-full border px-3 py-1 text-xs font-semibold" onClick={() => toggle(r)}>{r.isVisible ? "Hide" : "Show"}</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
      <Panel title="Add a room">
        <div className="grid gap-2 sm:grid-cols-2">
          <div><label className="lbl">Name</label><input className="field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Deluxe King — Garden View" /></div>
          <div><label className="lbl">Price PKR / night</label><input className="field" inputMode="numeric" value={form.pricePkr} onChange={(e) => setForm({ ...form, pricePkr: e.target.value })} placeholder="8500" /></div>
          <div className="sm:col-span-2"><label className="lbl">Short line (card)</label><input className="field" value={form.shortDescription} onChange={(e) => setForm({ ...form, shortDescription: e.target.value })} /></div>
          <div className="sm:col-span-2"><label className="lbl">Full description</label><textarea className="field" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
          <div><label className="lbl">Bed</label><input className="field" value={form.bedType} onChange={(e) => setForm({ ...form, bedType: e.target.value })} /></div>
          <div><label className="lbl">Amenities (comma separated)</label><input className="field" value={form.amenities} onChange={(e) => setForm({ ...form, amenities: e.target.value })} /></div>
        </div>
        <button onClick={create} className="btn btn-forest mt-3 text-sm">Add room</button>
        <p className="mt-2 text-xs text-[#6b5f46]">Photos: edit is via API for now — set image URLs when you connect Supabase Storage (see setup guide).</p>
      </Panel>
    </div>
  );
}

// ── Bookings ──────────────────────────────────────────
function Bookings() {
  const [rows, setRows] = useState<{ b: Record<string, string & number>; roomName: string }[]>([]);
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [err, setErr] = useState("");
  const load = useCallback(() => {
    const p = new URLSearchParams();
    if (status) p.set("status", status);
    if (q) p.set("q", q);
    api(`/api/admin/bookings?${p}`).then((d) => setRows(d.bookings)).catch((e) => setErr(e.message));
  }, [status, q]);
  useEffect(() => { load(); }, [load]);
  async function setSt(id: string, st: string) {
    await api("/api/admin/bookings", { method: "PATCH", body: JSON.stringify({ id, status: st }) });
    load();
  }
  return (
    <Panel title="Bookings" action={<a href="/api/admin/bookings/export" className="rounded-full border border-[#1c3a2e] px-3 py-1.5 text-xs font-bold">Export CSV</a>}>
      <div className="mb-3 flex flex-wrap gap-2">
        <select className="field !w-auto" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
          <option value="">All statuses</option>
          {["pending", "confirmed", "cancelled", "checked_in", "checked_out"].map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <input className="field !w-56" placeholder="Search name / phone" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search bookings" />
        <button onClick={load} className="rounded-full bg-[#1c3a2e] px-4 py-2 text-sm font-semibold text-white">Filter</button>
      </div>
      {err ? <p role="alert" className="text-sm text-red-800">{err}</p> : null}
      {rows.length === 0 ? <p className="text-sm text-[#6b5f46]">No bookings match. Try clearing the filter.</p> : (
        <div className="overflow-x-auto">
          <table className="admin-table">
            <thead><tr><th>Guest</th><th>Room · dates</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={String(r.b.id)}>
                  <td><strong>{String(r.b.name)}</strong><br /><span className="text-xs">{String(r.b.phone)} · {String(r.b.checkIn)} → {String(r.b.checkOut)} · {String(r.b.guests)} guests</span></td>
                  <td className="text-sm">{r.roomName}<br /><span className="text-xs">PKR {Number(r.b.totalPrice || 0).toLocaleString("en-PK")}</span></td>
                  <td><span className={`badge badge-${String(r.b.status)}`}>{String(r.b.status)}</span></td>
                  <td>
                    <div className="flex flex-wrap gap-1">
                      {(["confirmed", "cancelled", "checked_in", "checked_out"] as const).map((s) => (
                        <button key={s} onClick={() => setSt(String(r.b.id), s)} className="rounded-full border px-2 py-1 text-[11px] font-bold">{s.replace("_", " ")}</button>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}

// ── Calendar / blocked ────────────────────────────────
function Calendar() {
  const [rows, setRows] = useState<{ id: string; roomId: string | null; startDate: string; endDate: string; reason: string | null }[]>([]);
  const [f, setF] = useState({ startDate: "", endDate: "", reason: "" });
  const load = useCallback(() => api("/api/admin/blocked-dates").then((d) => setRows(d.blocked)).catch(() => {}), []);
  useEffect(() => { load(); }, [load]);
  return (
    <div className="grid gap-3">
      <Panel title="Block dates for maintenance">
        <div className="grid gap-2 sm:grid-cols-4">
          <div><label className="lbl">From</label><input type="date" className="field" value={f.startDate} onChange={(e) => setF({ ...f, startDate: e.target.value })} /></div>
          <div><label className="lbl">To</label><input type="date" className="field" value={f.endDate} onChange={(e) => setF({ ...f, endDate: e.target.value })} /></div>
          <div className="sm:col-span-2"><label className="lbl">Reason</label><input className="field" value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} placeholder="Paint, AC service…" /></div>
        </div>
        <button className="btn btn-forest mt-3 text-sm" onClick={async () => { await api("/api/admin/blocked-dates", { method: "POST", body: JSON.stringify(f) }); setF({ startDate: "", endDate: "", reason: "" }); load(); }}>Block (all rooms)</button>
      </Panel>
      <Panel title="Blocked periods">
        {rows.length === 0 ? <p className="text-sm text-[#6b5f46]">Nothing blocked. Good — rooms are sellable.</p> : (
          <ul className="space-y-2 text-sm">
            {rows.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-2 border-b border-[#f0e8d3] pb-2">
                <span>{r.startDate} → {r.endDate} · {r.reason || "maintenance"}</span>
                <button className="rounded-full border px-3 py-1 text-xs font-bold" onClick={async () => { await fetch(`/api/admin/blocked-dates?id=${r.id}`, { method: "DELETE" }); load(); }}>Unblock</button>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}

// ── Enquiries ─────────────────────────────────────────
function Enquiries() {
  const [rows, setRows] = useState<Record<string, string & number>[] | null>(null);
  const [status, setStatus] = useState("");
  const load = useCallback(() => {
    api(`/api/admin/enquiries${status ? `?status=${status}` : ""}`).then((d) => setRows(d.enquiries)).catch(() => setRows([]));
  }, [status]);
  useEffect(() => { load(); }, [load]);
  if (!rows) return <Panel title="Event enquiries"><p className="text-sm">Loading…</p></Panel>;
  return (
    <Panel title="Event enquiries inbox">
      <div className="mb-3 flex gap-2">
        <select className="field !w-auto" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter enquiries"><option value="">All</option>{["new", "contacted", "booked", "lost"].map((s) => <option key={s} value={s}>{s}</option>)}</select>
      </div>
      {rows.length === 0 ? <p className="text-sm text-[#6b5f46]">Inbox zero. Chai time.</p> : (
        <ul className="space-y-3">
          {rows.map((r) => (
            <li key={String(r.id)} className="rounded-xl border border-[#eee5d2] p-3 text-sm">
              <p><strong>{String(r.name)}</strong> · {String(r.phone)} · {String(r.eventType)} · {String(r.guestCount)} guests {r.eventDate ? `· ${String(r.eventDate)}` : ""} <span className={`badge badge-${String(r.status)} ml-1`}>{String(r.status)}</span></p>
              {r.message ? <p className="mt-1 text-[#4a4436]">{String(r.message)}</p> : null}
              <div className="mt-2 flex gap-1">
                {(["contacted", "booked", "lost"] as const).map((s) => (
                  <button key={s} className="rounded-full border px-2.5 py-1 text-xs font-bold" onClick={async () => { await api("/api/admin/enquiries", { method: "PATCH", body: JSON.stringify({ id: String(r.id), status: s }) }); load(); }}>{s}</button>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

// ── Gallery (WebP compress client-side, max 2MB) ──────
async function fileToWebP(file: File, maxBytes = 2 * 1024 * 1024): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Images only.");
  const bmp = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not read image.");
  ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  let q = 0.82;
  let url = canvas.toDataURL("image/webp", q);
  while (url.length * 0.75 > maxBytes && q > 0.4) {
    q -= 0.1;
    url = canvas.toDataURL("image/webp", q);
  }
  if (url.length * 0.75 > maxBytes) throw new Error("Image is still over 2 MB after compression. Use a smaller photo.");
  return url;
}

function Gallery() {
  const [rows, setRows] = useState<{ id: string; imageUrl: string; caption: string | null; isVisible: boolean; sortOrder: number }[]>([]);
  const [caption, setCaption] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const load = useCallback(() => api("/api/admin/gallery").then((d) => setRows(d.images)).catch(() => {}), []);
  useEffect(() => { load(); }, [load]);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setBusy(true);
    setMsg("");
    try {
      const dataUrl = await fileToWebP(f);
      await api("/api/admin/gallery", { method: "POST", body: JSON.stringify({ dataUrl, caption }) });
      setCaption("");
      e.target.value = "";
      load();
      setMsg("Uploaded.");
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel title="Gallery — upload, reorder, delete">
      <div className="mb-3 grid gap-2 sm:grid-cols-[1fr_auto]">
        <input className="field" placeholder="Caption (optional)" value={caption} onChange={(e) => setCaption(e.target.value)} aria-label="Caption" />
        <label className="btn btn-forest cursor-pointer text-sm">
          {busy ? "Compressing…" : "Choose photo (WebP ≤2MB)"}
          <input type="file" accept="image/*" className="hidden" onChange={onFile} disabled={busy} />
        </label>
      </div>
      {msg ? <p role="status" className="mb-2 text-sm">{msg}</p> : null}
      <p className="mb-3 text-xs text-[#6b5f46]">Images are compressed to WebP in your browser before upload. Drag order: use ↑ ↓ to reorder.</p>
      {rows.length === 0 ? <p className="text-sm text-[#6b5f46]">No images yet.</p> : (
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {rows.map((g, i) => (
            <li key={g.id} className="rounded-xl border border-[#eee5d2] p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={g.imageUrl} alt={g.caption || "Gallery image"} loading="lazy" className="aspect-[4/3] w-full rounded-lg object-cover" />
              <p className="truncate px-1 py-1 text-xs">{g.caption || "—"}</p>
              <div className="flex flex-wrap gap-1 px-1 pb-1">
                <button aria-label="Move up" className="rounded border px-2 py-0.5 text-xs" disabled={i === 0} onClick={async () => { const order = rows.map((x) => x.id); [order[i - 1], order[i]] = [order[i], order[i - 1]]; await api("/api/admin/gallery", { method: "PATCH", body: JSON.stringify({ order }) }); load(); }}>↑</button>
                <button aria-label="Move down" className="rounded border px-2 py-0.5 text-xs" disabled={i === rows.length - 1} onClick={async () => { const order = rows.map((x) => x.id); [order[i + 1], order[i]] = [order[i], order[i + 1]]; await api("/api/admin/gallery", { method: "PATCH", body: JSON.stringify({ order }) }); load(); }}>↓</button>
                <button className="rounded border px-2 py-0.5 text-xs" onClick={async () => { await api("/api/admin/gallery", { method: "PATCH", body: JSON.stringify({ id: g.id, isVisible: !g.isVisible }) }); load(); }}>{g.isVisible ? "Hide" : "Show"}</button>
                <button className="rounded border border-red-300 px-2 py-0.5 text-xs text-red-700" onClick={async () => { if (confirm("Delete this photo?")) { await fetch(`/api/admin/gallery?id=${g.id}`, { method: "DELETE" }); load(); } }}>Delete</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

// ── Reviews ───────────────────────────────────────────
function Reviews() {
  const [rows, setRows] = useState<Record<string, string & number>[] | null>(null);
  const [status, setStatus] = useState("pending");
  const load = useCallback(() => {
    api(`/api/admin/reviews?status=${status}`).then((d) => setRows(d.reviews)).catch(() => setRows([]));
  }, [status]);
  useEffect(() => { load(); }, [load]);
  if (!rows) return <Panel title="Reviews"><p className="text-sm">Loading…</p></Panel>;
  return (
    <Panel title="Reviews moderation">
      <div className="mb-3 flex gap-2">
        <select className="field !w-auto" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter reviews">{["pending", "approved", "rejected"].map((s) => <option key={s} value={s}>{s}</option>)}</select>
      </div>
      {rows.length === 0 ? <p className="text-sm text-[#6b5f46]">Nothing {status}. {status === "pending" ? "New reviews will land here." : ""}</p> : (
        <ul className="space-y-3">
          {rows.map((r) => (
            <li key={String(r.id)} className="rounded-xl border border-[#eee5d2] p-3 text-sm">
              <p className="text-[#8a6d34]">{"★".repeat(Number(r.rating))} · <strong className="text-[#1c3a2e]">{String(r.name)}</strong></p>
              <p className="mt-1">{String(r.body)}</p>
              <div className="mt-2 flex gap-1">
                <button className="rounded-full bg-[#1c3a2e] px-3 py-1 text-xs font-bold text-white" onClick={async () => { await api("/api/admin/reviews", { method: "PATCH", body: JSON.stringify({ id: String(r.id), status: "approved" }) }); load(); }}>Approve</button>
                <button className="rounded-full border px-3 py-1 text-xs font-bold" onClick={async () => { await api("/api/admin/reviews", { method: "PATCH", body: JSON.stringify({ id: String(r.id), status: "rejected" }) }); load(); }}>Reject</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

// ── Settings ──────────────────────────────────────────
function Settings() {
  const [s, setS] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState("");
  useEffect(() => { api("/api/admin/settings").then((d) => setS(d.settings)).catch(() => {}); }, []);
  async function save() {
    try {
      const d = await api("/api/admin/settings", { method: "PUT", body: JSON.stringify(s) });
      setS(d.settings);
      setMsg("Saved.");
    } catch (e) { setMsg(e instanceof Error ? e.message : "Failed"); }
  }
  const field = (k: string, label: string) => (
    <div><label className="lbl" htmlFor={`s-${k}`}>{label}</label><input id={`s-${k}`} className="field" value={s[k] ?? ""} onChange={(e) => setS({ ...s, [k]: e.target.value })} /></div>
  );
  return (
    <Panel title="Site settings" action={<button onClick={save} className="btn btn-forest !py-2 text-sm">Save</button>}>
      <div className="grid gap-2 sm:grid-cols-2">
        {field("phone", "Phone")}
        {field("whatsapp", "WhatsApp number")}
        {field("email", "Email")}
        {field("maps_link", "Google Maps link")}
        {field("address", "Address")}
        {field("announcement", "Announcement banner (blank = hidden)")}
        {field("checkin_time", "Check-in time")}
        {field("checkout_time", "Check-out time")}
      </div>
      {msg ? <p role="status" className="mt-2 text-sm">{msg}</p> : null}
    </Panel>
  );
}

// ── Activity ──────────────────────────────────────────
function Activity() {
  const [rows, setRows] = useState<{ log: Record<string, string>; email: string | null }[]>([]);
  useEffect(() => { api("/api/admin/activity-log").then((d) => setRows(d.logs)).catch(() => {}); }, []);
  if (!rows.length) return <Panel title="Activity log"><p className="text-sm">Loading…</p></Panel>;
  return (
    <Panel title="Activity — who changed what, when">
      <div className="overflow-x-auto">
        <table className="admin-table">
          <thead><tr><th>When</th><th>Who</th><th>What</th></tr></thead>
          <tbody>
            {rows.slice(0, 100).map((r, i) => (
              <tr key={i}><td className="text-xs">{new Date(String(r.log.createdAt)).toLocaleString("en-PK")}</td><td className="text-xs">{r.email || "—"}</td><td className="text-xs">{String(r.log.action)} {r.log.entityType ? `· ${String(r.log.entityType)}` : ""}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

// ── 2FA ───────────────────────────────────────────────
function Security() {
  const [qr, setQr] = useState("");
  const [secret, setSecret] = useState("");
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");
  const [already, setAlready] = useState(false);
  async function start() {
    setMsg("");
    try {
      const d = await api("/api/admin/setup-2fa");
      if (d.alreadyEnabled) { setAlready(true); return; }
      setQr(d.qr);
      setSecret(d.secret);
    } catch (e) { setMsg(e instanceof Error ? e.message : "Failed"); }
  }
  async function enable() {
    try {
      await api("/api/admin/setup-2fa", { method: "POST", body: JSON.stringify({ code, secret }) });
      setMsg("Two-factor enabled. Keep your authenticator safe.");
      setAlready(true);
    } catch (e) { setMsg(e instanceof Error ? e.message : "Failed"); }
  }
  return (
    <Panel title="Two-factor authentication (TOTP)">
      <p className="text-sm text-[#4a4436]">Required for every admin. Use Google Authenticator / Authy. Scan once, then enter the 6-digit code.</p>
      {already ? <p className="mt-2 rounded-xl bg-[#dcead9] p-3 text-sm text-[#234d28]">2FA is ON for your account.</p> : null}
      <button onClick={start} className="btn btn-ghost mt-3 text-sm">Generate QR code</button>
      {qr ? (
        <div className="mt-3 grid gap-3 sm:grid-cols-[auto_1fr]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qr} alt="QR code to scan in authenticator app" className="h-44 w-44 rounded-xl border" />
          <div>
            <p className="text-xs">If you cannot scan, type this secret:</p>
            <p className="mt-1 break-all rounded bg-[#f3ecdd] p-2 font-mono text-sm">{secret}</p>
            <div className="mt-2 flex gap-2">
              <input className="field !w-40 text-center tracking-[0.3em]" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} maxLength={6} inputMode="numeric" placeholder="123456" aria-label="6-digit code" />
              <button onClick={enable} className="btn btn-forest !py-2 text-sm">Enable</button>
            </div>
          </div>
        </div>
      ) : null}
      {msg ? <p role="status" className="mt-2 text-sm">{msg}</p> : null}
    </Panel>
  );
}
