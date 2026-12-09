"use client";

import React from "react";
import { Navbar } from "@/components/common/navbar";
import { Footer } from "@/components/common/footer";
import { BottomNav } from "@/components/common/bottom-nav";
import { GasMapExplorer } from "@/components/features/gas-map-explorer";

export default function MapPage() {
  return (
    <div className="w-full min-h-screen bg-[#F9FAFB] flex flex-col font-sans pb-20 md:pb-0">
      <Navbar />
      <main className="flex-1 w-full">
        <GasMapExplorer />
      </main>
      <Footer />
      <BottomNav />
    </div>
  );
}
