import "server-only";
import { cookies } from "next/headers";
import { randomBytes } from "crypto";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { sessions, users, students } from "@/db/schema";

const COOKIE_NAME = process.env.SESSION_COOKIE_NAME ?? "beic_session";
const SESSION_DAYS = 30;

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);

  await db.insert(sessions).values({ token, userId, expiresAt });

  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (token) {
    await db.delete(sessions).where(eq(sessions.token, token));
  }
  cookieStore.delete(COOKIE_NAME);
}

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;

  const rows = await db
    .select({
      id: users.id,
      email: users.email,
      role: users.role,
      fullName: users.fullName,
      avatarUpdatedAt: users.avatarUpdatedAt,
      expiresAt: sessions.expiresAt,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(eq(sessions.token, token))
    .limit(1);

  const row = rows[0];
  if (!row) return null;
  if (row.expiresAt.getTime() < Date.now()) {
    await db.delete(sessions).where(eq(sessions.token, token));
    return null;
  }

  if (row.role === "student") {
    const studentRows = await db
      .select({ id: students.id, avatarUpdatedAt: students.avatarUpdatedAt })
      .from(students)
      .where(eq(students.userId, row.id))
      .limit(1);
    const student = studentRows[0];
    return {
      id: row.id,
      email: row.email,
      role: row.role,
      fullName: row.fullName,
      studentId: student?.id ?? null,
      avatarUrl: student?.avatarUpdatedAt ? `/api/avatars/student/${student.id}?v=${student.avatarUpdatedAt.getTime()}` : null,
    };
  }

  return {
    id: row.id,
    email: row.email,
    role: row.role,
    fullName: row.fullName,
    studentId: null,
    avatarUrl: row.avatarUpdatedAt ? `/api/avatars/user/${row.id}?v=${row.avatarUpdatedAt.getTime()}` : null,
  };
}
