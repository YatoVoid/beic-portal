import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  user: null as { id: string; role: "teacher" | "student" } | null,
  student: null as { fullName: string; userId: string | null } | null,
  deletes: [] as string[],
  rmCalls: [] as string[],
  redirectedTo: null as string | null,
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    state.redirectedTo = to;
  },
}));
vi.mock("fs/promises", () => ({
  mkdir: vi.fn(),
  writeFile: vi.fn(),
  unlink: vi.fn(),
  rm: async (p: string) => {
    state.rmCalls.push(p);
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
  const thenable = (result: unknown) => {
    const c: Record<string, unknown> = {};
    for (const m of ["from", "where", "limit"]) c[m] = () => c;
    c.then = (resolve: (v: unknown) => void) => resolve(result);
    return c;
  };
  const tx = {
    select: () => thenable(state.student ? [state.student] : []),
    delete: (table: Parameters<typeof getTableName>[0]) => {
      state.deletes.push(getTableName(table));
      return thenable(undefined);
    },
  };
  return { db: { transaction: async (fn: (t: typeof tx) => unknown) => fn(tx) } };
});

import { deleteStudent } from "./actions";

const STUDENT_ID = "11111111-1111-1111-1111-111111111111";

beforeEach(() => {
  state.user = { id: "t1", role: "teacher" };
  state.student = { fullName: "Nihat Muradli", userId: "u-student" };
  state.deletes = [];
  state.rmCalls = [];
  state.redirectedTo = null;
});

describe("deleteStudent", () => {
  it("rejects a student account and touches nothing", async () => {
    state.user = { id: "u-student", role: "student" };
    await expect(deleteStudent(STUDENT_ID)).rejects.toThrow("Only a teacher");
    expect(state.deletes).toEqual([]);
    expect(state.rmCalls).toEqual([]);
  });

  it("rejects when signed out", async () => {
    state.user = null;
    await expect(deleteStudent(STUDENT_ID)).rejects.toThrow("Not signed in");
  });

  it("deletes the student, their login, and their files, then goes back to the list", async () => {
    await deleteStudent(STUDENT_ID);
    expect(state.deletes).toEqual(["students", "users"]);
    expect(state.rmCalls).toHaveLength(2);
    expect(state.rmCalls[0]).toMatch(new RegExp(`storage/documents/${STUDENT_ID}$`));
    expect(state.rmCalls[1]).toMatch(new RegExp(`storage/avatars/students/${STUDENT_ID}\\.png$`));
    expect(state.redirectedTo).toBe("/admin");
  });

  it("skips the user delete when the student has no login", async () => {
    state.student = { fullName: "No Login", userId: null };
    await deleteStudent(STUDENT_ID);
    expect(state.deletes).toEqual(["students"]);
  });

  it("returns an error for a missing student without removing files", async () => {
    state.student = null;
    expect(await deleteStudent(STUDENT_ID)).toEqual({ error: "Student not found." });
    expect(state.rmCalls).toEqual([]);
    expect(state.redirectedTo).toBeNull();
  });

  it("refuses an id that isn't a uuid, so it can't reach outside the storage folder", async () => {
    expect(await deleteStudent("../../etc")).toEqual({ error: "Student not found." });
    expect(state.deletes).toEqual([]);
    expect(state.rmCalls).toEqual([]);
  });
});
