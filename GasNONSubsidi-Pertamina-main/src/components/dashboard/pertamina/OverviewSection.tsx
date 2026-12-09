"use client";

import React from "react";
import Link from "next/link";
import {
  RiPieChartLine,
  RiBuildingLine,
  RiStore2Line,
  RiFileExcel2Line,
  RiMapPin2Line,
} from "react-icons/ri";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getOutletExcelNotes } from "@/lib/supabaseService";
import type { MitraAgen, Outlet, OutletExcelRow } from "@/types";

interface PertaminaOverviewSectionProps {
  mitras: MitraAgen[];
  outlets: Outlet[];
}

export function PertaminaOverviewSection({
  mitras,
  outlets,
}: PertaminaOverviewSectionProps) {
  const activeOutlets = outlets.filter((o) => o.status_outlet === "Aktif");
  const pendingOutlets = outlets.filter(
    (o) => o.status_outlet === "Pending_Approval"
  );

  const totalQuotaTabung = mitras.reduce(
    (acc, m) => acc + (Number(m.kuota_bulanan_tabung) || 8000),
    0
  );

  const totalReadyNetwork =
    mitras.reduce((acc, m) => acc + (Number(m.total_ready_stock) || 0), 0) +
    outlets.reduce((acc, o) => acc + (Number(o.total_ready_stock) || 0), 0);

  const totalExcelStats = React.useMemo(() => {
    let totalRows = 0;
    let totalTubes = 0;
    outlets.forEach((o) => {
      const oid = o.outlet_id ?? 0;
      if (!oid) return;
      const rows = getOutletExcelNotes(oid, o.nama_outlet);
      totalRows += rows.length;
      totalTubes += rows.reduce((s: number, r: OutletExcelRow) => s + (Number(r.jumlah) || 0), 0);
    });
    return { totalRows, totalTubes };
  }, [outlets]);

  return (
    <div className="w-full min-w-0 max-w-full space-y-6">
      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link
          href="/dashboard/pertamina/map"
          className="bg-white p-5 rounded-2xl border border-[#EAECF0] shadow-2xs space-y-1 block cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm hover:border-slate-300 group"
        >
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
            <span>Total Gas Siap Jual Wilayah</span>
            <span className="p-1.5 rounded-lg bg-blue-50 text-[#0037B8]">
              <RiPieChartLine className="size-4" />
            </span>
          </div>
          <div className="text-2xl font-black text-[#0037B8]">
            {totalReadyNetwork.toLocaleString("id-ID")} Tabung
          </div>
          <div className="flex items-center justify-between pt-0.5">
            <p className="text-xs text-slate-500 font-medium">
              Target: {totalQuotaTabung.toLocaleString("id-ID")} Tabung
            </p>
            <span className="text-[11px] font-semibold text-[#0037B8] group-hover:underline inline-flex items-center gap-0.5">
              Peta Sebaran <span className="transition-transform duration-200 group-hover:translate-x-1">→</span>
            </span>
          </div>
        </Link>

        <Link
          href="/dashboard/pertamina/agents"
          className="bg-white p-5 rounded-2xl border border-[#EAECF0] shadow-2xs space-y-1 block cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm hover:border-slate-300 group"
        >
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
            <span>Mitra Agen Resmi</span>
            <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700">
              <RiBuildingLine className="size-4" />
            </span>
          </div>
          <div className="text-2xl font-black text-slate-900">
            {mitras.length} Agen
          </div>
          <div className="flex items-center justify-between pt-0.5">
            <p className="text-xs text-emerald-600 font-medium">
              Wilayah Operasional
            </p>
            <span className="text-[11px] font-semibold text-[#0037B8] group-hover:underline inline-flex items-center gap-0.5">
              Kelola Agen <span className="transition-transform duration-200 group-hover:translate-x-1">→</span>
            </span>
          </div>
        </Link>

        <Link
          href="/dashboard/pertamina/outlets"
          className="bg-white p-5 rounded-2xl border border-[#EAECF0] shadow-2xs space-y-1 block cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm hover:border-slate-300 group"
        >
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
            <span>Mitra Pangkalan Resmi</span>
            <span className="p-1.5 rounded-lg bg-slate-100 text-slate-700">
              <RiStore2Line className="size-4" />
            </span>
          </div>
          <div className="text-2xl font-black text-slate-900">
            {activeOutlets.length} Aktif
          </div>
          <div className="flex items-center justify-between pt-0.5">
            <p className="text-xs text-slate-500 font-medium">
              {pendingOutlets.length} Pending Verifikasi
            </p>
            <span className="text-[11px] font-semibold text-[#0037B8] group-hover:underline inline-flex items-center gap-0.5">
              Kelola Pangkalan <span className="transition-transform duration-200 group-hover:translate-x-1">→</span>
            </span>
          </div>
        </Link>

        <Link
          href="/dashboard/pertamina/audit"
          className="bg-white p-5 rounded-2xl border border-[#EAECF0] shadow-2xs space-y-1 block cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm hover:border-slate-300 group"
        >
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
            <span>Rekapitulasi Penjualan Pangkalan</span>
            <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700">
              <RiFileExcel2Line className="size-4" />
            </span>
          </div>
          <div className="text-2xl font-black text-emerald-700">
            {totalExcelStats.totalRows} Transaksi
          </div>
          <div className="flex items-center justify-between pt-0.5">
            <p className="text-xs text-slate-500 font-medium">
              Total {totalExcelStats.totalTubes} Tabung
            </p>
            <span className="text-[11px] font-semibold text-emerald-700 group-hover:underline inline-flex items-center gap-0.5">
              Audit Penjualan <span className="transition-transform duration-200 group-hover:translate-x-1">→</span>
            </span>
          </div>
        </Link>
      </div>

      {/* Regional Performance Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {mitras.map((m) => {
          const bound = outlets.filter((o) => o.mitra_id === m.mitra_id);
          const activeCount = bound.filter(
            (o) => o.status_outlet === "Aktif"
          ).length;
          const pendingCount = bound.filter(
            (o) => o.status_outlet === "Pending_Approval"
          ).length;
          return (
            <div
              key={m.mitra_id}
              className="bg-white p-5 rounded-2xl border border-[#EAECF0] shadow-2xs space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-blue-50 text-[#0037B8] border border-blue-200">
                    {m.kota_kab}
                  </span>
                  <h4 className="font-bold text-sm text-[#1D2939] mt-1.5">
                    {m.nama_agen}
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    PIC: {m.nama_manager} · {m.sppbe_asal}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#EAECF0] text-xs">
                <div>
                  <span className="text-slate-400 text-[11px] block">
                    Stok Gudang
                  </span>
                  <span className="font-bold text-[#1D2939]">
                    {m.total_ready_stock || 0} Tabung
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 text-[11px] block">
                    Pangkalan Binaan
                  </span>
                  <span className="font-bold text-emerald-700">
                    {activeCount} Aktif{" "}
                    {pendingCount > 0 ? `(+${pendingCount} Pending)` : ""}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Summary Table */}
      <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xs overflow-hidden">
        <div className="p-5 border-b border-[#EAECF0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-sm text-[#1D2939]">
              Daftar Mitra Penyalur Terdaftar
            </h3>
            <p className="text-xs text-slate-500">
              Data operasional terkini dari seluruh Gudang Agen dan Pangkalan Resmi terverifikasi.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/dashboard/pertamina/map">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="text-xs font-bold rounded-xl h-8 gap-1.5"
              >
                <RiMapPin2Line className="size-3.5 text-[#0037B8]" /> Buka Peta Persebaran
              </Button>
            </Link>
          </div>
        </div>
        <Table>
          <TableHeader>
            <TableRow className="bg-[#F9FAFB]">
              <TableHead className="font-bold text-slate-500 text-xs uppercase">
                Nama Penyalur
              </TableHead>
              <TableHead className="font-bold text-slate-500 text-xs uppercase">
                Tipe
              </TableHead>
              <TableHead className="font-bold text-slate-500 text-xs uppercase">
                Wilayah & Kecamatan
              </TableHead>
              <TableHead className="font-bold text-slate-500 text-xs uppercase">
                Agen Induk / SPPBE
              </TableHead>
              <TableHead className="font-bold text-slate-500 text-xs uppercase">
                Gas Siap Jual
              </TableHead>
              <TableHead className="font-bold text-slate-500 text-xs uppercase">
                Status
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {mitras.length === 0 && outlets.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="text-center py-8 text-xs text-slate-400"
                >
                  Belum ada mitra penyalur (agen maupun pangkalan) yang terdaftar di database.
                </TableCell>
              </TableRow>
            ) : (
              <>
                {mitras.map((m) => (
                  <TableRow key={`m-${m.mitra_id}`} className="text-xs">
                    <TableCell className="font-bold text-[#1D2939]">
                      {m.nama_agen}
                    </TableCell>
                    <TableCell>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-blue-50 text-[#0037B8] border border-blue-200">
                        AGEN INDUK
                      </span>
                    </TableCell>
                    <TableCell className="text-slate-600">
                      {m.kota_kab} · {m.kecamatan}
                    </TableCell>
                    <TableCell className="text-slate-600">
                      {m.sppbe_asal}
                    </TableCell>
                    <TableCell className="font-mono font-bold text-[#0037B8]">
                      {m.total_ready_stock || 0} Tabung
                    </TableCell>
                    <TableCell>
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[11px]">
                        <span className="size-1.5 rounded-full bg-emerald-500" />{" "}
                        {m.status}
                      </span>
                    </TableCell>
                  </TableRow>
                ))}
                {outlets.slice(0, 10).map((o) => (
                  <TableRow key={`o-${o.outlet_id}`} className="text-xs">
                    <TableCell className="font-bold text-[#1D2939]">
                      {o.nama_outlet}
                    </TableCell>
                    <TableCell>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200">
                        PANGKALAN
                      </span>
                    </TableCell>
                    <TableCell className="text-slate-600">
                      {o.kota_kabupaten} · {o.kecamatan}
                    </TableCell>
                    <TableCell className="text-slate-600">
                      {o.nama_agen}
                    </TableCell>
                    <TableCell className="font-mono font-bold text-slate-800">
                      {o.total_ready_stock || 0} Tabung
                    </TableCell>
                    <TableCell>
                      {o.status_outlet === "Aktif" ? (
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[11px]">
                          <span className="size-1.5 rounded-full bg-emerald-500" />{" "}
                          Aktif ({o.stock_status})
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 font-bold text-[11px]">
                          Menunggu Verifikasi Agen
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
