// Seeds local Postgres for the preview: settings, 12 rooms, gallery, admin.
// Run: node scripts/seed-local.mjs
import pg from "pg";
import crypto from "crypto";

const url = process.env.DATABASE_URL || "postgresql://postgres:postgres@127.0.0.1:5432/app_db";
const pool = new pg.Pool({ connectionString: url });

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

const ROOMS = [
  ["deluxe-king-garden","Deluxe King — Garden View","Wake up to parrots, not traffic.","Big king bed, garden-facing window, writing desk and a bathroom with real hot water pressure. Blackout curtains for afternoon naps.","King bed, garden window, desk, hot-water bath.",8500,2,1,320,"King",["AC","Free WiFi","Hot water","Smart TV","Tea kettle","Free parking"],1,"https://images.pexels.com/photos/8134775/pexels-photo-8134775.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200"],
  ["executive-twin","Executive Twin","Two beds, zero arguments.","Twin beds for friends or business pairs, work table, two chairs and fast WiFi.","Twin beds, work table, fast WiFi.",7500,2,0,300,"Twin",["AC","Free WiFi","Hot water","Smart TV","Work desk","Free parking"],2,"https://images.pexels.com/photos/14025022/pexels-photo-14025022.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200"],
  ["family-suite","Family Suite — 4 Guests","One door, two rooms, happy kids.","Interlinked double + twin with a sitting corner. Extra mattress on request.","Two rooms, sleeps 4–5, sitting corner.",14000,4,2,520,"King + Twin",["AC","Free WiFi","Hot water","Smart TV","Sofa","Free parking"],3,"https://images.pexels.com/photos/39836725/pexels-photo-39836725.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200"],
  ["standard-double-1","Standard Double","Clean, quiet, honest value.","Comfortable double for overnight business halts off the Bypass.","Double bed, quiet, great value.",6000,2,0,260,"Queen",["AC","Free WiFi","Hot water","Free parking"],4,"https://images.pexels.com/photos/39836703/pexels-photo-39836703.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200"],
  ["standard-double-2","Standard Double — Courtyard","Same comfort, courtyard side.","Courtyard-facing double, slightly quieter at night.","Courtyard side, quiet nights.",6000,2,0,260,"Queen",["AC","Free WiFi","Hot water","Free parking"],5,"https://images.pexels.com/photos/39836716/pexels-photo-39836716.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200"],
  ["standard-double-3","Standard Double — First Floor","First-floor light, same price.","First-floor double with extra daylight and cupboard space.","First floor, bright, big cupboard.",6000,2,0,260,"Queen",["AC","Free WiFi","Hot water","Free parking"],6,"https://images.pexels.com/photos/39931601/pexels-photo-39931601.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200"],
  ["single-business","Single — Business Halt","One bed, one desk, done.","Compact single for solo drivers and sales teams.","Single bed, desk, fast checkout.",4500,1,0,200,"Single",["AC","Free WiFi","Hot water","Work desk","Free parking"],7,"https://images.pexels.com/photos/39836722/pexels-photo-39836722.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200"],
  ["single-business-2","Single — Business Halt II","Same single, garden corner.","Second single room near the garden stairs.","Single, garden corner.",4500,1,0,200,"Single",["AC","Free WiFi","Hot water","Free parking"],8,"https://images.pexels.com/photos/8134775/pexels-photo-8134775.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200"],
  ["bridal-suite","Bridal Suite","Mirror, light and room for the dress.","Largest room with dressing mirror, sofa and attached bath.","Biggest room, dressing area, sofa.",16000,2,1,600,"King",["AC","Free WiFi","Hot water","Smart TV","Sofa","Dressing mirror","Free parking"],9,"https://images.pexels.com/photos/14025022/pexels-photo-14025022.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200"],
  ["junior-suite","Junior Suite","A little extra space to breathe.","King + daybed, sitting chairs and a bigger bath.","King + daybed, sitting chairs.",11000,3,1,420,"King",["AC","Free WiFi","Hot water","Smart TV","Sofa","Free parking"],10,"https://images.pexels.com/photos/39836725/pexels-photo-39836725.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200"],
  ["twin-family","Twin — Family Flex","Kids on one bed, parents on the other.","Twin with an extra floor mattress option.","Twin + mattress option, kettle.",8000,2,2,320,"Twin",["AC","Free WiFi","Hot water","Tea kettle","Free parking"],11,"https://images.pexels.com/photos/39836703/pexels-photo-39836703.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200"],
  ["accessible-ground","Accessible — Ground Floor","Step-free, near reception.","Ground-floor room with wide door and grab rails.","Ground floor, step-free.",7000,2,0,300,"Queen",["AC","Free WiFi","Hot water","Step-free","Free parking"],12,"https://images.pexels.com/photos/39836716/pexels-photo-39836716.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200"],
];

const GALLERY = [
  ["https://images.pexels.com/photos/33790770/pexels-photo-33790770.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200","Sandstone courtyard at golden hour","Courtyard"],
  ["https://images.pexels.com/photos/33658238/pexels-photo-33658238.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200","Stone pavilion in the garden","Pavilion"],
  ["https://images.pexels.com/photos/33726138/pexels-photo-33726138.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200","Courtyard from above","Aerial"],
  ["https://images.pexels.com/photos/32103588/pexels-photo-32103588.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200","Evening chai corner","Garden"],
  ["https://images.pexels.com/photos/4717550/pexels-photo-4717550.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200","Banquet hall set for dinner","Banquet"],
  ["https://images.pexels.com/photos/34278804/pexels-photo-34278804.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200","Wedding table, gold and white","Table"],
];

async function main() {
  const c = await pool.connect();
  try {
    await c.query(`create extension if not exists "pgcrypto";`);
    await c.query(`create extension if not exists "btree_gist";`);

    const settings = [
      ["phone","[PLACEHOLDER_PHONE]"],["whatsapp","[PLACEHOLDER_WHATSAPP]"],["email","[PLACEHOLDER_EMAIL]"],
      ["maps_link","[PLACEHOLDER_GOOGLE_MAPS_LINK]"],["address","Northern Bypass, Multan, Punjab, Pakistan"],
      ["announcement",""],["hotel_name","Multan Swiss Hotel"],["checkin_time","12:00 PM"],["checkout_time","11:00 AM"],
    ];
    for (const [k,v] of settings) {
      await c.query(`insert into site_settings (key, value) values ($1,$2) on conflict (key) do nothing`, [k,v]);
    }

    for (const r of ROOMS) {
      const [slug,name,tagline,desc,short,price,ad,ch,size,bed,amen,order,img] = r;
      const ex = await c.query(`select id from rooms where slug=$1`, [slug]);
      let id;
      if (!ex.rows.length) {
        const ins = await c.query(
          `insert into rooms (slug,name,tagline,description,short_description,price_pkr,capacity_adults,capacity_children,size_sqft,bed_type,amenities,sort_order) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) returning id`,
          [slug,name,tagline,desc,short,price,ad,ch,size,bed,amen,order]
        );
        id = ins.rows[0].id;
        await c.query(`insert into room_images (room_id, image_url, alt_text, sort_order) values ($1,$2,$3,0)`, [id, img, name]);
      }
    }

    const g = await c.query(`select count(*)::int as n from gallery`);
    if (g.rows[0].n === 0) {
      for (let i=0;i<GALLERY.length;i++) {
        await c.query(`insert into gallery (image_url, caption, alt_text, sort_order) values ($1,$2,$3,$4)`, [GALLERY[i][0], GALLERY[i][1], GALLERY[i][2], i]);
      }
    }

    // Anti-double-booking exclusion (local parity with Supabase migration)
    await c.query(`alter table bookings drop constraint if exists no_overlapping_bookings`);
    await c.query(`alter table bookings add constraint no_overlapping_bookings exclude using gist (room_id with =, daterange(check_in, check_out, '[)') with &&) where (status in ('pending','confirmed','checked_in'))`);

    const email = (process.env.ADMIN_EMAIL || "admin@multanswiss.hotel").toLowerCase();
    const pass = process.env.ADMIN_PASSWORD || "ChangeMe123!";
    const ex2 = await c.query(`select id from admin_users where email=$1`, [email]);
    if (!ex2.rows.length) {
      await c.query(`insert into admin_users (email, password_hash, totp_enabled) values ($1,$2,false)`, [email, hashPassword(pass)]);
      console.log(`ADMIN CREATED: ${email} / ${pass} — log in, then enable 2FA in Security tab.`);
    } else {
      console.log(`Admin exists: ${email}`);
    }
    console.log("SEED OK");
  } finally {
    c.release();
    await pool.end();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
