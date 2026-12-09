"use client";

import React from "react";
import { useDashboard } from "@/context/DashboardContext";
import { PertaminaAccountsSection } from "@/components/dashboard/pertamina/AccountsSection";

export default function PertaminaAccountsPage() {
  const {
    usersList,
    authUser,
    refreshDashboard,
  } = useDashboard();

  return (
    <PertaminaAccountsSection
      usersList={usersList}
      currentUserId={authUser?.id}
      onRefresh={refreshDashboard}
    />
  );
}
