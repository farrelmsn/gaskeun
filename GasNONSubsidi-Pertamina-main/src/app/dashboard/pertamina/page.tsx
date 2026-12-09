"use client";

import React from "react";
import { useDashboard } from "@/context/DashboardContext";
import { PertaminaOverviewSection } from "@/components/dashboard/pertamina/OverviewSection";

export default function PertaminaDashboardPage() {
  const {
    mitras,
    outlets,
  } = useDashboard();

  return (
    <PertaminaOverviewSection
      mitras={mitras}
      outlets={outlets}
    />
  );
}
