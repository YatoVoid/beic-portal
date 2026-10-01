import { eq } from "drizzle-orm";
import { readFile } from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { students } from "@/db/schema";
import { getCurrentUser } from "@/lib/server/auth";
import { AVATARS_DIR } from "@/lib/server/storage";

const AVATAR_PATH = (id: string) => path.join(AVATARS_DIR, "students", `${id}.png`);

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  }

  const { id } = await params;

  if (user.role !== "teacher") {
    const rows = await db.select({ userId: students.userId }).from(students).where(eq(students.id, id)).limit(1);
    if (rows[0]?.userId !== user.id) {
      return NextResponse.json({ error: "Not authorized" }, { status: 403 });
    }
  }

  try {
    const bytes = await readFile(AVATAR_PATH(id));
    return new NextResponse(new Uint8Array(bytes), {
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "private, max-age=31536000, immutable",
      },
    });
  } catch {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
}
