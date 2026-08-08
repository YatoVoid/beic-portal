import { SiteHeader } from "@/components/SiteHeader";
import { StudentDirectory } from "@/components/StudentDirectory";
import { students } from "@/lib/data";

export default function AdminPage() {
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
