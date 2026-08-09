import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/server/auth";
import { LoginForm } from "@/components/LoginForm";
import { Logo } from "@/components/Logo";

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect("/admin");

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-8 bg-paper px-4">
      <Logo className="h-8 w-auto text-ink" />
      <div className="w-full max-w-sm rounded-xl border border-line bg-paper-raised p-6">
        <h1 className="font-display text-lg font-bold">Sign in</h1>
        <p className="mt-1 text-sm text-ink-soft">Use the email and password your counselor gave you.</p>
        <LoginForm />
      </div>
    </main>
  );
}
