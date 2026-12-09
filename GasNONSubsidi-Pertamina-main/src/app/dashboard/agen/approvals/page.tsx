"use client";

import React from "react";
import { useDashboard } from "@/context/DashboardContext";
import { AgentDashboardContent } from "@/components/dashboard/agent-dashboard-content";

export default function AgentApprovalsPage() {
  const {
    setCurrentNav,
    currentAgent,
    outlets,
    gasEntities,
    allTickets,
    refreshDashboard,
  } = useDashboard();

  if (!currentAgent) {
    return (
      <div className="p-8 text-center text-sm text-slate-500">
        Memuat data antrean approval...
      </div>
    );
  }

  return (
    <AgentDashboardContent
      currentNav="approvals"
      setCurrentNav={setCurrentNav}
      agent={currentAgent}
      allOutlets={outlets}
      gasEntities={gasEntities}
      allTickets={allTickets}
      onRefresh={refreshDashboard}
    />
  );
}
