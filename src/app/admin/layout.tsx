import { redirect } from "next/navigation";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { getPlatformAdmin } = await import("@/lib/mongodb/admin-helpers");
  const admin = await getPlatformAdmin();

  if (!admin) {
    redirect("/dashboard");
  }

  return <>{children}</>;
}
