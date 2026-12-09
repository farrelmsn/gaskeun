"use client";

import React from "react";
import { useDashboard } from "@/context/DashboardContext";
import { SalesReportPage } from "@/components/features/sales-report";

export default function AgentReportsPage() {
  const {
    currentAgent,
    mitras,
    outlets,
    authUser,
  } = useDashboard();

  if (!currentAgent) {
    return (
      <div className="p-8 text-center text-sm text-slate-500">
        Memuat data agen...
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6">
      <SalesReportPage
        role="Agent"
        mitras={mitras}
        outlets={outlets}
        currentAgent={currentAgent}
        currentOutlet={null}
        generatedBy={authUser?.name || currentAgent.nama_agen}
      />
    </div>
  );
}
