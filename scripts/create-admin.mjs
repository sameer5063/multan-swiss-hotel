// Creates (or resets the password of) the first admin for PRODUCTION.
// Usage:
//   DATABASE_URL="postgresql://...supabase..." ADMIN_EMAIL="you@example.com" \\
//   ADMIN_PASSWORD="a-long-password-12+" node scripts/create-admin.mjs
// Nothing is written to any file; the password is stored only as a salted scrypt hash.
import pg from "pg";
import crypto from "crypto";

const url = process.env.DATABASE_URL;
const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
const pass = process.env.ADMIN_PASSWORD || "";

if (!url || !email || pass.length < 12) {
  console.error("Set DATABASE_URL, ADMIN_EMAIL and ADMIN_PASSWORD (at least 12 characters).");
  process.exit(1);
}

const u = new URL(url);
const isLocal = ["localhost", "127.0.0.1", "::1"].includes(u.hostname);
u.searchParams.delete("sslmode");
const pool = new pg.Pool({
  connectionString: u.toString(),
  ssl: isLocal ? undefined : { rejectUnauthorized: false },
});

const salt = crypto.randomBytes(16).toString("hex");
const hash = `${salt}:${crypto.scryptSync(pass, salt, 64).toString("hex")}`;

try {
  const r = await pool.query(
    `insert into admin_users (email, password_hash) values ($1, $2)
     on conflict (email) do update
       set password_hash = excluded.password_hash, failed_attempts = 0, locked_until = null, is_active = true
     returning (xmax = 0) as created`,
    [email, hash]
  );
  console.log(r.rows[0].created ? `Admin created: ${email}` : `Password reset for existing admin: ${email}`);
  console.log("Next: open /admin, log in, then Security tab -> turn on 2FA.");
} finally {
  await pool.end();
}
