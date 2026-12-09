"use client";

import React from "react";
import { useDashboard } from "@/context/DashboardContext";
import { ProfileSettingsPage } from "@/components/features/profile-settings";

export default function DashboardSettingsPage() {
  const {
    authUser,
    activeRole,
    currentAgent,
    currentOutlet,
    refreshDashboard,
  } = useDashboard();

  const roleMapped =
    activeRole === "agen"
      ? "agen"
      : activeRole === "outlet"
      ? "outlet"
      : activeRole === "pertamina"
      ? "stakeholder"
      : "customer";

  const userProp = authUser
    ? {
        id: authUser.id,
        email: authUser.email,
        name: authUser.name,
        dbRole: authUser.dbRole || "",
        phone: authUser.phone || (authUser as any).no_telepon || "",
      }
    : null;

  return (
    <ProfileSettingsPage
      role={roleMapped}
      currentUser={userProp}
      activeAgent={currentAgent}
      activeOutlet={currentOutlet}
      onRefreshData={refreshDashboard}
    />
  );
}
