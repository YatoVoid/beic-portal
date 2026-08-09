import { redirect } from "next/navigation";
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
        <h1 className="font-display text-2xl font-extrabold tracking-tight">Students</h1>
        <p className="mt-1 text-sm text-ink-soft">
          Every student in the pipeline, with what still needs attention.
        </p>
        <div className="mt-6">
          <StudentDirectory students={students} />
        </div>
      </main>
    </>
  );
}
