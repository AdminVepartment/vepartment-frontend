import { redirect } from "next/navigation";
import { DashboardProvider } from "./dashboard-context";
import type { DashboardData } from "./dashboard-context";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // ── 1. Auth check — no session → sign in ──────────────────────────────────
  const { getAuthUser } = await import("@/lib/mongodb/auth-helpers");
  const authUser = await getAuthUser();

  if (!authUser) {
    redirect("/auth");
  }

  // ── 2. Load user + workspace from DB ──────────────────────────────────────
  // Every failure path signs the user out — never show fake/stale data.
  let data: DashboardData;

  try {
    const { connectDB } = await import("@/lib/mongodb/client");
    const { User, Workspace, Department, Domain, Agent } = await import("@/lib/mongodb/models");

    await connectDB();

    const dbUser = await User.findById(authUser.id).lean();

    // User deleted from DB but session still exists → sign out
    if (!dbUser) {
      redirect("/auth/signout");
    }

    // No workspace yet → admin panel (if platform admin) or onboarding
    if (!dbUser.workspace_id) {
      if (dbUser.is_platform_admin) redirect("/admin");
      redirect("/onboarding");
    }

    const workspace = await Workspace.findById(dbUser.workspace_id).lean();

    // Workspace deleted but user still references it → sign out
    if (!workspace) {
      redirect("/auth/signout");
    }

    const departments = await Department.find({ workspace_id: dbUser.workspace_id }).sort({ created_at: 1 }).lean();

    const deptIds = departments.map(d => d._id);
    const domains = deptIds.length > 0
      ? await Domain.find({ department_id: { $in: deptIds } }).sort({ created_at: 1 }).lean()
      : [];

    const domainIds = domains.map(d => d._id);
    const agents = domainIds.length > 0
      ? await Agent.find({ domain_id: { $in: domainIds } }).sort({ created_at: 1 }).lean()
      : [];

    data = {
      user: {
        id: dbUser._id.toString(),
        email: dbUser.email || "",
        fullName: dbUser.full_name || dbUser.email?.split("@")[0] || "User",
      },
      workspace: {
        id: workspace._id.toString(),
        name: workspace.name,
        slug: workspace.slug,
        logo_url: workspace.logo_url || null,
      },
      departments: departments.map(d => ({
        id: d._id.toString(),
        name: d.name,
        slug: d.slug,
        color: d.color || "#4F46E5",
        status: d.status || "active",
        agent_count: d.agent_count || 0,
      })),
      domains: domains.map(d => ({
        id: d._id.toString(),
        department_id: d.department_id.toString(),
        name: d.name,
        slug: d.slug,
        status: d.status || "active",
      })),
      agents: agents.map(a => ({
        id: a._id.toString(),
        domain_id: a.domain_id.toString(),
        name: a.name,
        code: a.code || "",
        layer: a.layer || "execution",
        description: a.description || "",
        status: a.status || "active",
        has_level: a.has_level || 1,
      })),
    };
  } catch {
    // DB connection failed, invalid ObjectId, or any other error → sign out
    redirect("/auth/signout");
  }

  return <DashboardProvider data={data}>{children}</DashboardProvider>;
}
