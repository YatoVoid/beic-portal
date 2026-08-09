import { redirect } from "next/navigation";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { StudentDirectory } from "@/components/StudentDirectory";
import { getCurrentUser } from "@/lib/server/auth";
import { getStudentIdForUser, listStudents } from "@/lib/server/data";

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  if (user.role === "student") {
    const studentId = await getStudentIdForUser(user.id);
    if (studentId) redirect(`/admin/students/${studentId}`);
    return (
      <>
        <SiteHeader />
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
          <p className="text-sm text-ink-soft">No student profile is linked to your account yet.</p>
        </main>
      </>
    );
  }

  const students = await listStudents();

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-extrabold tracking-tight">Students</h1>
            <p className="mt-1 text-sm text-ink-soft">
              Every student in the pipeline, with what still needs attention.
            </p>
          </div>
          <Link
            href="/admin/students/new"
            className="shrink-0 rounded-md bg-green px-4 py-2 text-sm font-semibold text-ink hover:bg-green-deep"
          >
            Add student
          </Link>
        </div>
        <div className="mt-6">
          <StudentDirectory students={students} />
        </div>
      </main>
    </>
  );
}
