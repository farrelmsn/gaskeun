"use client";

import React from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { RiDownload2Line } from "react-icons/ri";
import {
  exportToExcel,
  exportOutletExcelNotes,
} from "@/lib/excelExport";
import { getOutletExcelNotes } from "@/lib/supabaseService";
import type { MitraAgen, Outlet, OutletExcelRow } from "@/types";

interface PertaminaAuditSectionProps {
  mitras: MitraAgen[];
  outlets: Outlet[];
  searchQuery?: string;
}

export function PertaminaAuditSection({
  mitras,
  outlets,
  searchQuery = "",
}: PertaminaAuditSectionProps) {
  const [auditTypeFilter, setAuditTypeFilter] = React.useState<
    "ALL" | "AGEN" | "OUTLET"
  >("ALL");

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xs p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EAECF0] pb-4">
          <div>
            <h3 className="font-bold text-base text-[#1D2939]">
              Buku Data Penyalur & Kepatuhan Distribusi
            </h3>
            <p className="text-xs text-slate-500">
              Pemantauan status resmi mitra, ketersediaan tabung gas, dan kepatuhan harga penjualan.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {(["ALL", "AGEN", "OUTLET"] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setAuditTypeFilter(f)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  auditTypeFilter === f
                    ? "bg-[#0037B8] text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {f === "ALL"
                  ? "Semua Entitas"
                  : f === "AGEN"
                  ? `Agen (${mitras.length})`
                  : `Pangkalan (${outlets.length})`}
              </button>
            ))}
            <Button
              type="button"
              size="sm"
              onClick={() => exportToExcel(mitras, outlets)}
              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg h-8 gap-1.5"
            >
              <RiDownload2Line className="size-3.5" /> Unduh Rekap Excel
            </Button>
          </div>
        </div>

        <Table>
          <TableHeader>
            <TableRow className="bg-[#F9FAFB]">
              <TableHead className="font-bold text-slate-500 text-xs uppercase">
                ID Registrasi
              </TableHead>
              <TableHead className="font-bold text-slate-500 text-xs uppercase">
                Nama Penyalur & Penanggung Jawab
              </TableHead>
              <TableHead className="font-bold text-slate-500 text-xs uppercase">
                Wilayah
              </TableHead>
              <TableHead className="font-bold text-slate-500 text-xs uppercase">
                Gas Tersedia / Kosong / Rusak
              </TableHead>
              <TableHead className="font-bold text-slate-500 text-xs uppercase">
                Catatan Penjualan Harian
              </TableHead>
              <TableHead className="font-bold text-slate-500 text-xs uppercase">
                Status Kepatuhan
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(auditTypeFilter === "ALL" || auditTypeFilter === "AGEN") &&
              mitras
                .filter(
                  (m) =>
                    !searchQuery ||
                    m.nama_agen
                      .toLowerCase()
                      .includes(searchQuery.toLowerCase()) ||
                    m.kota_kab
                      .toLowerCase()
                      .includes(searchQuery.toLowerCase())
                )
                .map((m) => {
                  const boundForAgent = outlets.filter(
                    (o) => o.mitra_id === m.mitra_id
                  );
                  const agentOutletNotes = boundForAgent.flatMap((o) =>
                    o.outlet_id
                      ? getOutletExcelNotes(o.outlet_id, o.nama_outlet)
                      : []
                  );
                  const agentSoldTbg = agentOutletNotes.reduce(
                    (acc, r) => acc + (Number(r.jumlah) || 0),
                    0
                  );
                  return (
                    <TableRow key={`aud-m-${m.mitra_id}`} className="text-xs">
                      <TableCell className="font-mono font-bold text-[#0037B8]">
                        {m.kode_agen || `AGN-0${m.mitra_id}`}
                      </TableCell>
                      <TableCell>
                        <div className="font-bold text-[#1D2939]">
                          {m.nama_agen}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Manager: {m.nama_manager} · {m.no_hp_manager}
                        </div>
                      </TableCell>
                      <TableCell className="text-slate-600">
                        {m.kota_kab} ({m.kecamatan})
                      </TableCell>
                      <TableCell className="font-mono">
                        <span className="text-emerald-700 font-bold">
                          {m.total_ready_stock || 0} Isi
                        </span>{" "}
                        ·{" "}
                        <span className="text-slate-600">
                          {m.total_empty_stock || 0} Kosong
                        </span>{" "}
                        ·{" "}
                        <span className="text-red-600">
                          {m.total_quarantined_stock || 0} Rusak
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="font-semibold text-slate-700">
                          Rekap {boundForAgent.length} Pangkalan
                        </div>
                        <div className="text-[10px] font-mono text-emerald-700 font-bold">
                          {agentOutletNotes.length} Transaksi ({agentSoldTbg} Tbg)
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] font-bold">
                          MITRA RESMI TERVERIFIKASI
                        </Badge>
                      </TableCell>
                    </TableRow>
                  );
                })}

            {(auditTypeFilter === "ALL" || auditTypeFilter === "OUTLET") &&
              outlets
                .filter(
                  (o) =>
                    !searchQuery ||
                    o.nama_outlet
                      .toLowerCase()
                      .includes(searchQuery.toLowerCase()) ||
                    o.kecamatan
                      .toLowerCase()
                      .includes(searchQuery.toLowerCase())
                )
                .map((o) => {
                  const outletNotes = o.outlet_id
                    ? getOutletExcelNotes(o.outlet_id, o.nama_outlet)
                    : [];
                  const totalSoldTbg = outletNotes.reduce(
                    (acc: number, r: OutletExcelRow) => acc + (Number(r.jumlah) || 0),
                    0
                  );
                  const totalOmzet = outletNotes.reduce(
                    (acc: number, r: OutletExcelRow) => acc + (Number(r.total_harga) || 0),
                    0
                  );
                  return (
                    <TableRow key={`aud-o-${o.outlet_id}`} className="text-xs">
                      <TableCell className="font-mono font-bold text-slate-700">
                        {o.id_registrasi}
                      </TableCell>
                      <TableCell>
                        <div className="font-bold text-[#1D2939]">
                          {o.nama_outlet}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          PIC: {o.nama_penanggungjawab} · Binaan: {o.nama_agen}
                        </div>
                      </TableCell>
                      <TableCell className="text-slate-600">
                        {o.kota_kabupaten} ({o.kecamatan})
                      </TableCell>
                      <TableCell className="font-mono">
                        <span className="text-emerald-700 font-bold">
                          {o.total_ready_stock || 0} Isi
                        </span>{" "}
                        ·{" "}
                        <span className="text-slate-600">
                          {o.total_empty_stock || 0} Kosong
                        </span>{" "}
                        ·{" "}
                        <span className="text-red-600">
                          {o.total_quarantined_stock || 0} Rusak
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <div className="font-bold text-emerald-700">
                              {outletNotes.length} Transaksi ({totalSoldTbg} Tbg)
                            </div>
                            <div className="font-mono text-[10px] text-slate-500">
                              Rp {totalOmzet.toLocaleString("id-ID")}
                            </div>
                          </div>
                          {outletNotes.length > 0 && (
                            <button
                              type="button"
                              title={`Unduh Laporan Penjualan Excel ${o.nama_outlet}`}
                              onClick={() =>
                                exportOutletExcelNotes(o, outletNotes)
                              }
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#EAF6ED] hover:bg-[#DCEFE1] text-[#1F6F43] border border-[#CBE6D2] text-[10px] font-bold transition cursor-pointer shrink-0"
                            >
                              <RiDownload2Line className="size-3" />
                              <span>.xlsx</span>
                            </button>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        {o.status_outlet === "Aktif" ? (
                          <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] font-bold">
                            AKTIF · HARGA JUAL SESUAI
                          </Badge>
                        ) : (
                          <Badge className="bg-amber-50 text-amber-800 border-amber-200 text-[10px] font-bold">
                            {o.status_outlet}
                          </Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
