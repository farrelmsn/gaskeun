import type { MitraAgen, Outlet, OutletExcelRow } from "@/types";
import { getOutletExcelNotes } from "./supabaseService";
import { PRODUCT_HET, resolveAgentHpp, type HppReportSource } from "./salesPricing";

/* ----------------------------------------------------------------------------
 * Sales report data model, filtering and export (Excel + PDF)
 * Source of truth: sales rows each outlet imports through the Excel template.
 * -------------------------------------------------------------------------- */

export interface SalesReportRow {
  key: string;
  agent_id: number;
  agent_name: string;
  outlet_id: number;
  outlet_name: string;
  kecamatan: string;
  kota_kabupaten: string;
  tanggal: string; // normalized YYYY-MM-DD
  nama_pelanggan: string;
  nama_produk: string;
  jumlah: number;
  harga_jual: number;
  total_harga: number;
  hpp_source: HppReportSource | "OUTLET_RETAIL";
}

export interface SalesReportFilter {
  start: string; // YYYY-MM-DD or ""
  end: string; // YYYY-MM-DD or ""
  agentId: number | "all";
  outletId: number | "all";
  product: string | "all";
  query: string;
}

export type PeriodPreset =
  | "this-month"
  | "last-month"
  | "last-3-months"
  | "this-year"
  | "all"
  | "custom";

export const PERIOD_PRESETS: { key: PeriodPreset; label: string }[] = [
  { key: "this-month", label: "Bulan Ini" },
  { key: "last-month", label: "Bulan Lalu" },
  { key: "last-3-months", label: "3 Bulan Terakhir" },
  { key: "this-year", label: "Tahun Ini" },
  { key: "all", label: "Semua Periode" },
  { key: "custom", label: "Rentang Kustom" },
];

const pad = (n: number) => String(n).padStart(2, "0");
export const toIsoDate = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function rangeForPreset(
  preset: PeriodPreset,
  now = new Date()
): { start: string; end: string } {
  const y = now.getFullYear();
  const m = now.getMonth();
  switch (preset) {
    case "this-month":
      return { start: toIsoDate(new Date(y, m, 1)), end: toIsoDate(new Date(y, m + 1, 0)) };
    case "last-month":
      return { start: toIsoDate(new Date(y, m - 1, 1)), end: toIsoDate(new Date(y, m, 0)) };
    case "last-3-months":
      return { start: toIsoDate(new Date(y, m - 2, 1)), end: toIsoDate(new Date(y, m + 1, 0)) };
    case "this-year":
      return { start: `${y}-01-01`, end: `${y}-12-31` };
    default:
      return { start: "", end: "" };
  }
}

/** Accepts YYYY-MM-DD, DD/MM/YYYY, DD-MM-YYYY. Returns "" when unparseable. */
export function normalizeDate(raw: string): string {
  const s = String(raw || "").trim();
  if (!s) return "";
  const iso = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (iso) return `${iso[1]}-${pad(+iso[2])}-${pad(+iso[3])}`;
  const dmy = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})/);
  if (dmy) return `${dmy[3]}-${pad(+dmy[2])}-${pad(+dmy[1])}`;
  const parsed = new Date(s);
  return isNaN(parsed.getTime()) ? "" : toIsoDate(parsed);
}

export function buildSalesRows(
  mitras: MitraAgen[],
  outlets: Outlet[],
  customRows?: OutletExcelRow[],
  priceBasis: "outlet" | "agent" = "outlet"
): SalesReportRow[] {
  const agentName = new Map(
    mitras
      .filter((m) => m && m.mitra_id != null)
      .map((m) => [Number(m.mitra_id), m.nama_agen || (m as any).nama_mitra || "-"])
  );
  const outletMap = new Map(
    outlets
      .filter((o) => o && o.outlet_id != null)
      .map((o) => [Number(o.outlet_id), o])
  );
  const rows: SalesReportRow[] = [];
  const resolvePrice = (
    outlet: Outlet,
    row: OutletExcelRow
  ): { price: number; source: HppReportSource | "OUTLET_RETAIL" } => {
    if (priceBasis !== "agent") {
      return { price: Number(row.harga_jual) || 0, source: "OUTLET_RETAIL" };
    }
    const productId = Number(row.product_id);
    const agentId = Number(outlet.mitra_id) || 0;
    const agentPrice = mitras
      .find((m) => Number(m.mitra_id) === agentId)
      ?.inventory?.find((item) => Number(item.product_id) === productId)
      ?.harga_jual;
    const fallbackHet = PRODUCT_HET[productId];
    const resolved = resolveAgentHpp(
      row.harga_hpp_agen,
      row.hpp_snapshot_source,
      agentPrice,
      fallbackHet,
      Number(agentPrice) > 0 ? "AGENT" : "HET"
    );
    return { price: resolved.unitPrice, source: resolved.source };
  };

  if (Array.isArray(customRows) && customRows.length > 0) {
    customRows.forEach((r) => {
      const oid = Number(r.outlet_id);
      const o = outletMap.get(oid);
      // PENTING: Hanya proses transaksi jika outlet termasuk dalam scoped set outletMap!
      // Jika o undefined, transaksi ini milik agen lain atau di luar relasi binaan agen ini.
      if (!o) return;

      const agentId = Number(o.mitra_id) || 0;
      const jumlah = Number(r.jumlah) || 0;
      const resolvedPrice = resolvePrice(o, r);
      const harga = resolvedPrice.price;
      rows.push({
        key: `${r.outlet_id}-${r.id}`,
        agent_id: agentId,
        agent_name: agentName.get(agentId) || o.nama_agen || "-",
        outlet_id: oid,
        outlet_name: o.nama_outlet || `Pangkalan #${oid}`,
        kecamatan: o.kecamatan || "-",
        kota_kabupaten: o.kota_kabupaten || "-",
        tanggal: normalizeDate(r.tanggal),
        nama_pelanggan: r.nama_pelanggan || "-",
        nama_produk: r.nama_produk,
        jumlah,
        harga_jual: harga,
        hpp_source: resolvedPrice.source,
        total_harga: priceBasis === "agent" ? jumlah * harga : Number(r.total_harga) || jumlah * harga,
      });
    });
    return rows.sort((a, b) => b.tanggal.localeCompare(a.tanggal));
  }

  outlets.forEach((o) => {
    if (!o.outlet_id) return;
    const notes: OutletExcelRow[] = getOutletExcelNotes(o.outlet_id, o.nama_outlet);
    notes.forEach((r) => {
      const jumlah = Number(r.jumlah) || 0;
      const resolvedPrice = resolvePrice(o, r);
      const harga = resolvedPrice.price;
      const agentId = Number(o.mitra_id) || 0;
      rows.push({
        key: `${o.outlet_id}-${r.id}`,
        agent_id: agentId,
        agent_name: agentName.get(agentId) || o.nama_agen || "-",
        outlet_id: o.outlet_id!,
        outlet_name: o.nama_outlet,
        kecamatan: o.kecamatan,
        kota_kabupaten: o.kota_kabupaten,
        tanggal: normalizeDate(r.tanggal),
        nama_pelanggan: r.nama_pelanggan || "-",
        nama_produk: r.nama_produk,
        jumlah,
        harga_jual: harga,
        hpp_source: resolvedPrice.source,
        total_harga: priceBasis === "agent" ? jumlah * harga : Number(r.total_harga) || jumlah * harga,
      });
    });
  });
  return rows.sort((a, b) => b.tanggal.localeCompare(a.tanggal));
}

export function applySalesFilter(
  rows: SalesReportRow[],
  f: SalesReportFilter
): SalesReportRow[] {
  const q = f.query.trim().toLowerCase();
  return rows.filter((r) => {
    if (f.start && (!r.tanggal || r.tanggal < f.start)) return false;
    if (f.end && (!r.tanggal || r.tanggal > f.end)) return false;
    if (f.agentId !== "all" && r.agent_id !== f.agentId) return false;
    if (f.outletId !== "all" && r.outlet_id !== f.outletId) return false;
    if (f.product !== "all" && r.nama_produk !== f.product) return false;
    if (
      q &&
      !`${r.outlet_name} ${r.agent_name} ${r.nama_pelanggan} ${r.nama_produk}`
        .toLowerCase()
        .includes(q)
    )
      return false;
    return true;
  });
}

export interface SalesSummary {
  transactions: number;
  tubes: number;
  revenue: number;
  outlets: number;
  agents: number;
}

export function summarize(rows: SalesReportRow[]): SalesSummary {
  return {
    transactions: rows.length,
    tubes: rows.reduce((s, r) => s + r.jumlah, 0),
    revenue: rows.reduce((s, r) => s + r.total_harga, 0),
    outlets: new Set(rows.map((r) => r.outlet_id)).size,
    agents: new Set(rows.map((r) => r.agent_id)).size,
  };
}

export interface GroupedTotal {
  label: string;
  transactions: number;
  tubes: number;
  revenue: number;
}

export function groupBy(
  rows: SalesReportRow[],
  keyFn: (r: SalesReportRow) => string
): GroupedTotal[] {
  const map = new Map<string, GroupedTotal>();
  rows.forEach((r) => {
    const k = keyFn(r) || "-";
    const cur = map.get(k) || { label: k, transactions: 0, tubes: 0, revenue: 0 };
    cur.transactions += 1;
    cur.tubes += r.jumlah;
    cur.revenue += r.total_harga;
    map.set(k, cur);
  });
  return Array.from(map.values());
}

const MONTHS_ID = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

export function monthLabel(isoDate: string): string {
  if (!isoDate) return "Tanpa Tanggal";
  const [y, m] = isoDate.split("-");
  return `${MONTHS_ID[+m - 1] || m} ${y}`;
}

export function monthlyRecap(rows: SalesReportRow[]): GroupedTotal[] {
  return groupBy(rows, (r) => (r.tanggal ? r.tanggal.slice(0, 7) : "")).sort(
    (a, b) => a.label.localeCompare(b.label)
  ).map((g) => ({ ...g, label: g.label === "-" ? "Tanpa Tanggal" : monthLabel(`${g.label}-01`) }));
}

export const formatRp = (n: number) => `Rp ${Math.round(n).toLocaleString("id-ID")}`;

function periodText(f: SalesReportFilter): string {
  if (!f.start && !f.end) return "Semua Periode";
  return `${f.start || "…"} s.d. ${f.end || "…"}`;
}

interface ExportMeta {
  title: string;
  scopeLabel: string; // e.g. "Seluruh Agen" / agent name / outlet name
  filter: SalesReportFilter;
  generatedBy: string;
}

async function getSaveAs() {
  const mod = await import("file-saver");
  return (mod as any).saveAs || (mod as any).default || mod;
}

const stamp = () => new Date().toISOString().slice(0, 10).replace(/-/g, "");

export async function exportSalesReportExcel(
  rows: SalesReportRow[],
  meta: ExportMeta
): Promise<void> {
  const ExcelJSModule = await import("exceljs");
  const ExcelJS: any = (ExcelJSModule as any).default || ExcelJSModule;
  const saveAs = await getSaveAs();

  const wb = new ExcelJS.Workbook();
  wb.creator = "GASkeun — PT Pertamina Patra Niaga SAR Bandung";
  wb.created = new Date();
  const s = summarize(rows);

  const styleHeader = (row: any) => {
    row.font = { bold: true, color: { argb: "FFFFFFFF" } };
    row.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF18181B" } };
    row.alignment = { vertical: "middle", horizontal: "center" };
    row.height = 24;
  };

  // Sheet 1: Ringkasan
  const ws1 = wb.addWorksheet("Ringkasan");
  ws1.columns = [{ width: 30 }, { width: 44 }];
  ws1.addRow([meta.title]).font = { bold: true, size: 14 };
  ws1.addRow([]);
  ws1.addRow(["Cakupan", meta.scopeLabel]);
  ws1.addRow(["Periode", periodText(meta.filter)]);
  ws1.addRow(["Dicetak oleh", meta.generatedBy]);
  ws1.addRow(["Tanggal cetak", new Date().toLocaleString("id-ID")]);
  ws1.addRow([]);
  ws1.addRow(["Total Transaksi", s.transactions]);
  ws1.addRow(["Total Tabung Terjual", s.tubes]);
  ws1.addRow(["Total Nilai Penjualan (Rp)", s.revenue]);
  ws1.addRow(["Jumlah Outlet Melapor", s.outlets]);
  ws1.addRow(["Jumlah Agen", s.agents]);
  ws1.getCell("B10").numFmt = '"Rp" #,##0';

  // Sheet 2: Rekap Bulanan
  const ws2 = wb.addWorksheet("Rekap Bulanan");
  ws2.columns = [
    { header: "Bulan", width: 22 },
    { header: "Transaksi", width: 14 },
    { header: "Tabung Terjual", width: 18 },
    { header: "Nilai Penjualan (Rp)", width: 24 },
  ];
  styleHeader(ws2.getRow(1));
  monthlyRecap(rows).forEach((g) =>
    ws2.addRow([g.label, g.transactions, g.tubes, g.revenue])
  );
  ws2.getColumn(4).numFmt = '"Rp" #,##0';

  // Sheet 3: Rekap per Outlet
  const ws3 = wb.addWorksheet("Rekap per Outlet");
  ws3.columns = [
    { header: "Outlet", width: 34 },
    { header: "Transaksi", width: 14 },
    { header: "Tabung Terjual", width: 18 },
    { header: "Nilai Penjualan (Rp)", width: 24 },
  ];
  styleHeader(ws3.getRow(1));
  groupBy(rows, (r) => r.outlet_name)
    .sort((a, b) => b.revenue - a.revenue)
    .forEach((g) => ws3.addRow([g.label, g.transactions, g.tubes, g.revenue]));
  ws3.getColumn(4).numFmt = '"Rp" #,##0';

  // Sheet 4: Detail
  const ws4 = wb.addWorksheet("Detail Transaksi", {
    views: [{ state: "frozen", ySplit: 1 }],
  });
  ws4.columns = [
    { header: "Tanggal", key: "tanggal", width: 14 },
    { header: "Agen", key: "agent", width: 28 },
    { header: "Outlet", key: "outlet", width: 30 },
    { header: "Kecamatan", key: "kec", width: 18 },
    { header: "Pembeli", key: "cust", width: 24 },
    { header: "Produk", key: "produk", width: 26 },
    { header: "Jumlah", key: "jumlah", width: 10 },
    { header: "Harga Agen / HPP (Rp)", key: "harga", width: 20 },
    { header: "Sumber Harga", key: "priceSource", width: 24 },
    { header: "Total (Rp)", key: "total", width: 18 },
  ];
  styleHeader(ws4.getRow(1));
  rows.forEach((r) =>
    ws4.addRow({
      tanggal: r.tanggal || "-",
      agent: r.agent_name,
      outlet: r.outlet_name,
      kec: r.kecamatan,
      cust: r.nama_pelanggan,
      produk: r.nama_produk,
      jumlah: r.jumlah,
      harga: r.harga_jual,
      priceSource: r.hpp_source,
      total: r.total_harga,
    })
  );
  ws4.getColumn("harga").numFmt = '"Rp" #,##0';
  ws4.getColumn("total").numFmt = '"Rp" #,##0';

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  saveAs(blob, `Laporan_Penjualan_LPG_NPSO_${stamp()}.xlsx`);
}

export async function exportSalesReportPdf(
  rows: SalesReportRow[],
  meta: ExportMeta
): Promise<void> {
  const { jsPDF } = await import("jspdf");
  const autoTableModule = await import("jspdf-autotable");
  const autoTable: any = (autoTableModule as any).default || (autoTableModule as any).autoTable;

  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
  const s = summarize(rows);
  const pageW = doc.internal.pageSize.getWidth();

  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text(meta.title, 40, 44);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(90);
  doc.text(`Cakupan: ${meta.scopeLabel}`, 40, 62);
  doc.text(`Periode: ${periodText(meta.filter)}`, 40, 75);
  doc.text(
    `Dicetak oleh ${meta.generatedBy} pada ${new Date().toLocaleString("id-ID")}`,
    40,
    88
  );
  doc.setTextColor(0);

  autoTable(doc, {
    startY: 100,
    head: [["Total Transaksi", "Tabung Terjual", "Nilai Penjualan", "Outlet Melapor", "Agen"]],
    body: [[s.transactions, s.tubes, formatRp(s.revenue), s.outlets, s.agents]],
    styles: { fontSize: 9, halign: "center" },
    headStyles: { fillColor: [24, 24, 27] },
  });

  const afterSummary = (doc as any).lastAutoTable.finalY + 16;
  autoTable(doc, {
    startY: afterSummary,
    head: [["Bulan", "Transaksi", "Tabung", "Nilai Penjualan"]],
    body: monthlyRecap(rows).map((g) => [g.label, g.transactions, g.tubes, formatRp(g.revenue)]),
    styles: { fontSize: 9 },
    headStyles: { fillColor: [0, 55, 184] },
  });

  const afterMonthly = (doc as any).lastAutoTable.finalY + 16;
  autoTable(doc, {
    startY: afterMonthly,
    head: [["Tanggal", "Agen", "Outlet", "Pembeli", "Produk", "Jml", "Harga Agen / HPP", "Sumber Harga", "Total"]],
    body: rows.map((r) => [
      r.tanggal || "-",
      r.agent_name,
      r.outlet_name,
      r.nama_pelanggan,
      r.nama_produk,
      r.jumlah,
      formatRp(r.harga_jual),
      r.hpp_source,
      formatRp(r.total_harga),
    ]),
    styles: { fontSize: 7 },
    headStyles: { fillColor: [24, 24, 27] },
    columnStyles: { 5: { halign: "right" }, 6: { halign: "right" }, 8: { halign: "right" } },
    didDrawPage: () => {
      const n = (doc as any).internal.getNumberOfPages();
      doc.setFontSize(8);
      doc.setTextColor(120);
      doc.text(
        `GASkeun — PT Pertamina Patra Niaga Sales Area Retail Bandung · Halaman ${n}`,
        pageW / 2,
        doc.internal.pageSize.getHeight() - 20,
        { align: "center" }
      );
      doc.setTextColor(0);
    },
  });

  doc.save(`Laporan_Penjualan_LPG_NPSO_${stamp()}.pdf`);
}
