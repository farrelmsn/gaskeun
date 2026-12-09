"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import { useDashboard } from "@/context/DashboardContext";
import type { GasEntity } from "@/types";

const DynamicMapView = dynamic(
  () => import("@/components/ui/map").then((mod) => mod.MapView),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-[520px] rounded-2xl bg-slate-50 border border-[#EAECF0] flex items-center justify-center text-xs text-slate-400">
        Memuat Peta Komando Jaringan Gas Delivery...
      </div>
    ),
  }
);

const REGIONS = [
  "ALL",
  "Kota Bandung",
  "Kabupaten Bandung",
  "Kota Cimahi",
  "Kabupaten Bandung Barat",
  "Kabupaten Sumedang",
  "Kabupaten Garut",
];

export default function PertaminaMapPage() {
  const { gasEntities } = useDashboard();
  const [mapRegionFilter, setMapRegionFilter] = useState<string>("ALL");
  const [selectedMapEntity, setSelectedMapEntity] = useState<GasEntity | null>(null);

  const filteredEntities =
    mapRegionFilter === "ALL"
      ? gasEntities
      : gasEntities.filter((e) => e.region === mapRegionFilter);

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xs p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[#EAECF0] pb-4">
          <div>
            <h1 className="font-bold text-lg text-[#1D2939]">
              Peta Persebaran Jaringan Distribusi LPG
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Peta lokasi seluruh Gudang Agen Resmi (Biru) dan Pangkalan Resmi Aktif (Merah) di wilayah Bandung Raya.
            </p>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {REGIONS.map((reg) => (
              <button
                key={reg}
                type="button"
                onClick={() => setMapRegionFilter(reg)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  mapRegionFilter === reg
                    ? "bg-[#0037B8] text-white shadow-xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {reg === "ALL" ? "Semua Wilayah" : reg}
              </button>
            ))}
          </div>
        </div>

        <DynamicMapView
          entities={filteredEntities}
          selectedEntity={selectedMapEntity}
          onSelectEntity={setSelectedMapEntity}
        />
      </div>
    </div>
  );
}
