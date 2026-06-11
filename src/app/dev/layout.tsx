import { redirect } from "next/navigation";
import { getAuthUser } from "@/lib/mongodb/auth-helpers";

export default async function DevLayout({ children }: { children: React.ReactNode }) {
  // Protect dev routes in production — require authentication
  if (process.env.NODE_ENV === "production") {
    const user = await getAuthUser();
    if (!user) redirect("/auth");
  }

  return <>{children}</>;
}
