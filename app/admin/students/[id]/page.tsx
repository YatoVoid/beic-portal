import { notFound, redirect } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { ProfileHeader } from "@/components/ProfileHeader";
import { StudentTabs } from "@/components/StudentTabs";
import { DeleteStudentSection } from "@/components/DeleteStudentSection";
import { getCurrentUser } from "@/lib/server/auth";
import { getStudent, getStudentIdForUser } from "@/lib/server/data";
import { getActivityFieldDefs, getUniversityFieldDefs, getDocumentFieldDefs } from "@/lib/server/student-fields";

export default async function StudentPage({ params }: PageProps<"/admin/students/[id]">) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  if (user.role === "student") {
    const ownStudentId = await getStudentIdForUser(user.id);
    if (ownStudentId !== id) notFound();
  }

  const student = await getStudent(id);
  if (!student) notFound();

  const activityFields = getActivityFieldDefs();
  const universityFields = getUniversityFieldDefs();
  const documentFields = getDocumentFieldDefs();

  return (
    <>
      <SiteHeader backHref="/admin" backLabel="Students" />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
        <ProfileHeader student={student} />
        <StudentTabs
          student={student}
          activityFields={activityFields}
          universityFields={universityFields}
          documentFields={documentFields}
        />
        <DeleteStudentSection studentId={student.id} fullName={student.fullName} />
      </main>
    </>
  );
}
