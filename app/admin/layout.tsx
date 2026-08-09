import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/server/auth";
import { SessionProvider } from "@/components/SessionContext";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return <SessionProvider user={user}>{children}</SessionProvider>;
}
