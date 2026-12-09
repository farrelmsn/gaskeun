"use client";

import React from "react";
import { useDashboard } from "@/context/DashboardContext";
import { SalesReportPage } from "@/components/features/sales-report";

export default function OutletReportsPage() {
  const {
    currentOutlet,
    currentAgent,
    mitras,
    outlets,
    authUser,
  } = useDashboard();

  return (
    <div className="space-y-6">
      <SalesReportPage
        role="Outlet"
        mitras={mitras}
        outlets={outlets}
        currentAgent={currentAgent}
        currentOutlet={currentOutlet}
        generatedBy={authUser?.name || currentOutlet?.nama_outlet || "Pangkalan"}
      />
    </div>
  );
}
