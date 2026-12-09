"use client";

import React from "react";
import { useDashboard } from "@/context/DashboardContext";
import { PertaminaAuditSection } from "@/components/dashboard/pertamina/AuditSection";

export default function PertaminaAuditPage() {
  const {
    mitras,
    outlets,
    searchQuery,
  } = useDashboard();

  return (
    <PertaminaAuditSection
      mitras={mitras}
      outlets={outlets}
      searchQuery={searchQuery}
    />
  );
}
