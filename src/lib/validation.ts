// Shared input validation — used by every public + admin API route.
export function cleanStr(v: unknown, max: number): string {
  if (typeof v !== "string") return "";
  return v.trim().slice(0, max);
}

export function isValidPhone(phone: string): boolean {
  // Pakistani mobiles: 03xx-xxxxxxx, +92 3xx xxxxxxx, landlines, or generic intl
  const p = phone.replace(/[\s\-()]/g, "");
  return /^(\+92|0)?3\d{9}$/.test(p) || /^(\+92|0)?(61|62)\d{7,8}$/.test(p) || /^\+?\d{7,15}$/.test(p);
}

export function isValidEmail(email: string): boolean {
  if (!email) return true; // optional in most forms
  return /^[^\s@]{1,64}@[^\s@]{1,253}\.[^\s@]{2,}$/.test(email) && email.length <= 120;
}

export function isValidDateISO(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

export function nightsBetween(a: string, b: string): number {
  const ms = new Date(b + "T00:00:00Z").getTime() - new Date(a + "T00:00:00Z").getTime();
  return Math.round(ms / 86400000);
}

export function isValidCnic(c: string): boolean {
  if (!c) return true;
  const t = c.replace(/[\s\-]/g, "");
  return /^\d{13}$/.test(t) || /^\d{5}-\d{7}-\d$/.test(c);
}

export const BOOKING_STATUSES = ["pending", "confirmed", "cancelled", "checked_in", "checked_out"] as const;
export const ENQUIRY_STATUSES = ["new", "contacted", "booked", "lost"] as const;
export const REVIEW_STATUSES = ["pending", "approved", "rejected"] as const;

export function badRequest(message: string, status = 400) {
  return Response.json({ ok: false, error: message }, { status });
}
