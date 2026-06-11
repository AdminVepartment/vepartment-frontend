"use client";

import { useEffect, useRef } from "react";
import { useDashboard } from "@/app/dashboard/dashboard-context";
import { useActivity } from "@/lib/activity-store";
import { useNotifications } from "@/lib/notification-store";

/**
 * Seeds activity feed and notifications from real dashboard data.
 * Runs once — checks if data already exists (from Supabase or localStorage)
 * before seeding. Writes to API which persists to Supabase.
 */
export function DashboardDataSeeder() {
  const { user, workspace, departments, domains } = useDashboard();
  const { entries, loading: actLoading, log, clear } = useActivity();
  const { notifications, loading: notifLoading, add, clear: notifClear } = useNotifications();
  const seeded = useRef(false);

  useEffect(() => {
    // Wait for stores to finish loading from API/localStorage
    if (actLoading || notifLoading) return;
    if (seeded.current) return;

    // Check if this user's data was already seeded
    const seededKey = `vepartment-seeded-${user.id}`;
    const lastUser = localStorage.getItem("vepartment-last-user");

    // Different user — wipe everything and re-seed
    if (lastUser !== user.id) {
      clear();
      notifClear();
      localStorage.removeItem("vepartment-activity");
      localStorage.removeItem("vepartment-notifications");
      if (lastUser) localStorage.removeItem(`vepartment-seeded-${lastUser}`);
      localStorage.removeItem(seededKey);
      localStorage.setItem("vepartment-last-user", user.id);
    }

    if (localStorage.getItem(seededKey)) {
      seeded.current = true;
      return;
    }

    seeded.current = true;

    // ── Seed activity from real data ─────────────────────────────────
    log({
      icon: "account",
      title: `${user.fullName} created an account`,
      dept: "System",
      context: user.email,
    });

    if (workspace) {
      log({
        icon: "workspace",
        title: `${workspace.name} workspace created`,
        dept: "System",
        context: `Slug: ${workspace.slug}`,
      });
    }

    const activeDepts = departments.filter(d => d.status === "active");
    activeDepts.forEach(dept => {
      log({
        icon: "department",
        title: `${dept.name} department activated`,
        dept: dept.name,
        context: "Virtual department created",
      });

      const deptDomains = domains.filter(d => d.department_id === dept.id);
      deptDomains.forEach(dom => {
        log({
          icon: "domain",
          title: `${dom.name} domain added`,
          dept: dept.name,
          context: `Domain activated in ${dept.name}`,
        });
      });
    });

    // ── Seed notifications from real data ────────────────────────────
    add({
      category: "system",
      priority: "success",
      title: "Welcome to Vepartment",
      body: `${workspace?.name || "Your workspace"} is ready. Start by exploring your departments.`,
    });

    activeDepts.forEach(dept => {
      add({
        category: "system",
        priority: "success",
        title: `${dept.name} department active`,
        body: `${dept.name} is operational and ready for domain configuration.`,
        dept: dept.name,
      });

      const deptDomains = domains.filter(d => d.department_id === dept.id && d.status === "active");
      deptDomains.forEach(dom => {
        add({
          category: "agent",
          priority: "info",
          title: `${dom.name} domain configured`,
          body: `${dom.name} is active in ${dept.name}. Agents are ready for deployment.`,
          dept: dept.name,
          domain: dom.name,
        });
      });
    });

    if (activeDepts.length > 0) {
      add({
        category: "workflow",
        priority: "info",
        title: "Workflows available",
        body: `${activeDepts.length} department${activeDepts.length > 1 ? "s" : ""} ready for workflow configuration.`,
      });
    }

    // Mark this user as seeded
    localStorage.setItem(seededKey, "1");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.id, actLoading, notifLoading]);

  return null;
}
