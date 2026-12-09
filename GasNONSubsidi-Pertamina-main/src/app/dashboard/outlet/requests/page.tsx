"use client";

import React from "react";
import { useDashboard } from "@/context/DashboardContext";
import { OutletDashboardContent } from "@/components/dashboard/outlet-dashboard-content";

export default function OutletRequestsPage() {
  const {
    authUser,
    setCurrentNav,
    currentOutlet,
    mitras,
    allTickets,
    refreshDashboard,
  } = useDashboard();

  return (
    <OutletDashboardContent
      currentNav="stock-requests"
      setCurrentNav={setCurrentNav}
      outlet={currentOutlet}
      mitras={mitras}
      authUser={authUser}
      allTickets={allTickets}
      onRefresh={refreshDashboard}
      onSelectCreatedOutlet={() => {}}
    />
  );
}
