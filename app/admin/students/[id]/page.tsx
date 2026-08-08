import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { ProfileHeader } from "@/components/ProfileHeader";
import { StudentTabs } from "@/components/StudentTabs";
import { getStudent } from "@/lib/data";

export default async function StudentPage({ params }: PageProps<"/admin/students/[id]">) {
  const { id } = await params;
  const student = getStudent(id);

  if (!student) notFound();

  return (
    <>
      <SiteHeader backHref="/admin" backLabel="Students" />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
        <ProfileHeader student={student} />
        <StudentTabs student={student} />
      </main>
    </>
  );
}
