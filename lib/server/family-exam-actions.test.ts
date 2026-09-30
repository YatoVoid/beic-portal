import { PgDialect } from "drizzle-orm/pg-core";
import { beforeEach, describe, expect, it, vi } from "vitest";


const state = vi.hoisted(() => ({
  user: null as { id: string; role: "teacher" | "student" } | null,
  selectRows: [] as unknown[],
  writes: [] as { op: string; payload?: unknown }[],
  wheres: [] as unknown[],
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("./auth", () => ({
  getCurrentUser: async () => state.user,
  createSession: vi.fn(),
  destroySession: vi.fn(),
  hashPassword: vi.fn(),
  verifyPassword: vi.fn(),
}));
vi.mock("@/db", () => {
  const chain = (result: unknown, write?: { op: string }) => {
    const c: unknown = new Proxy(() => {}, {
      get(_t, prop) {
        if (prop === "then") return (resolve: (v: unknown) => void) => resolve(result);
        return (...args: unknown[]) => {
          if (prop === "where") state.wheres.push(args[0]);
          if (write && (prop === "values" || prop === "set")) state.writes.push({ op: write.op, payload: args[0] });
          return c;
        };
      },
    });
    return c;
  };
  return {
    db: {
      select: () => chain(state.selectRows),
      insert: () => chain(undefined, { op: "insert" }),
      update: () => chain(undefined, { op: "update" }),
      delete: () => {
        state.writes.push({ op: "delete" });
        return chain(undefined);
      },
    },
  };
});

import {
  addExam,
  addSchool,
  addSibling,
  deleteActivity,
  deleteExam,
  deleteSchool,
  deleteSibling,
  updateActivityField,
  updateCommonAppField,
  updateExamField,
  updateSchoolField,
  updateSiblingField,
} from "./actions";

const STUDENT_ID = "11111111-1111-1111-1111-111111111111";

function form(values: Record<string, string>) {
  const f = new FormData();
  for (const [k, v] of Object.entries(values)) f.set(k, v);
  return f;
}

beforeEach(() => {
  state.user = { id: "u1", role: "teacher" };
  state.selectRows = [];
  state.writes = [];
  state.wheres = [];
});

describe("student role is rejected everywhere", () => {
  beforeEach(() => {
    state.user = { id: "u2", role: "student" };
  });

  const attempts: [string, () => Promise<unknown>][] = [
    ["addSibling", () => addSibling(STUDENT_ID, form({ firstName: "A", surname: "B" }))],
    ["updateSiblingField", () => updateSiblingField(STUDENT_ID, "s1", "school", "X")],
    ["deleteSibling", () => deleteSibling(STUDENT_ID, "s1")],
    ["addExam", () => addExam(STUDENT_ID, form({ kind: "SAT", score: "1200" }))],
    ["updateExamField", () => updateExamField(STUDENT_ID, "e1", "score", "1200")],
    ["deleteExam", () => deleteExam(STUDENT_ID, "e1")],
    ["addSchool", () => addSchool(STUDENT_ID, form({ schoolName: "X", fromDate: "2020-09-01", toDate: "2027-06-01" }))],
    ["updateSchoolField", () => updateSchoolField(STUDENT_ID, "sc1", "subjects", "Maths")],
    ["deleteSchool", () => deleteSchool(STUDENT_ID, "sc1")],
    ["updateCommonAppField motherEmail", () => updateCommonAppField(STUDENT_ID, "motherEmail", "a@b.co")],
    ["updateCommonAppField parentsMaritalStatus", () => updateCommonAppField(STUDENT_ID, "parentsMaritalStatus", "Divorced")],
  ];

  it.each(attempts)("%s throws and writes nothing", async (_name, run) => {
    await expect(run()).rejects.toThrow();
    expect(state.writes).toEqual([]);
  });
});

describe("signed out", () => {
  it("cannot add a sibling", async () => {
    state.user = null;
    await expect(addSibling(STUDENT_ID, form({ firstName: "A", surname: "B" }))).rejects.toThrow("Not signed in");
  });
});

describe("teacher: parents", () => {
  it("saves a parent field", async () => {
    expect(await updateCommonAppField(STUDENT_ID, "fatherOccupation", "  Engineer ")).toEqual({ error: null });
    expect(state.writes).toEqual([{ op: "update", payload: { fatherOccupation: "Engineer" } }]);
  });

  it("returns an error for a malformed email without writing", async () => {
    const r = await updateCommonAppField(STUDENT_ID, "motherEmail", "nope");
    expect(r.error).toBeTruthy();
    expect(state.writes).toEqual([]);
  });

  it("rejects fields outside the allowlist", async () => {
    await expect(updateCommonAppField(STUDENT_ID, "studentId", "x")).rejects.toThrow();
  });
});

describe("teacher: siblings", () => {
  it("adds a valid sibling after the current last one", async () => {
    state.selectRows = [{ max: 2 }];
    expect(await addSibling(STUDENT_ID, form({ firstName: "Aysel", surname: "Muradli", dob: "2012-03-04" }))).toEqual({ error: null });
    expect(state.writes).toHaveLength(1);
    expect(state.writes[0].payload).toMatchObject({ studentId: STUDENT_ID, sortOrder: 3, firstName: "Aysel" });
  });

  it("does not write when validation fails", async () => {
    const r = await addSibling(STUDENT_ID, form({ firstName: "", surname: "Muradli" }));
    expect(r.error).toMatch(/First name/);
    expect(state.writes).toEqual([]);
  });

  it("does not write on a bad field update", async () => {
    const r = await updateSiblingField(STUDENT_ID, "s1", "dob", "yesterday");
    expect(r.error).toBeTruthy();
    expect(state.writes).toEqual([]);
  });

  it("only touches the named column on update", async () => {
    await updateSiblingField(STUDENT_ID, "s1", "school", "School 5");
    expect(state.writes).toEqual([{ op: "update", payload: { school: "School 5" } }]);
  });
});

describe("teacher: exams", () => {
  it("adds an IELTS record with detail", async () => {
    const r = await addExam(
      STUDENT_ID,
      form({ kind: "IELTS", score: "7.5", listening: "8", reading: "8", writing: "7", speaking: "7", date: "2026-01-10" })
    );
    expect(r).toEqual({ error: null });
    expect(state.writes[0].payload).toMatchObject({ kind: "IELTS", score: "7.5", detail: { overall: 7.5, writing: 7 } });
  });

  it("rejects an out-of-range SAT score without writing", async () => {
    const r = await addExam(STUDENT_ID, form({ kind: "SAT", score: "1700" }));
    expect(r.error).toBeTruthy();
    expect(state.writes).toEqual([]);
  });

  it("returns not found when the exam belongs to another student", async () => {
    state.selectRows = [];
    expect(await updateExamField(STUDENT_ID, "e-other", "score", "1200")).toEqual({ error: "Exam record not found" });
    expect(state.writes).toEqual([]);
  });

  it("re-validates the whole record on edit", async () => {
    state.selectRows = [{ kind: "SAT", label: "SAT", date: "2026-05-02", score: "1500", detail: null }];
    expect((await updateExamField(STUDENT_ID, "e1", "score", "9999")).error).toBeTruthy();
    expect(state.writes).toEqual([]);
    expect(await updateExamField(STUDENT_ID, "e1", "score", "1550")).toEqual({ error: null });
    expect(state.writes[0].payload).toMatchObject({ kind: "SAT", score: "1550" });
  });
});

describe("teacher: schools", () => {
  const sqlOf = (where: unknown) => new PgDialect().sqlToQuery(where as Parameters<PgDialect["sqlToQuery"]>[0]);
  const row = {
    schoolName: "European Azerbaijan School",
    cityCountry: "Baku",
    curriculum: "IGCSE",
    fromDate: "2021-09-01",
    toDate: "2027-06-01",
    subjects: ["Mathematics"],
  };

  it("adds a school with parsed subjects after the current last one", async () => {
    state.selectRows = [{ max: 0 }];
    const r = await addSchool(
      STUDENT_ID,
      form({ ...row, subjects: "Mathematics, Science, Geography", toDate: "2026-06-01" })
    );
    expect(r).toEqual({ error: null });
    expect(state.writes[0].payload).toMatchObject({
      studentId: STUDENT_ID,
      sortOrder: 1,
      subjects: ["Mathematics", "Science", "Geography"],
    });
  });

  it("does not write an inverted date range", async () => {
    const r = await addSchool(STUDENT_ID, form({ ...row, subjects: "", fromDate: "2022-01-01", toDate: "2021-01-01" }));
    expect(r.error).toBeTruthy();
    expect(state.writes).toEqual([]);
  });

  it("returns not found for another student's school and scopes the lookup", async () => {
    state.selectRows = [];
    expect(await updateSchoolField(STUDENT_ID, "sc-other", "schoolName", "X")).toEqual({ error: "School record not found" });
    expect(sqlOf(state.wheres.at(-1)).params).toEqual(["sc-other", STUDENT_ID]);
    expect(state.writes).toEqual([]);
  });

  it("saves an edit after re-validating the whole record", async () => {
    state.selectRows = [row];
    expect(await updateSchoolField(STUDENT_ID, "sc1", "subjects", "Mathematics, Physics")).toEqual({ error: null });
    expect(state.writes[0].payload).toMatchObject({ subjects: ["Mathematics", "Physics"], schoolName: row.schoolName });
  });
});

describe("activities are scoped to the student in the URL", () => {
  const sqlOf = (where: unknown) => new PgDialect().sqlToQuery(where as Parameters<PgDialect["sqlToQuery"]>[0]);

  it("student cannot edit an activity through their own student id if it belongs to someone else", async () => {
    state.user = { id: "u2", role: "student" };
    state.selectRows = [{ userId: "u2" }];
    await updateActivityField(STUDENT_ID, "act-of-someone-else", "position", "Hacked");
    const { sql, params } = sqlOf(state.wheres.at(-1));
    expect(sql).toMatch(/"activities"\."id" = \$1 and "activities"\."student_id" = \$2/);
    expect(params).toEqual(["act-of-someone-else", STUDENT_ID]);
  });

  it("delete is scoped the same way", async () => {
    state.user = { id: "u2", role: "student" };
    state.selectRows = [{ userId: "u2" }];
    await deleteActivity(STUDENT_ID, "act-of-someone-else");
    expect(sqlOf(state.wheres.at(-1)).params).toEqual(["act-of-someone-else", STUDENT_ID]);
  });

  it("student cannot touch another student's record at all", async () => {
    state.user = { id: "u2", role: "student" };
    state.selectRows = [{ userId: "someone-else" }];
    await expect(updateActivityField(STUDENT_ID, "a1", "position", "x")).rejects.toThrow("Not authorized");
    expect(state.writes).toEqual([]);
  });
});
