import { db } from "@/db";
import { siteSettings } from "@/db/schema";

export const DEFAULT_SETTINGS: Record<string, string> = {
  phone: "[PLACEHOLDER_PHONE]",
  whatsapp: "[PLACEHOLDER_WHATSAPP]",
  email: "[PLACEHOLDER_EMAIL]",
  maps_link: "[PLACEHOLDER_GOOGLE_MAPS_LINK]",
  address: "Northern Bypass, Multan, Punjab, Pakistan",
  announcement: "",
  hotel_name: "Multan Swiss Hotel",
  checkin_time: "12:00 PM",
  checkout_time: "11:00 AM",
};

export async function getSettings(): Promise<Record<string, string>> {
  try {
    const rows = await db.select().from(siteSettings);
    const out: Record<string, string> = { ...DEFAULT_SETTINGS };
    for (const r of rows) out[r.key] = r.value;
    return out;
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function whatsappLink(whatsapp: string, text: string): string {
  const num = whatsapp.replace(/[^\d]/g, "");
  return `https://wa.me/${num || "920000000000"}?text=${encodeURIComponent(text)}`;
}

// Real photography (Pexels) used as seed imagery until the owner uploads
// their own photos via the admin Gallery manager.
export const SEED_PHOTOS = {
  courtyard:
    "https://images.pexels.com/photos/33790770/pexels-photo-33790770.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
  pavilion:
    "https://images.pexels.com/photos/33658238/pexels-photo-33658238.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
  aerial:
    "https://images.pexels.com/photos/33726138/pexels-photo-33726138.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
  garden:
    "https://images.pexels.com/photos/32103588/pexels-photo-32103588.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
  rooms: [
    "https://images.pexels.com/photos/8134775/pexels-photo-8134775.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
    "https://images.pexels.com/photos/14025022/pexels-photo-14025022.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
    "https://images.pexels.com/photos/39836725/pexels-photo-39836725.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
    "https://images.pexels.com/photos/39836703/pexels-photo-39836703.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
    "https://images.pexels.com/photos/39836716/pexels-photo-39836716.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
    "https://images.pexels.com/photos/39931601/pexels-photo-39931601.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
  ],
  banquet: [
    "https://images.pexels.com/photos/4717550/pexels-photo-4717550.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
    "https://images.pexels.com/photos/31750721/pexels-photo-31750721.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
    "https://images.pexels.com/photos/34278804/pexels-photo-34278804.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
  ],
};
