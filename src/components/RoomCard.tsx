import Link from "next/link";

export type RoomWithImage = {
  id: string;
  slug: string;
  name: string;
  tagline: string | null;
  shortDescription: string;
  pricePkr: number;
  capacityAdults: number;
  bedType: string;
  amenities: string[];
  imageUrl?: string | null;
};

export function pkr(n: number): string {
  return "PKR " + n.toLocaleString("en-PK");
}

export default function RoomCard({ room, index }: { room: RoomWithImage; index: number }) {
  const flip = index % 2 === 1;
  return (
    <article className="grid gap-5 overflow-hidden rounded-2xl border border-[#e2d7bd] bg-white card-shadow md:grid-cols-2">
      <div className={flip ? "md:order-2" : ""}>
        {room.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={room.imageUrl}
            alt={`${room.name} — hotel room in Multan`}
            loading="lazy"
            className="h-60 w-full object-cover md:h-full md:min-h-[260px]"
          />
        ) : (
          <div className="grid h-60 place-items-center bg-[#ece0c8] text-[#6b5f46] md:h-full">Photo coming soon</div>
        )}
      </div>
      <div className="p-5 sm:p-7">
        <p className="kicker">Room · {room.bedType} · Sleeps {room.capacityAdults}</p>
        <h3 className="font-display mt-1 text-2xl font-semibold text-[#1c3a2e]">{room.name}</h3>
        {room.tagline ? <p className="mt-1 text-sm italic text-[#6b5f46]">{room.tagline}</p> : null}
        <p className="mt-2 text-[0.95rem] leading-relaxed">{room.shortDescription}</p>
        <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Amenities">
          {room.amenities.slice(0, 4).map((a) => (
            <li key={a} className="rounded-full bg-[#f3ecdd] px-2.5 py-1 text-xs font-medium text-[#3d382c]">
              {a}
            </li>
          ))}
        </ul>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-lg font-bold text-[#1c3a2e]">
            {pkr(room.pricePkr)} <span className="text-sm font-normal text-[#6b5f46]">/ night</span>
          </p>
          <Link href={`/rooms/${room.slug}`} className="btn btn-forest !py-2 text-sm">
            View & book
          </Link>
        </div>
      </div>
    </article>
  );
}
