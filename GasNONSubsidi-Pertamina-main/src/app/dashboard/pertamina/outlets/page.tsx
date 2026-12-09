"use client";

import React from "react";
import { useDashboard } from "@/context/DashboardContext";
import { OutletManager, type NetworkView } from "@/components/features/network-manager";
import { useRouter } from "next/navigation";

export default function PertaminaOutletsPage() {
  const { mitras, outlets, refreshDashboard } = useDashboard();
  const router = useRouter();
  const [view, setView] = React.useState<NetworkView>({ mode: "list" });

  const handleGoTo = (nav: "manage-agents" | "manage-outlets", nextView: NetworkView) => {
    if (nav === "manage-agents") {
      router.push("/dashboard/pertamina/agents");
    } else {
      setView(nextView);
    }
  };

  return (
    <div className="space-y-6">
      <OutletManager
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
