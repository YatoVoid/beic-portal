import { eq } from "drizzle-orm";
import { readFile } from "fs/promises";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { studentDocuments, students } from "@/db/schema";
import { getCurrentUser } from "@/lib/server/auth";
import { contentDisposition } from "@/lib/upload-name";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  }

  const { id } = await params;
  const rows = await db.select().from(studentDocuments).where(eq(studentDocuments.id, id)).limit(1);
  const doc = rows[0];
  if (!doc || !doc.storagePath || !doc.fileName) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 });
  }

  if (user.role !== "teacher") {
    const ownerRows = await db.select({ userId: students.userId }).from(students).where(eq(students.id, doc.studentId)).limit(1);
    if (ownerRows[0]?.userId !== user.id) {
      return NextResponse.json({ error: "Not authorized" }, { status: 403 });
    }
  }

  const bytes = await readFile(doc.storagePath);
  return new NextResponse(new Uint8Array(bytes), {
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Disposition": contentDisposition(doc.fileName),
    },
  });
}
