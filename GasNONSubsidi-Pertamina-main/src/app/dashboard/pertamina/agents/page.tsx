"use client";

import React from "react";
import { useDashboard } from "@/context/DashboardContext";
import { AgentManager, type NetworkView } from "@/components/features/network-manager";
import { useRouter } from "next/navigation";

export default function PertaminaAgentsPage() {
  const { mitras, outlets, refreshDashboard } = useDashboard();
  const router = useRouter();
  const [view, setView] = React.useState<NetworkView>({ mode: "list" });

  const handleGoTo = (nav: "manage-agents" | "manage-outlets", nextView: NetworkView) => {
    if (nav === "manage-outlets") {
      router.push("/dashboard/pertamina/outlets");
    } else {
      setView(nextView);
    }
  };

  return (
    <div className="space-y-6">
      <AgentManager
        mitras={mitras}
        outlets={outlets}
        view={view}
        onViewChange={setView}
        onGoTo={handleGoTo}
        onRefresh={refreshDashboard}
      />
    </div>
  );
}
