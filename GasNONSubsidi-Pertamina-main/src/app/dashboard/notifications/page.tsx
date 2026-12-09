"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { useDashboard } from "@/context/DashboardContext";
import { NotificationsPage } from "@/components/features/notification-center";

export default function DashboardNotificationsPage() {
  const router = useRouter();
  const {
    authUser,
    activeRole,
    currentAgent,
    currentOutlet,
    setCurrentNav,
  } = useDashboard();

  const roleMapped: "Pertamina" | "Agent" | "Outlet" | "Konsumen" =
    activeRole === "agen"
      ? "Agent"
      : activeRole === "outlet"
      ? "Outlet"
      : activeRole === "pertamina"
      ? "Pertamina"
      : "Konsumen";

  const entityId =
    activeRole === "agen"
      ? currentAgent?.mitra_id
      : activeRole === "outlet"
      ? currentOutlet?.outlet_id
      : authUser?.id;

  const handleNavigate = (nav: string) => {
    setCurrentNav(nav);
    if (activeRole) {
      router.push(`/dashboard/${activeRole}?tab=${nav}`);
    }
  };

  return (
    <NotificationsPage
      role={roleMapped}
      entityId={entityId}
      userId={authUser?.id}
      onNavigate={handleNavigate}
    />
  );
}
