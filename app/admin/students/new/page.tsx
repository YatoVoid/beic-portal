import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { StudentCreateForm } from "@/components/StudentCreateForm";
import { getCurrentUser } from "@/lib/server/auth";
import { getStudentFieldDefs } from "@/lib/server/student-fields";

export default async function NewStudentPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "teacher") redirect("/admin");

  const fields = getStudentFieldDefs();

  return (
    <>
      <SiteHeader backHref="/admin" backLabel="Students" />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
        <h1 className="font-display text-2xl font-extrabold tracking-tight">Add student</h1>
        <p className="mt-1 text-sm text-ink-soft">
          Identity fields are required. Everything else can be filled in later from the student&apos;s profile.
        </p>
        <div className="mt-6 rounded-xl border border-line bg-paper-raised p-5">
          <StudentCreateForm fields={fields} />
        </div>
      </main>
    </>
  );
}
