"use client";

import React from "react";
import { useDashboard } from "@/context/DashboardContext";
import { SalesReportPage } from "@/components/features/sales-report";

export default function PertaminaSalesReportPage() {
  const { mitras, outlets, currentAgent, currentOutlet, authUser } = useDashboard();

  return (
    <div className="space-y-6">
      <SalesReportPage
        role="Pertamina"
        mitras={mitras}
        outlets={outlets}
        currentAgent={currentAgent}
        currentOutlet={currentOutlet}
        generatedBy={authUser?.name || "Command Center Pertamina"}
      />
    </div>
  );
}
