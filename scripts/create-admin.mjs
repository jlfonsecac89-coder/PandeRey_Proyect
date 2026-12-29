import bcrypt from "bcryptjs";
import pg from "pg";

const { Pool } = pg;

const username = process.argv[2]?.trim().toLowerCase();
const password = process.argv[3];
const fullName = process.argv[4]?.trim() || "Administrador Pan de Rey";

if (!username || !password) {
  console.error('Uso: node --env-file="..." scripts/create-admin.mjs <usuario> "<contraseña>"');
  process.exit(1);
}

if (password.length < 10 || !/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) {
  console.error("La contraseña debe tener al menos 10 caracteres, incluyendo letras y números.");
  process.exit(1);
}

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error("ERROR: Falta DATABASE_URL.");
  process.exit(1);
}

const pool = new Pool({
  connectionString: databaseUrl,
  ssl: databaseUrl.includes("localhost") ? false : { rejectUnauthorized: false },
});

try {
  const email = username.includes("@") ? username : `${username}@staff.panderey.internal`;
  const hash = await bcrypt.hash(password, 12);

  const { rows } = await pool.query(
    `INSERT INTO auth.users (email, encrypted_password, raw_user_meta_data, email_confirmed_at)
     VALUES ($1, $2, $3::jsonb, now())
     ON CONFLICT (email) DO UPDATE SET
       encrypted_password = EXCLUDED.encrypted_password,
       email_confirmed_at = COALESCE(auth.users.email_confirmed_at, now()),
       updated_at = now()
     RETURNING id`,
    [email, hash, JSON.stringify({ full_name: fullName })]
  );

  await pool.query(
    `UPDATE public.profiles
     SET role = 'admin', is_active = true, must_change_password = false, full_name = $2
     WHERE id = $1`,
    [rows[0].id, fullName]
  );

  console.log(`Admin listo: usuario="${username.split("@")[0]}" (${email})`);
} finally {
  await pool.end();
}
