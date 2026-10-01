import "dotenv/config";
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import postgres from "postgres";

const [email, ...nameParts] = process.argv.slice(2);
const fullName = nameParts.join(" ").trim();
if (!email || !fullName) {
  console.error("usage: node db/set-teacher.mjs <email> <full name>");
  console.error("Creates the teacher, or resets an existing account's password and signs it out everywhere.");
  console.error("Set NEW_PASSWORD to choose the password; otherwise one is generated.");
  process.exit(1);
}
if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is not set");
  process.exit(1);
}

const password = process.env.NEW_PASSWORD || randomBytes(12).toString("base64url");
if (password.length < 8) {
  console.error("NEW_PASSWORD must be at least 8 characters");
  process.exit(1);
}
const hash = await bcrypt.hash(password, 10);
const sql = postgres(process.env.DATABASE_URL, { max: 1, connect_timeout: 10, onnotice: () => {} });

try {
  await sql.begin(async (tx) => {
    const [user] = await tx`
      insert into users (email, password_hash, role, full_name)
      values (${email.trim().toLowerCase()}, ${hash}, 'teacher', ${fullName})
      on conflict (email) do update set password_hash = excluded.password_hash
      returning id, role`;
    if (user.role !== "teacher") throw new Error(`${email} exists as a ${user.role}, not a teacher`);
    await tx`delete from sessions where user_id = ${user.id}`;
  });
  console.log(process.env.NEW_PASSWORD ? `${email}: password updated` : `${email}\npassword: ${password}`);
} catch (err) {
  console.error("failed:", err.message);
  process.exitCode = 1;
} finally {
  await sql.end({ timeout: 5 });
}
