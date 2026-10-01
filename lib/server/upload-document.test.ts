import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  user: null as { id: string; role: "teacher" | "student" } | null,
  ownerUserId: "u-student" as string | null,
  docRows: [] as { storagePath: string | null }[],
  written: [] as string[],
  unlinked: [] as string[],
  updates: [] as Record<string, unknown>[],
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("fs/promises", () => ({
  mkdir: vi.fn(),
  rm: vi.fn(),
  writeFile: async (p: string) => {
    state.written.push(p);
  },
  unlink: async (p: string) => {
    state.unlinked.push(p);
  },
}));
vi.mock("./auth", () => ({
  getCurrentUser: async () => state.user,
  createSession: vi.fn(),
  destroySession: vi.fn(),
  hashPassword: vi.fn(),
  verifyPassword: vi.fn(),
}));
vi.mock("@/db", async () => {
  const { getTableName } = await import("drizzle-orm");
  const thenable = (result: () => unknown) => {
    const c: Record<string, unknown> = {};
    for (const m of ["from", "where", "limit"]) c[m] = () => c;
    c.then = (resolve: (v: unknown) => void) => resolve(result());
    return c;
  };
  return {
    db: {
      select: () => {
        let table = "";
        const c = thenable(() => (table === "students" ? [{ userId: state.ownerUserId }] : state.docRows));
        c.from = (t: Parameters<typeof getTableName>[0]) => {
          table = getTableName(t);
          return c;
        };
        return c;
      },
      update: () => ({
        set: (values: Record<string, unknown>) => {
          state.updates.push(values);
          return thenable(() => undefined);
        },
      }),
    },
  };
});

import { uploadStudentDocument } from "./actions";

const STUDENT_ID = "11111111-1111-1111-1111-111111111111";
const DOC_ID = "22222222-2222-2222-2222-222222222222";

function upload(fields: { studentId?: string; documentId?: string; name?: string }) {
  const f = new FormData();
  f.set("studentId", fields.studentId ?? STUDENT_ID);
  f.set("documentId", fields.documentId ?? DOC_ID);
  f.set("file", new File(["x"], fields.name ?? "passport.pdf"));
  return uploadStudentDocument(f);
}

beforeEach(() => {
  state.user = { id: "u-student", role: "student" };
  state.ownerUserId = "u-student";
  state.docRows = [{ storagePath: null }];
  state.written = [];
  state.unlinked = [];
  state.updates = [];
});

describe("uploadStudentDocument", () => {
  it("stores the file inside the student's folder", async () => {
    await upload({});
    expect(state.written).toHaveLength(1);
    expect(state.written[0]).toMatch(new RegExp(`storage/documents/${STUDENT_ID}/${DOC_ID}-passport\\.pdf$`));
    expect(state.updates[0]).toMatchObject({ status: "uploaded", fileName: "passport.pdf" });
  });

  it("keeps a file name with folders in it inside the student's folder", async () => {
    await upload({ name: "../../../../app/server.js" });
    expect(state.written[0]).toMatch(new RegExp(`storage/documents/${STUDENT_ID}/${DOC_ID}-server\\.js$`));
  });

  it.each([
    ["documentId", { documentId: "../../../../app/x" }],
    ["studentId", { studentId: "../../app" }],
  ])("refuses a %s that isn't a uuid before writing anything", async (_field, fields) => {
    await expect(upload(fields)).rejects.toThrow("Document not found");
    expect(state.written).toEqual([]);
  });

  it("refuses a document that belongs to a different student", async () => {
    state.docRows = [];
    await expect(upload({})).rejects.toThrow("Document not found");
    expect(state.written).toEqual([]);
    expect(state.updates).toEqual([]);
  });

  it("refuses another student's upload", async () => {
    state.ownerUserId = "someone-else";
    await expect(upload({})).rejects.toThrow("Not authorized");
    expect(state.written).toEqual([]);
  });

  it("removes the previous file when a document is replaced under a new name", async () => {
    state.docRows = [{ storagePath: `/old/${DOC_ID}-old.pdf` }];
    await upload({});
    expect(state.unlinked).toEqual([`/old/${DOC_ID}-old.pdf`]);
  });
});
