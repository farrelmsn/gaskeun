"use client";

import * as React from "react";
import {
  RiFileExcel2Line,
  RiFilePdf2Line,
  RiSendPlaneLine,
  RiFilterOffLine,
  RiBarChart2Line,
} from "react-icons/ri";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "@/components/ui/toast";
import {
  PERIOD_PRESETS,
  applySalesFilter,
  buildSalesRows,
  exportSalesReportExcel,
  exportSalesReportPdf,
  formatRp,
  groupBy,
  monthlyRecap,
  rangeForPreset,
  summarize,
  type PeriodPreset,
  type SalesReportFilter,
} from "@/lib/salesReport";
import {
  fetchAgentSalesReportSubmissionsFromDb,
  fetchOutletSalesRecordsFromDb,
  getAgentSalesReportSubmissions,
  submitAgentSalesReportToPertamina,
  subscribeToRealtimeSync,
} from "@/lib/supabaseService";
import type { AgentSalesSubmission, MitraAgen, Outlet, OutletExcelRow } from "@/types";

type ReportRole = "Pertamina" | "Agent" | "Outlet";

const PAGE_SIZE = 25;

const HPP_SOURCE_LABELS: Record<string, string> = {
  SNAPSHOT_AGENT_ENTRY: "Snapshot saat dicatat",
  SNAPSHOT_AGENT_IMPORT: "Snapshot saat impor",
  SNAPSHOT_HET: "Snapshot HET",
  CURRENT_AGENT: "Harga agen terkini",
  HET_FALLBACK: "HET (fallback)",
  UNAVAILABLE: "Harga tidak tersedia",
  OUTLET_RETAIL: "Harga outlet",
};

export function SalesReportPage({
  role,
  mitras,
  outlets,
  currentAgent,
  currentOutlet,
  generatedBy,
}: {
  role: ReportRole;
  mitras: MitraAgen[];
  outlets: Outlet[];
  currentAgent: MitraAgen | null;
  currentOutlet: Outlet | null;
  generatedBy: string;
}) {
  const [dbSalesRecords, setDbSalesRecords] = React.useState<OutletExcelRow[]>([]);
  const [isLoadingDb, setIsLoadingDb] = React.useState(true);

  const loadRealtimeSalesData = React.useCallback(async () => {
    setIsLoadingDb(true);
    try {
      const targetOutletId = role === "Outlet" && currentOutlet ? currentOutlet.outlet_id : undefined;
      const records = await fetchOutletSalesRecordsFromDb(targetOutletId);
      
      // Lapisan mitigasi keamanan: Jika role adalah Agen, filter ketat hanya transaksi milik outlet binaan agen
      if (role === "Agent" && currentAgent) {
        const boundIds = new Set(
          outlets
            .filter((o) => Number(o.mitra_id) === Number(currentAgent.mitra_id))
            .map((o) => Number(o.outlet_id))
        );
        setDbSalesRecords(records.filter((r) => boundIds.has(Number(r.outlet_id))));
      } else {
        setDbSalesRecords(records);
      }
    } catch (err) {
      console.warn("Gagal memuat data penjualan Supabase:", err);
    } finally {
      setIsLoadingDb(false);
    }
  }, [role, currentOutlet, currentAgent, outlets]);

  React.useEffect(() => {
    loadRealtimeSalesData();
  }, [loadRealtimeSalesData]);

  React.useEffect(() => {
    return subscribeToRealtimeSync((p) => {
      if (
        p?.table === "outlet_sales_records" ||
        p?.table === "consumer_orders" ||
        p?.table === "sales_submissions" ||
        p?.table === "agent_sales_submissions"
      ) {
        loadRealtimeSalesData();
      }
    });
  }, [loadRealtimeSalesData]);

  /* ---- scope data by role (Acceptance Criteria IV.11 / IV.12 / IV.13) ---- */
  const scopedOutlets = React.useMemo(() => {
    if (role === "Outlet") return currentOutlet ? [currentOutlet] : [];
    if (role === "Agent")
      return currentAgent
        ? outlets.filter((o) => Number(o.mitra_id) === Number(currentAgent.mitra_id))
        : [];
    return outlets;
  }, [role, outlets, currentAgent, currentOutlet]);

  const scopedMitras = React.useMemo(() => {
    if (role === "Agent") return currentAgent ? [currentAgent] : [];
    if (role === "Outlet")
      return mitras.filter((m) => Number(m.mitra_id) === Number(currentOutlet?.mitra_id));
    return mitras;
  }, [role, mitras, currentAgent, currentOutlet]);

  const allRows = React.useMemo(
    () =>
      buildSalesRows(
        scopedMitras,
        scopedOutlets,
        dbSalesRecords,
        "agent"
      ),
    [scopedMitras, scopedOutlets, dbSalesRecords, role]
  );

  /* ---- filter state ---- */
  const [preset, setPreset] = React.useState<PeriodPreset>("all");
  const initial = rangeForPreset("all");
  const [filter, setFilter] = React.useState<SalesReportFilter>({
    start: initial.start,
    end: initial.end,
    agentId: "all",
    outletId: "all",
    product: "all",
    query: "",
  });
  const [visible, setVisible] = React.useState(PAGE_SIZE);
  const [exporting, setExporting] = React.useState<"" | "xlsx" | "pdf">("");

  const rows = React.useMemo(
    () => applySalesFilter(allRows, filter),
    [allRows, filter]
  );
  const summary = React.useMemo(() => summarize(rows), [rows]);
  const recap = React.useMemo(() => monthlyRecap(rows), [rows]);
  const topOutlets = React.useMemo(
    () =>
      groupBy(rows, (r) => r.outlet_name)
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 5),
    [rows]
  );
  const products = React.useMemo(
    () => Array.from(new Set(allRows.map((r) => r.nama_produk))).sort(),
    [allRows]
  );
  const outletOptions = React.useMemo(
    () =>
      scopedOutlets.filter(
        (o) => filter.agentId === "all" || Number(o.mitra_id) === Number(filter.agentId)
      ),
    [scopedOutlets, filter.agentId]
  );

  React.useEffect(() => setVisible(PAGE_SIZE), [filter]);

  const applyPreset = (p: PeriodPreset) => {
    setPreset(p);
    if (p !== "custom") {
      const r = rangeForPreset(p);
      setFilter((f) => ({ ...f, start: r.start, end: r.end }));
    }
  };

  const resetFilter = () => {
    setPreset("all");
    setFilter({
      start: "",
      end: "",
      agentId: "all",
      outletId: "all",
      product: "all",
      query: "",
    });
    toast.info("Filter laporan direset");
  };

  const dateInvalid =
    Boolean(filter.start && filter.end) && filter.start > filter.end;

  const scopeLabel =
    role === "Outlet"
      ? currentOutlet?.nama_outlet || "Outlet"
      : role === "Agent"
      ? `${currentAgent?.nama_agen || "Agen"} — seluruh outlet binaan`
      : filter.agentId === "all"
      ? "Seluruh Agen & Outlet Sales Area Retail Bandung"
      : mitras.find((m) => m.mitra_id === filter.agentId)?.nama_agen || "Agen";

  const runExport = async (kind: "xlsx" | "pdf") => {
    if (dateInvalid) {
      toast.error("Periode tidak valid", "Tanggal mulai tidak boleh melebihi tanggal akhir.");
      return;
    }
    if (rows.length === 0) {
      toast.warning(
        "Tidak ada data untuk diekspor",
        "Ubah filter periode atau pastikan outlet sudah mengunggah catatan penjualan."
      );
      return;
    }
    setExporting(kind);
    try {
      const meta = {
        title: "Laporan Penjualan LPG NPSO",
        scopeLabel,
        filter,
        generatedBy,
      };
      if (kind === "xlsx") await exportSalesReportExcel(rows, meta);
      else await exportSalesReportPdf(rows, meta);
      toast.success(
        `Laporan ${kind === "xlsx" ? "Excel" : "PDF"} berhasil diunduh`,
        `${rows.length} transaksi diekspor.`
      );
    } catch (err) {
      console.error(err);
      toast.error(
        `Gagal membuat laporan ${kind === "xlsx" ? "Excel" : "PDF"}`,
        err instanceof Error ? err.message : "Terjadi kesalahan tak terduga."
      );
    } finally {
      setExporting("");
    }
  };

  /* ---- submissions (Agent -> Pertamina, Gambar IV.23) ---- */
  const [submissions, setSubmissions] = React.useState<AgentSalesSubmission[]>([]);
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);

  const loadSubmissions = React.useCallback(async () => {
    const list = await fetchAgentSalesReportSubmissionsFromDb(
      role === "Agent" ? currentAgent?.mitra_id : undefined
    );
    setSubmissions(list);
  }, [role, currentAgent?.mitra_id]);

  React.useEffect(() => {
    loadSubmissions();
    return subscribeToRealtimeSync((p) => {
      if (p?.table === "sales_submissions" || p?.table === "agent_sales_submissions") {
        loadSubmissions();
      }
    });
  }, [loadSubmissions]);

  const handleSubmitToPertamina = async () => {
    if (!currentAgent) return;
    if (rows.length === 0) {
      toast.warning("Tidak ada data untuk dilaporkan", "Filter saat ini tidak menghasilkan transaksi.");
      setConfirmOpen(false);
      return;
    }
    setSubmitting(true);
    try {
      const periodLabel =
        filter.start || filter.end
          ? `${filter.start || "…"} s.d. ${filter.end || "…"}`
          : "Semua Periode";
      await submitAgentSalesReportToPertamina({
        agent: currentAgent,
        period_label: periodLabel,
        start_date: filter.start,
        end_date: filter.end,
        total_outlets_reporting: summary.outlets,
        total_transactions: summary.transactions,
        total_tubes_sold: summary.tubes,
        total_sales_rp: summary.revenue,
      });
      toast.success(
        "Laporan terkirim ke Pertamina",
        `Periode ${periodLabel} · ${summary.transactions} transaksi.`
      );
      loadSubmissions();
    } catch (err) {
      toast.error(
        "Gagal mengirim laporan",
        err instanceof Error ? err.message : "Silakan coba lagi."
      );
    } finally {
      setSubmitting(false);
      setConfirmOpen(false);
    }
  };

  const showAgentFilter = role === "Pertamina";
  const showOutletFilter = role !== "Outlet";

  return (
    <div className="flex flex-col gap-6">
      {/* FILTER BAR */}
      <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xs p-5 sm:p-6 flex flex-col gap-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-base text-[#1D2939]">
              {role === "Pertamina"
                ? "Monitoring Penjualan Agen"
                : role === "Agent"
                ? "Monitoring Penjualan Outlet Binaan"
                : "Laporan Penjualan Outlet"}
            </h3>
            <p className="text-xs text-slate-500">{scopeLabel}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {role === "Agent" && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setConfirmOpen(true)}
                className="text-xs font-bold rounded-lg gap-1.5"
              >
                <RiSendPlaneLine className="size-3.5" />
                Kirim ke Pertamina
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              disabled={exporting !== ""}
              onClick={() => runExport("xlsx")}
              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg gap-1.5"
            >
              <RiFileExcel2Line className="size-3.5" />
              {exporting === "xlsx" ? "Membuat..." : "Ekspor Excel"}
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={exporting !== ""}
              onClick={() => runExport("pdf")}
              className="bg-[#18181B] hover:bg-slate-800 text-white text-xs font-bold rounded-lg gap-1.5"
            >
              <RiFilePdf2Line className="size-3.5" />
              {exporting === "pdf" ? "Membuat..." : "Ekspor PDF"}
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {PERIOD_PRESETS.map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => applyPreset(p.key)}
              className={`px-3 py-1.5 rounded-full text-[11px] font-semibold border transition cursor-pointer ${
                preset === p.key
                  ? "bg-[#18181B] text-white border-[#18181B]"
                  : "bg-white text-slate-600 border-[#EAECF0] hover:bg-slate-50"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="flex flex-col gap-1">
            <Label className="text-[11px] font-bold text-slate-600">Tanggal Mulai</Label>
            <DatePicker
              value={filter.start}
              aria-invalid={dateInvalid}
              onChange={(val) => {
                setPreset("custom");
                setFilter((f) => ({ ...f, start: val }));
              }}
              className="h-9 text-xs rounded-lg"
            />
          </div>
          <div className="flex flex-col gap-1">
            <Label className="text-[11px] font-bold text-slate-600">Tanggal Akhir</Label>
            <DatePicker
              value={filter.end}
              aria-invalid={dateInvalid}
              onChange={(val) => {
                setPreset("custom");
                setFilter((f) => ({ ...f, end: val }));
              }}
              className="h-9 text-xs rounded-lg"
            />
          </div>

          {showAgentFilter && (
            <div className="flex flex-col gap-1">
              <Label className="text-[11px] font-bold text-slate-600">Agen</Label>
              <Select
                value={String(filter.agentId)}
                onValueChange={(v) =>
                  v &&
                  setFilter((f) => ({
                    ...f,
                    agentId: v === "all" ? "all" : Number(v),
                    outletId: "all",
                  }))
                }
              >
                <SelectTrigger className="h-9 text-xs rounded-lg w-full">
                  <SelectValue>
                    {filter.agentId === "all"
                      ? "Semua Agen"
                      : mitras.find((m) => m.mitra_id === filter.agentId)?.nama_agen}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Agen</SelectItem>
                  {mitras.map((m) => (
                    <SelectItem key={m.mitra_id} value={String(m.mitra_id)}>
                      {m.nama_agen}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {showOutletFilter && (
            <div className="flex flex-col gap-1">
              <Label className="text-[11px] font-bold text-slate-600">Outlet</Label>
              <Select
                value={String(filter.outletId)}
                onValueChange={(v) =>
                  v &&
                  setFilter((f) => ({
                    ...f,
                    outletId: v === "all" ? "all" : Number(v),
                  }))
                }
              >
                <SelectTrigger className="h-9 text-xs rounded-lg w-full">
                  <SelectValue>
                    {filter.outletId === "all"
                      ? "Semua Outlet"
                      : outletOptions.find((o) => o.outlet_id === filter.outletId)
                          ?.nama_outlet}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Outlet</SelectItem>
                  {outletOptions.map((o) => (
                    <SelectItem key={o.outlet_id} value={String(o.outlet_id)}>
                      {o.nama_outlet}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="flex flex-col gap-1">
            <Label className="text-[11px] font-bold text-slate-600">Produk</Label>
            <Select
              value={filter.product}
              onValueChange={(v) => v && setFilter((f) => ({ ...f, product: v }))}
            >
              <SelectTrigger className="h-9 text-xs rounded-lg w-full">
                <SelectValue>
                  {filter.product === "all" ? "Semua Produk" : filter.product}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua Produk</SelectItem>
                {products.map((p) => (
                  <SelectItem key={p} value={p}>
                    {p}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-1">
            <Label className="text-[11px] font-bold text-slate-600">Cari</Label>
            <Input
              value={filter.query}
              onChange={(e) => setFilter((f) => ({ ...f, query: e.target.value }))}
              placeholder="Outlet, pembeli..."
              className="h-9 text-xs rounded-lg"
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          {dateInvalid ? (
            <span className="text-xs font-semibold text-destructive">
              Tanggal mulai tidak boleh melebihi tanggal akhir.
            </span>
          ) : (
            <span className="text-xs text-slate-500">
              {rows.length} dari {allRows.length} transaksi sesuai filter
            </span>
          )}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={resetFilter}
            className="text-xs font-semibold gap-1.5"
          >
            <RiFilterOffLine className="size-3.5" />
            Reset Filter
          </Button>
        </div>
      </div>

      {/* SUMMARY */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Transaksi", value: summary.transactions.toLocaleString("id-ID") },
          { label: "Tabung Terjual", value: `${summary.tubes.toLocaleString("id-ID")} Tbg` },
          { label: "Nilai Penjualan", value: formatRp(summary.revenue) },
          {
            label: role === "Pertamina" ? "Agen Melapor" : "Outlet Melapor",
            value: String(role === "Pertamina" ? summary.agents : summary.outlets),
          },
        ].map((c) => (
          <div
            key={c.label}
            className="bg-white p-5 rounded-2xl border border-[#EAECF0] shadow-2xs flex flex-col gap-1"
          >
            <span className="text-xs font-bold text-slate-500 uppercase">{c.label}</span>
            <span className="text-xl font-black text-[#1D2939]">{c.value}</span>
          </div>
        ))}
      </div>

      {/* RECAP */}
      <div className={`grid grid-cols-1 ${role !== "Outlet" ? "lg:grid-cols-2" : ""} gap-6`}>
        <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xs overflow-hidden">
          <div className="p-4 border-b border-[#EAECF0] flex items-center gap-2">
            <RiBarChart2Line className="size-4 text-slate-500" />
            <h4 className="font-bold text-sm text-[#1D2939]">Rekap Bulanan</h4>
          </div>
          <Table>
            <TableHeader>
              <TableRow className="bg-[#F9FAFB]">
                <TableHead className="text-xs uppercase font-bold text-slate-500">Bulan</TableHead>
                <TableHead className="text-xs uppercase font-bold text-slate-500 text-right">Trx</TableHead>
                <TableHead className="text-xs uppercase font-bold text-slate-500 text-right">Tabung</TableHead>
                <TableHead className="text-xs uppercase font-bold text-slate-500 text-right">Nilai</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recap.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-xs text-slate-500 py-6">
                    Belum ada data pada periode ini.
                  </TableCell>
                </TableRow>
              ) : (
                recap.map((g) => (
                  <TableRow key={g.label} className="text-xs">
                    <TableCell className="font-semibold">{g.label}</TableCell>
                    <TableCell className="text-right">{g.transactions}</TableCell>
                    <TableCell className="text-right">{g.tubes}</TableCell>
                    <TableCell className="text-right font-mono">{formatRp(g.revenue)}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {role !== "Outlet" && (
          <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xs overflow-hidden">
            <div className="p-4 border-b border-[#EAECF0] flex items-center gap-2">
              <RiBarChart2Line className="size-4 text-slate-500" />
              <h4 className="font-bold text-sm text-[#1D2939]">Outlet Terlaris (Top 5)</h4>
            </div>
            <Table>
              <TableHeader>
                <TableRow className="bg-[#F9FAFB]">
                  <TableHead className="text-xs uppercase font-bold text-slate-500">Outlet</TableHead>
                  <TableHead className="text-xs uppercase font-bold text-slate-500 text-right">Tabung</TableHead>
                  <TableHead className="text-xs uppercase font-bold text-slate-500 text-right">Nilai</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {topOutlets.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center text-xs text-slate-500 py-6">
                      Belum ada data pada periode ini.
                    </TableCell>
                  </TableRow>
                ) : (
                  topOutlets.map((g) => (
                    <TableRow key={g.label} className="text-xs">
                      <TableCell className="font-semibold">{g.label}</TableCell>
                      <TableCell className="text-right">{g.tubes}</TableCell>
                      <TableCell className="text-right font-mono">{formatRp(g.revenue)}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      {/* DETAIL */}
      <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-[#EAECF0]">
          <h4 className="font-bold text-sm text-[#1D2939]">Detail Transaksi Penjualan</h4>
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-[#F9FAFB]">
                <TableHead className="text-xs uppercase font-bold text-slate-500">Tanggal</TableHead>
                {role !== "Outlet" && (
                  <TableHead className="text-xs uppercase font-bold text-slate-500">Outlet</TableHead>
                )}
                {role === "Pertamina" && (
                  <TableHead className="text-xs uppercase font-bold text-slate-500">Agen</TableHead>
                )}
                <TableHead className="text-xs uppercase font-bold text-slate-500">Pembeli</TableHead>
                <TableHead className="text-xs uppercase font-bold text-slate-500">Produk</TableHead>
                <TableHead className="text-xs uppercase font-bold text-slate-500 text-right">Jml</TableHead>
                <TableHead className="text-xs uppercase font-bold text-slate-500 text-right">Harga Agen / HPP</TableHead>
                <TableHead className="text-xs uppercase font-bold text-slate-500">Sumber Harga</TableHead>
                <TableHead className="text-xs uppercase font-bold text-slate-500 text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center text-xs text-slate-500 py-10">
                    Tidak ada transaksi pada filter ini. Outlet mengunggah catatan penjualan
                    melalui menu Import Laporan Penjualan.
                  </TableCell>
                </TableRow>
              ) : (
                rows.slice(0, visible).map((r) => (
                  <TableRow key={r.key} className="text-xs">
                    <TableCell className="font-mono">{r.tanggal || "-"}</TableCell>
                    {role !== "Outlet" && (
                      <TableCell className="font-semibold">{r.outlet_name}</TableCell>
                    )}
                    {role === "Pertamina" && <TableCell>{r.agent_name}</TableCell>}
                    <TableCell>{r.nama_pelanggan}</TableCell>
                    <TableCell>{r.nama_produk}</TableCell>
                    <TableCell className="text-right">{r.jumlah}</TableCell>
                    <TableCell className="text-right font-mono">{formatRp(r.harga_jual)}</TableCell>
                    <TableCell>{HPP_SOURCE_LABELS[r.hpp_source] || r.hpp_source}</TableCell>
                    <TableCell className="text-right font-mono font-bold">
                      {formatRp(r.total_harga)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
        {rows.length > visible && (
          <div className="p-3 border-t border-[#EAECF0] text-center">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setVisible((v) => v + PAGE_SIZE)}
              className="text-xs font-bold"
            >
              Tampilkan {Math.min(PAGE_SIZE, rows.length - visible)} lagi (
              {rows.length - visible} tersisa)
            </Button>
          </div>
        )}
      </div>

      {/* SUBMISSION HISTORY */}
      {role === "Pertamina" && (
        <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xs overflow-hidden">
          <div className="p-4 border-b border-[#EAECF0] flex items-center justify-between gap-2">
            <h4 className="font-bold text-sm text-[#1D2939]">
              Laporan Penjualan Diterima dari Agen
            </h4>
            <Badge variant="outline" className="text-[10px] font-bold">
              {submissions.length} laporan
            </Badge>
          </div>
          <Table>
            <TableHeader>
              <TableRow className="bg-[#F9FAFB]">
                <TableHead className="text-xs uppercase font-bold text-slate-500">Dikirim</TableHead>
                <TableHead className="text-xs uppercase font-bold text-slate-500">Agen</TableHead>
                <TableHead className="text-xs uppercase font-bold text-slate-500">Periode</TableHead>
                <TableHead className="text-xs uppercase font-bold text-slate-500 text-right">Tabung</TableHead>
                <TableHead className="text-xs uppercase font-bold text-slate-500 text-right">Nilai</TableHead>
                <TableHead className="text-xs uppercase font-bold text-slate-500">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {submissions.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-xs text-slate-500 py-8">
                    Belum ada laporan yang diterima dari agen.
                  </TableCell>
                </TableRow>
              ) : (
                submissions.map((s) => (
                  <TableRow key={s.submission_id} className="text-xs">
                    <TableCell>{new Date(s.submitted_at).toLocaleString("id-ID")}</TableCell>
                    <TableCell className="font-semibold">{s.agent_name}</TableCell>
                    <TableCell>{s.period_label}</TableCell>
                    <TableCell className="text-right">{s.total_tubes_sold}</TableCell>
                    <TableCell className="text-right font-mono">{formatRp(s.total_sales_rp)}</TableCell>
                    <TableCell>
                      <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] font-bold">
                        {s.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      )}

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Kirim laporan penjualan ke Pertamina?</AlertDialogTitle>
            <AlertDialogDescription>
              Rekap {summary.transactions} transaksi ({summary.tubes} tabung,{" "}
              {formatRp(summary.revenue)}) pada periode terpilih akan disampaikan kepada
              Pertamina SAM Retail Bandung.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction disabled={submitting} onClick={handleSubmitToPertamina}>
              {submitting ? "Mengirim..." : "Ya, Kirim Laporan"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
