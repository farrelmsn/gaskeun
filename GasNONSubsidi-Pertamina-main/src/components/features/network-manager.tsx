"use client";

import * as React from "react";
import {
  RiAddLine,
  RiArrowLeftLine,
  RiBuildingLine,
  RiDeleteBinLine,
  RiEdit2Line,
  RiEyeLine,
  RiMapPin2Line,
  RiPhoneLine,
  RiSearchLine,
  RiStore2Line,
  RiTimeLine,
  RiCheckLine,
  RiAlertLine,
} from "react-icons/ri";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NumberField, NumberFieldDecrement, NumberFieldGroup, NumberFieldIncrement, NumberFieldInput } from "@/components/ui/number-field";
import { PhoneInput } from "@/components/ui/phone-input";
import { SaveProgressOverlay } from "@/components/ui/save-progress-overlay";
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
import { SmartAddressPinPicker } from "@/components/map/SmartAddressPinPicker";
import { isWithinBandungRayaTerritory } from "@/lib/geocodingService";
import { buildSalesRows, formatRp, summarize } from "@/lib/salesReport";
import { supabase } from "@/lib/supabaseClient";
import {
  createAgentInDb,
  createOutletByPertaminaInDb,
  createUserAccountInDb,
  deleteAgentInDb,
  deleteOutletInDb,
  approveAgentInDb,
  reviewAgentInDb,
  saveInventoryBalancesToDb,
  updateAgentByPertaminaInDb,
  updateOutletByPertaminaInDb,
} from "@/lib/supabaseService";
import type { MitraAgen, Outlet } from "@/types";

/* -------------------------------------------------------------------------- */
/* shared                                                                     */
/* -------------------------------------------------------------------------- */

export type NetworkView =
  | { mode: "list" }
  | { mode: "detail"; id: number }
  | { mode: "form"; id?: number };

interface ManagerProps {
  mitras: MitraAgen[];
  outlets: Outlet[];
  view: NetworkView;
  onViewChange: (view: NetworkView) => void;
  /** Jump to the other manager (e.g. agent detail → outlet detail). */
  onGoTo: (nav: "manage-agents" | "manage-outlets", view: NetworkView) => void;
  onRefresh: () => Promise<void> | void;
}

const REGIONS = [
  "Kota Bandung",
  "Kabupaten Bandung",
  "Kota Cimahi",
  "Kabupaten Bandung Barat",
  "Kabupaten Sumedang",
  "Kabupaten Garut",
];

const PHONE_RE = /^\+?\d{9,15}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function FieldRow({
  label,
  error,
  children,
  className,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex flex-col gap-1 ${className || ""}`} data-invalid={error ? true : undefined}>
      <Label className="text-xs font-bold text-slate-700">{label}</Label>
      {children}
      {error && <span className="text-[11px] font-medium text-destructive">{error}</span>}
    </div>
  );
}

function PageHeader({
  title,
  subtitle,
  onBack,
  actions,
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        {onBack && (
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={onBack}
            aria-label="Kembali"
            className="rounded-lg"
          >
            <RiArrowLeftLine />
          </Button>
        )}
        <div>
          <h3 className="font-bold text-base text-[#1D2939]">{title}</h3>
          {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex items-center gap-2 flex-wrap">{actions}</div>}
    </div>
  );
}

function InfoGrid({ items }: { items: { label: string; value: React.ReactNode }[] }) {
  return (
    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
      {items.map((it) => (
        <div key={it.label} className="flex flex-col gap-0.5">
          <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            {it.label}
          </dt>
          <dd className="text-sm font-semibold text-slate-800 break-words">{it.value || "-"}</dd>
        </div>
      ))}
    </dl>
  );
}

const card = "bg-white rounded-2xl border border-[#EAECF0] shadow-2xs";

const statusBadge = (status: string) =>
  status === "Aktif" || status === "Valid"
    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
    : status === "Pending_Approval" || status === "Baru" || status === "Perlu Review"
    ? "bg-amber-50 text-amber-800 border-amber-200"
    : "bg-slate-100 text-slate-600 border-slate-200";

/* -------------------------------------------------------------------------- */
/* AGENTS                                                                     */
/* -------------------------------------------------------------------------- */

export function AgentManager({ mitras, outlets, view, onViewChange, onGoTo, onRefresh }: ManagerProps) {
  const [query, setQuery] = React.useState("");
  const [region, setRegion] = React.useState("all");
  const [statusFilter, setStatusFilter] = React.useState<"all" | "Baru" | "Perlu Review" | "Valid">("all");
  const [actingId, setActingId] = React.useState<number | null>(null);
  const [toDelete, setToDelete] = React.useState<MitraAgen | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  const baruCount = React.useMemo(() => mitras.filter((m) => m.status === "Baru").length, [mitras]);
  const reviewCount = React.useMemo(() => mitras.filter((m) => m.status === "Perlu Review").length, [mitras]);
  const validCount = React.useMemo(() => mitras.filter((m) => m.status === "Valid").length, [mitras]);

  const handleApproveAgent = async (agent: MitraAgen) => {
    setActingId(agent.mitra_id);
    try {
      const res = await approveAgentInDb(agent.mitra_id);
      if (res.success) {
        toast.success("Kemitraan Disetujui", `${agent.nama_agen} telah disetujui resmi dan statusnya kini Aktif.`);
        await onRefresh();
      } else {
        toast.error("Gagal Menyetujui Agen", res.error);
      }
    } catch (err: any) {
      toast.error("Gagal Menyetujui Agen", err?.message);
    } finally {
      setActingId(null);
    }
  };

  const handleReviewAgent = async (agent: MitraAgen) => {
    setActingId(agent.mitra_id);
    try {
      const res = await reviewAgentInDb(agent.mitra_id, "Memerlukan peninjauan berkas fisik atau verifikasi gudang lapangan.");
      if (res.success) {
        toast.success("Permintaan Review Terkirim", `${agent.nama_agen} ditandai memerlukan peninjauan verifikasi tambahan.`);
        await onRefresh();
      } else {
        toast.error("Gagal Mengubah Status", res.error);
      }
    } catch (err: any) {
      toast.error("Gagal Mengubah Status", err?.message);
    } finally {
      setActingId(null);
    }
  };

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return mitras.filter(
      (m) =>
        (region === "all" || m.kota_kab === region) &&
        (statusFilter === "all" || m.status === statusFilter) &&
        (!q ||
          `${m.nama_agen} ${m.nama_manager} ${m.kode_agen || ""} ${m.kecamatan}`
            .toLowerCase()
            .includes(q))
    );
  }, [mitras, query, region, statusFilter]);

  const outletCount = (id: number) => outlets.filter((o) => o.mitra_id === id).length;

  const confirmDelete = async () => {
    if (!toDelete) return;
    if (outletCount(toDelete.mitra_id) > 0) {
      toast.error(
        "Agen tidak dapat dihapus",
        `${toDelete.nama_agen} masih membina ${outletCount(toDelete.mitra_id)} outlet. Pindahkan atau hapus outlet binaan terlebih dahulu.`
      );
      setToDelete(null);
      return;
    }
    setDeleting(true);
    try {
      await deleteAgentInDb(toDelete.mitra_id, toDelete.nama_agen);
      toast.success("Data agen berhasil dihapus", toDelete.nama_agen);
      await onRefresh();
      if (view.mode !== "list") onViewChange({ mode: "list" });
    } catch (err) {
      toast.error("Gagal menghapus agen", err instanceof Error ? err.message : undefined);
    } finally {
      setDeleting(false);
      setToDelete(null);
    }
  };

  const deleteDialog = (
    <AlertDialog open={Boolean(toDelete)} onOpenChange={(o) => !o && setToDelete(null)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Hapus data agen?</AlertDialogTitle>
          <AlertDialogDescription>
            Data <strong>{toDelete?.nama_agen}</strong> beserta stok gudangnya akan dihapus
            dari sistem. Tindakan ini tidak dapat dibatalkan.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Batal</AlertDialogCancel>
          <AlertDialogAction
            disabled={deleting}
            onClick={confirmDelete}
            className="bg-destructive text-white hover:bg-destructive/90"
          >
            {deleting ? "Menghapus..." : "Ya, Hapus"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );

  /* ---------------- FORM ---------------- */
  if (view.mode === "form") {
    const editing = view.id ? mitras.find((m) => m.mitra_id === view.id) : undefined;
    return (
      <AgentForm
        key={view.id ?? "new"}
        agent={editing}
        onCancel={() =>
          onViewChange(editing ? { mode: "detail", id: editing.mitra_id } : { mode: "list" })
        }
        onSaved={async (id) => {
          await onRefresh();
          onViewChange(id ? { mode: "detail", id } : { mode: "list" });
        }}
      />
    );
  }

  /* ---------------- DETAIL ---------------- */
  if (view.mode === "detail") {
    const agent = mitras.find((m) => m.mitra_id === view.id);
    if (!agent) {
      return (
        <div className={`${card} p-8 text-center text-sm text-slate-500`}>
          Data agen tidak ditemukan atau sudah dihapus.
          <div className="mt-3">
            <Button variant="outline" size="sm" onClick={() => onViewChange({ mode: "list" })}>
              Kembali ke Daftar Agen
            </Button>
          </div>
        </div>
      );
    }
    const bound = outlets.filter((o) => Number(o.mitra_id) === Number(agent.mitra_id));
    const sales = summarize(buildSalesRows([agent], bound));

    return (
      <div className="flex flex-col gap-6">
        <div className={`${card} p-5 sm:p-6 flex flex-col gap-5`}>
          <PageHeader
            title={agent.nama_agen}
            subtitle={`${agent.kode_agen || "Agen"} · ${agent.kota_kab}`}
            onBack={() => onViewChange({ mode: "list" })}
            actions={
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onViewChange({ mode: "form", id: agent.mitra_id })}
                  className="text-xs font-bold rounded-lg gap-1.5"
                >
                  <RiEdit2Line /> Ubah Data
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setToDelete(agent)}
                  className="text-xs font-bold rounded-lg gap-1.5 text-red-600 border-red-200 hover:bg-red-50"
                >
                  <RiDeleteBinLine /> Hapus
                </Button>
              </>
            }
          />
          {agent.status !== "Valid" && (
            <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/70 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-amber-100 text-amber-700 shrink-0">
                  <RiAlertLine className="size-5" />
                </div>
                <div>
                  <div className="text-xs font-bold text-amber-900">
                    Pengajuan Kemitraan Menunggu Persetujuan Pertamina
                  </div>
                  <p className="text-[11px] text-amber-800 leading-relaxed">
                    Status data agen saat ini: <strong className="font-bold">{agent.status}</strong>. Periksa kelengkapan kapasitas gudang, wilayah operasional, dan kontak PIC manager sebelum menyetujui kemitraan resmi.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                {agent.status === "Baru" && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={actingId === agent.mitra_id}
                    onClick={() => handleReviewAgent(agent)}
                    className="text-xs font-bold bg-white text-amber-800 border-amber-300 hover:bg-amber-100 rounded-lg gap-1.5"
                  >
                    <RiTimeLine className="size-3.5" /> Minta Review
                  </Button>
                )}
                <Button
                  type="button"
                  size="sm"
                  disabled={actingId === agent.mitra_id}
                  onClick={() => handleApproveAgent(agent)}
                  className="text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg gap-1.5 shadow-xs"
                >
                  <RiCheckLine className="size-3.5" /> Setujui Kemitraan
                </Button>
              </div>
            </div>
          )}
          <InfoGrid
            items={[
              { label: "Penanggung Jawab (PIC)", value: agent.nama_manager },
              { label: "Kontak", value: agent.no_hp_manager },
              { label: "Email", value: agent.email_agen },
              { label: "Jam Operasional", value: agent.jam_operasional },
              { label: "Kapasitas Gudang", value: `${(agent.kapasitas_gudang_tabung || 0).toLocaleString("id-ID")} tabung` },
              { label: "Sold To", value: agent.sold_to },
              { label: "Alamat", value: `${agent.alamat_lengkap}, ${agent.kelurahan}, ${agent.kecamatan}, ${agent.kota_kab} ${agent.kode_pos}` },
              {
                label: "Koordinat",
                value: (
                  <a
                    href={`https://www.google.com/maps?q=${agent.latitude},${agent.longitude}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#0037B8] hover:underline inline-flex items-center gap-1"
                  >
                    <RiMapPin2Line className="size-3.5" />
                    {Number(agent.latitude).toFixed(5)}, {Number(agent.longitude).toFixed(5)}
                  </a>
                ),
              },
              { label: "Status Data", value: <Badge className={`${statusBadge(agent.status)} text-[10px] font-bold`}>{agent.status}</Badge> },
              { label: "Outlet Binaan", value: `${bound.length} outlet` },
            ]}
          />
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { l: "Stok Siap Kirim", v: `${(agent.total_ready_stock || 0).toLocaleString("id-ID")} Tbg` },
            { l: "Tabung Kosong", v: `${(agent.total_empty_stock || 0).toLocaleString("id-ID")} Tbg` },
            { l: "Tabung Rusak", v: `${(agent.total_quarantined_stock || 0).toLocaleString("id-ID")} Tbg` },
            { l: "Penjualan Pangkalan Binaan", v: formatRp(sales.revenue) },
          ].map((c) => (
            <div key={c.l} className={`${card} p-5 flex flex-col gap-1`}>
              <span className="text-xs font-bold uppercase text-slate-500">{c.l}</span>
              <span className="text-xl font-black text-[#1D2939]">{c.v}</span>
            </div>
          ))}
        </div>

        <div className={`${card} overflow-hidden`}>
          <div className="p-4 border-b border-[#EAECF0]">
            <h4 className="font-bold text-sm text-[#1D2939]">Stok Gudang per Produk</h4>
          </div>
          <Table>
            <TableHeader>
              <TableRow className="bg-[#F9FAFB]">
                <TableHead className="text-xs uppercase font-bold text-slate-500">Produk</TableHead>
                <TableHead className="text-xs uppercase font-bold text-slate-500 text-right">Siap Jual</TableHead>
                <TableHead className="text-xs uppercase font-bold text-slate-500 text-right">Kosong</TableHead>
                <TableHead className="text-xs uppercase font-bold text-slate-500 text-right">Rusak</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(agent.inventory || []).map((i) => (
                <TableRow key={i.product_id} className="text-xs">
                  <TableCell className="font-semibold">{i.nama_produk}</TableCell>
                  <TableCell className="text-right font-mono">{i.stock_ready}</TableCell>
                  <TableCell className="text-right font-mono">{i.stock_empty}</TableCell>
                  <TableCell className="text-right font-mono text-red-600">{i.stock_quarantined}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        <div className={`${card} overflow-hidden`}>
          <div className="p-4 border-b border-[#EAECF0] flex items-center justify-between">
            <h4 className="font-bold text-sm text-[#1D2939]">Outlet Binaan ({bound.length})</h4>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => onGoTo("manage-outlets", { mode: "form" })}
              className="text-xs font-bold rounded-lg gap-1.5"
            >
              <RiAddLine /> Tambah Outlet
            </Button>
          </div>
          <Table>
            <TableHeader>
              <TableRow className="bg-[#F9FAFB]">
                <TableHead className="text-xs uppercase font-bold text-slate-500">Outlet</TableHead>
                <TableHead className="text-xs uppercase font-bold text-slate-500">Kecamatan</TableHead>
                <TableHead className="text-xs uppercase font-bold text-slate-500 text-right">Stok Ready</TableHead>
                <TableHead className="text-xs uppercase font-bold text-slate-500">Status</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {bound.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-xs text-slate-500 py-8">
                    Agen ini belum membina outlet.
                  </TableCell>
                </TableRow>
              ) : (
                bound.map((o) => (
                  <TableRow key={o.outlet_id} className="text-xs">
                    <TableCell className="font-semibold">{o.nama_outlet}</TableCell>
                    <TableCell>{o.kecamatan}</TableCell>
                    <TableCell className="text-right font-mono">{o.total_ready_stock || 0}</TableCell>
                    <TableCell>
                      <Badge className={`${statusBadge(o.status_outlet)} text-[10px] font-bold`}>
                        {o.status_outlet === "Pending_Approval" ? "Menunggu Verifikasi" : o.status_outlet}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => onGoTo("manage-outlets", { mode: "detail", id: o.outlet_id! })}
                        className="text-xs font-bold gap-1"
                      >
                        <RiEyeLine /> Detail
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
        {deleteDialog}
      </div>
    );
  }

  /* ---------------- LIST ---------------- */
  return (
    <div className="flex flex-col gap-6">
      <div className={`${card} p-5 sm:p-6 flex flex-col gap-4`}>
        <PageHeader
          title="Pengelolaan Data Agen"
          subtitle={`${mitras.length} agen terdaftar di Sales Area Retail Bandung`}
          actions={
            <Button
              type="button"
              size="sm"
              onClick={() => onViewChange({ mode: "form" })}
              className="bg-[#18181B] hover:bg-slate-800 text-white text-xs font-bold rounded-lg gap-1.5"
            >
              <RiAddLine /> Tambah Agen
            </Button>
          }
        />

        {/* Filter Antrean Status Persetujuan */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-100">
          <button
            type="button"
            onClick={() => setStatusFilter("all")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
              statusFilter === "all"
                ? "bg-[#18181B] text-white shadow-xs"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            <span>Semua</span>
            <span
              className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                statusFilter === "all" ? "bg-white/20 text-white" : "bg-slate-200 text-slate-700"
              }`}
            >
              {mitras.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter("Baru")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
              statusFilter === "Baru"
                ? "bg-amber-600 text-white shadow-xs"
                : "bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200"
            }`}
          >
            <span>Menunggu Persetujuan (Baru)</span>
            {baruCount > 0 && (
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                  statusFilter === "Baru" ? "bg-white/30 text-white" : "bg-amber-200 text-amber-900"
                }`}
              >
                {baruCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter("Perlu Review")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
              statusFilter === "Perlu Review"
                ? "bg-blue-600 text-white shadow-xs"
                : "bg-blue-50 text-blue-800 hover:bg-blue-100 border border-blue-200"
            }`}
          >
            <span>Perlu Review</span>
            {reviewCount > 0 && (
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                  statusFilter === "Perlu Review" ? "bg-white/30 text-white" : "bg-blue-200 text-blue-900"
                }`}
              >
                {reviewCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter("Valid")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
              statusFilter === "Valid"
                ? "bg-emerald-600 text-white shadow-xs"
                : "bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200"
            }`}
          >
            <span>Aktif</span>
            <span
              className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                statusFilter === "Valid" ? "bg-white/30 text-white" : "bg-emerald-200 text-emerald-900"
              }`}
            >
              {validCount}
            </span>
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <RiSearchLine className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-slate-400" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama agen, PIC, kode, kecamatan..."
              className="pl-8.5 h-9 text-xs rounded-lg"
            />
          </div>
          <Select value={region} onValueChange={(v) => v && setRegion(v)}>
            <SelectTrigger className="h-9 text-xs rounded-lg sm:w-56">
              <SelectValue>{region === "all" ? "Semua Wilayah" : region}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Wilayah</SelectItem>
              {REGIONS.map((r) => (
                <SelectItem key={r} value={r}>
                  {r}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className={`${card} overflow-hidden`}>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-[#F9FAFB]">
                <TableHead className="text-xs uppercase font-bold text-slate-500">Agen</TableHead>
                <TableHead className="text-xs uppercase font-bold text-slate-500">Wilayah</TableHead>
                <TableHead className="text-xs uppercase font-bold text-slate-500">PIC & Kontak</TableHead>
                <TableHead className="text-xs uppercase font-bold text-slate-500 text-right">Outlet</TableHead>
                <TableHead className="text-xs uppercase font-bold text-slate-500 text-right">Stok Ready</TableHead>
                <TableHead className="text-xs uppercase font-bold text-slate-500">Status</TableHead>
                <TableHead className="text-xs uppercase font-bold text-slate-500 text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-xs text-slate-500 py-10">
                    Tidak ada agen yang cocok dengan pencarian.
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((m) => (
                  <TableRow key={m.mitra_id} className="text-xs">
                    <TableCell>
                      <div className="font-bold text-[#1D2939]">{m.nama_agen}</div>
                      <div className="font-mono text-[10px] text-slate-400">{m.kode_agen || `ID ${m.mitra_id}`}</div>
                    </TableCell>
                    <TableCell>
                      {m.kota_kab}
                      <div className="text-[11px] text-slate-400">{m.kecamatan}</div>
                    </TableCell>
                    <TableCell>
                      <div className="font-semibold">{m.nama_manager}</div>
                      <div className="text-[11px] text-slate-500 inline-flex items-center gap-1">
                        <RiPhoneLine className="size-3" />
                        {m.no_hp_manager}
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-mono">{outletCount(m.mitra_id)}</TableCell>
                    <TableCell className="text-right font-mono font-bold text-[#0037B8]">
                      {(m.total_ready_stock || 0).toLocaleString("id-ID")}
                    </TableCell>
                    <TableCell>
                      <Badge className={`${statusBadge(m.status)} text-[10px] font-bold`}>{m.status}</Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-1 flex-wrap">
                        {m.status !== "Valid" && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={actingId === m.mitra_id}
                            onClick={() => handleApproveAgent(m)}
                            className="h-7 px-2 text-[11px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border-emerald-200 rounded-md gap-1"
                            title="Setujui Kemitraan Agen"
                          >
                            <RiCheckLine className="size-3" />
                            <span>Setujui</span>
                          </Button>
                        )}
                        {m.status === "Baru" && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={actingId === m.mitra_id}
                            onClick={() => handleReviewAgent(m)}
                            className="h-7 px-2 text-[11px] font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 border-amber-200 rounded-md gap-1"
                            title="Tandai Perlu Review"
                          >
                            <RiTimeLine className="size-3" />
                            <span>Review</span>
                          </Button>
                        )}
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          title="Lihat detail"
                          aria-label="Lihat detail"
                          onClick={() => onViewChange({ mode: "detail", id: m.mitra_id })}
                        >
                          <RiEyeLine />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          title="Ubah"
                          aria-label="Ubah"
                          onClick={() => onViewChange({ mode: "form", id: m.mitra_id })}
                        >
                          <RiEdit2Line />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          title="Hapus"
                          aria-label="Hapus"
                          onClick={() => setToDelete(m)}
                          className="text-red-600 hover:bg-red-50"
                        >
                          <RiDeleteBinLine />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
      {deleteDialog}
    </div>
  );
}

function parseOperationalHours(raw?: string) {
  const match = (raw || "").match(/(\d{1,2}:\d{2})\s*[-–]\s*(\d{1,2}:\d{2})/);
  return {
    open: match ? match[1].padStart(5, "0") : "07:00",
    close: match ? match[2].padStart(5, "0") : "20:00",
  };
}

/* ---------------- Agent form (create + update) ---------------- */

function AgentForm({
  agent,
  onCancel,
  onSaved,
}: {
  agent?: MitraAgen;
  onCancel: () => void;
  onSaved: (id?: number) => void | Promise<void>;
}) {
  const initHours = parseOperationalHours(agent?.jam_operasional);
  const [f, setF] = React.useState({
    nama_agen: agent?.nama_agen || "",
    nama_manager: agent?.nama_manager || "",
    no_hp_manager: agent?.no_hp_manager || "",
    email_agen: agent?.email_agen || "",
    password_akun: "",
    kota_kab: agent?.kota_kab || "Kota Bandung",
    kecamatan: agent?.kecamatan || "",
    kelurahan: agent?.kelurahan || "",
    kode_pos: agent?.kode_pos || "",
    alamat_lengkap: agent?.alamat_lengkap || "",
    jam_buka: initHours.open,
    jam_tutup: initHours.close,
    kapasitas: String(agent?.kapasitas_gudang_tabung ?? 1500),
    sppbe_asal: agent?.sppbe_asal || "SPPBE Gedebage Bandung",
    lat: String(agent?.latitude ?? "-6.9175"),
    lng: String(agent?.longitude ?? "107.6191"),
  });
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [saving, setSaving] = React.useState(false);
  const [progressOpen, setProgressOpen] = React.useState(false);
  const [saveStep, setSaveStep] = React.useState(0);
  const set = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));

  const saveSteps = ["Menyiapkan data", "Menyimpan data", "Sinkronisasi data"];

  const validate = () => {
    const e: Record<string, string> = {};
    if (!f.nama_agen.trim()) e.nama_agen = "Nama perusahaan agen wajib diisi.";
    if (!f.nama_manager.trim()) e.nama_manager = "Nama manajer area wajib diisi.";
    if (!PHONE_RE.test(f.no_hp_manager.replace(/[\s-]/g, "")))
      e.no_hp_manager = "Nomor telepon harus 9–15 digit.";
    if (!EMAIL_RE.test(f.email_agen.trim())) e.email_agen = "Format email tidak valid.";
    if (!agent && (!f.password_akun || f.password_akun.length < 6)) {
      e.password_akun = "Password akun sistem minimal 6 karakter.";
    }
    if (!f.alamat_lengkap.trim()) e.alamat_lengkap = "Alamat lengkap wajib diisi.";
    if (!/^\d{2}:\d{2}$/.test(f.jam_buka) || !/^\d{2}:\d{2}$/.test(f.jam_tutup))
      e.jam = "Format jam HH:MM.";
    else if (f.jam_buka >= f.jam_tutup) e.jam = "Jam buka harus sebelum jam tutup.";
    const cap = Number(f.kapasitas);
    if (!Number.isFinite(cap) || cap < 0) e.kapasitas = "Kapasitas harus angka ≥ 0.";
    const lat = Number(f.lat);
    const lng = Number(f.lng);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90) e.lat = "Latitude tidak valid.";
    if (!Number.isFinite(lng) || lng < -180 || lng > 180) e.lng = "Longitude tidak valid.";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!validate()) {
      toast.error("Data belum valid", "Periksa kembali isian yang ditandai merah.");
      return;
    }
    setSaving(true);
    setProgressOpen(true);
    setSaveStep(0);
    const jamOperasional = `${f.jam_buka} – ${f.jam_tutup} WIB`;
    try {
      // Step 0: persiapan data
      setSaveStep(1);
      if (agent) {
        await updateAgentByPertaminaInDb({
          mitra_id: agent.mitra_id,
          nama_agen: f.nama_agen.trim(),
          nama_manager: f.nama_manager.trim(),
          no_hp_manager: f.no_hp_manager.trim(),
          email_agen: f.email_agen.trim(),
          kota_kab: f.kota_kab,
          kecamatan: f.kecamatan.trim(),
          kelurahan: f.kelurahan.trim(),
          kode_pos: f.kode_pos.trim(),
          alamat_lengkap: f.alamat_lengkap.trim(),
          jam_operasional: jamOperasional,
          kapasitas_gudang_tabung: Number(f.kapasitas),
          sppbe_asal: f.sppbe_asal,
          latitude: Number(f.lat),
          longitude: Number(f.lng),
        });
        toast.success("Data agen berhasil diperbarui", f.nama_agen);
        await onSaved(agent.mitra_id);
      } else {
        // Step 1: buat akun login
        const createdUser = await createUserAccountInDb({
          nama_lengkap: f.nama_manager.trim() || f.nama_agen.trim(),
          email: f.email_agen.trim(),
          no_telepon: f.no_hp_manager.trim(),
          role: "Agent",
          password: f.password_akun,
          is_active: true,
        });
        const resolvedUserId = createdUser?.data?.id || null;
        setSaveStep(2);
        const kode = `AGN-${f.kota_kab.slice(0, 3).toUpperCase()}-${Math.floor(100 + Math.random() * 899)}`;
        const res = await createAgentInDb({
          nama_agen: f.nama_agen.trim(),
          kode_agen: kode,
          kota_kab: f.kota_kab,
          keagenan: `Agen Resmi LPG Non-Subsidi Wilayah ${f.kota_kab}`,
          sold_to: `SLD-${Math.floor(1000 + Math.random() * 8999)}`,
          nama_manager: f.nama_manager.trim(),
          no_hp_manager: f.no_hp_manager.trim(),
          email_agen: f.email_agen.trim(),
          kapasitas_gudang_tabung: Number(f.kapasitas),
          kuota_bulanan_tabung: 8000,
          sppbe_asal: f.sppbe_asal,
          jam_operasional: jamOperasional,
          nama_jalan: f.alamat_lengkap.trim(),
          kecamatan: f.kecamatan.trim() || f.kota_kab,
          kelurahan: f.kelurahan.trim() || f.kota_kab,
          kode_pos: f.kode_pos.trim() || "40111",
          provinsi: "JAWA BARAT",
          alamat_lengkap: f.alamat_lengkap.trim(),
          latitude: Number(f.lat),
          longitude: Number(f.lng),
          status: "Valid",
          ...(resolvedUserId ? { user_id: resolvedUserId } : {}),
        });
        if (!res.success || !res.data?.mitra_id) {
          throw new Error(res.error || "Server tidak mengembalikan data agen baru.");
        }
        setSaveStep(3);
        if (resolvedUserId) {
          await supabase.from("mitra").update({ user_id: resolvedUserId }).eq("mitra_id", res.data.mitra_id);
          await supabase.from("users").update({ linked_mitra_id: res.data.mitra_id }).eq("id", resolvedUserId);
        }
        await saveInventoryBalancesToDb({
          ownerType: "Agent",
          ownerId: Number(res.data.mitra_id),
          items: [
            { product_id: 1, stock_ready: 0, stock_empty: 0, stock_quarantined: 0, kapasitas_target: 0 },
            { product_id: 2, stock_ready: 0, stock_empty: 0, stock_quarantined: 0, kapasitas_target: 0 },
            { product_id: 3, stock_ready: 0, stock_empty: 0, stock_quarantined: 0, kapasitas_target: 0 },
            { product_id: 4, stock_ready: 0, stock_empty: 0, stock_quarantined: 0, kapasitas_target: 0 },
          ],
        });
        toast.success("Agen baru berhasil ditambahkan", f.nama_agen);
        await onSaved(Number(res.data.mitra_id));
      }
    } catch (err) {
      toast.error(
        agent ? "Gagal memperbarui agen" : "Gagal menambahkan agen",
        err instanceof Error ? err.message : "Terjadi kesalahan."
      );
    } finally {
      setSaving(false);
      setProgressOpen(false);
    }
  };

  return (
    <>
      <form onSubmit={submit} className={`${card} p-5 sm:p-6 flex flex-col gap-5`} noValidate>
      <PageHeader
        title={agent ? `Ubah Data Agen — ${agent.nama_agen}` : "Tambah Agen Baru"}
        subtitle="Data tampil di Peta Publik dan Peta Persebaran Wilayah Pertamina."
        onBack={onCancel}
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <FieldRow label="Nama Perusahaan Agen" error={errors.nama_agen}>
          <Input value={f.nama_agen} aria-invalid={!!errors.nama_agen} onChange={(e) => set("nama_agen")(e.target.value)} className="h-9 text-xs rounded-lg" />
        </FieldRow>
        <FieldRow label="Nama PIC / Manajer Area" error={errors.nama_manager}>
          <Input value={f.nama_manager} aria-invalid={!!errors.nama_manager} onChange={(e) => set("nama_manager")(e.target.value)} className="h-9 text-xs rounded-lg" />
        </FieldRow>
        <FieldRow label="Nomor WhatsApp / Telepon" error={errors.no_hp_manager}>
          <PhoneInput
            defaultCountry="ID"
            value={f.no_hp_manager}
            aria-invalid={!!errors.no_hp_manager}
            onChange={(val) => set("no_hp_manager")(val)}
            placeholder="812 3456 7890"
          />
        </FieldRow>
        <FieldRow label="Email Resmi" error={errors.email_agen}>
          <Input type="email" value={f.email_agen} aria-invalid={!!errors.email_agen} onChange={(e) => set("email_agen")(e.target.value)} className="h-9 text-xs rounded-lg" />
        </FieldRow>
        {!agent && (
          <FieldRow label="Password Akun Sistem" error={errors.password_akun}>
            <Input
              type="password"
              placeholder="Minimal 6 karakter..."
              value={f.password_akun}
              aria-invalid={!!errors.password_akun}
              onChange={(e) => set("password_akun")(e.target.value)}
              className="h-9 text-xs rounded-lg"
            />
          </FieldRow>
        )}
        <FieldRow label="Wilayah Operasional">
          <Select value={f.kota_kab} onValueChange={(v) => v && set("kota_kab")(v)}>
            <SelectTrigger className="h-9 text-xs rounded-lg w-full">
              <SelectValue>{f.kota_kab}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {REGIONS.map((r) => (
                <SelectItem key={r} value={r}>{r}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FieldRow>
        <FieldRow label="Jam Operasional" error={errors.jam}>
          <div className="grid grid-cols-2 gap-2">
            <Input
              type="time"
              value={f.jam_buka}
              aria-invalid={!!errors.jam}
              onChange={(e) => set("jam_buka")(e.target.value)}
              className="h-9 text-xs rounded-lg"
            />
            <Input
              type="time"
              value={f.jam_tutup}
              aria-invalid={!!errors.jam}
              onChange={(e) => set("jam_tutup")(e.target.value)}
              className="h-9 text-xs rounded-lg"
            />
          </div>
        </FieldRow>
        <FieldRow label="Kapasitas Gudang (tabung)" error={errors.kapasitas}>
          <NumberField
            value={Number(f.kapasitas) || 0}
            onValueChange={(val) => set("kapasitas")(String(val ?? 0))}
            min={0}
            step={50}
          >
            <NumberFieldGroup aria-invalid={!!errors.kapasitas}>
              <NumberFieldInput className="font-mono text-xs" />
              <NumberFieldDecrement />
              <NumberFieldIncrement />
            </NumberFieldGroup>
          </NumberField>
        </FieldRow>
        <FieldRow label="SPPBE Induk">
          <Input value={f.sppbe_asal} onChange={(e) => set("sppbe_asal")(e.target.value)} className="h-9 text-xs rounded-lg" />
        </FieldRow>
      </div>

      <FieldRow label="Lokasi Gudang / Kantor Agen" error={errors.alamat_lengkap || errors.lat || errors.lng}>
        <SmartAddressPinPicker
          variant="agen"
          compact
          mapHeight="260px"
          address={f.alamat_lengkap}
          onAddressChange={set("alamat_lengkap")}
          kecamatan={f.kecamatan}
          onKecamatanChange={set("kecamatan")}
          kelurahan={f.kelurahan}
          onKelurahanChange={set("kelurahan")}
          kotaKabupaten={f.kota_kab}
          onKotaKabupatenChange={set("kota_kab")}
          kodePos={f.kode_pos}
          onKodePosChange={set("kode_pos")}
          latitude={f.lat}
          onLatitudeChange={set("lat")}
          longitude={f.lng}
          onLongitudeChange={set("lng")}
        />
      </FieldRow>

      <div className="flex items-center justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel} className="text-xs font-bold rounded-lg">
          Batal
        </Button>
        <Button type="submit" disabled={saving} className="bg-[#18181B] hover:bg-slate-800 text-white text-xs font-bold rounded-lg">
          {saving ? "Menyimpan..." : agent ? "Simpan Perubahan" : "Simpan Agen"}
        </Button>
      </div>
      </form>
      <SaveProgressOverlay open={progressOpen} step={saveStep} steps={saveSteps} />
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* OUTLETS                                                                    */
/* -------------------------------------------------------------------------- */

const OUTLET_STATUSES = ["Aktif", "Pending_Approval", "Ditolak", "Tidak Aktif"] as const;

export function OutletManager({ mitras, outlets, view, onViewChange, onGoTo, onRefresh }: ManagerProps) {
  const [query, setQuery] = React.useState("");
  const [status, setStatus] = React.useState("all");
  const [agentId, setAgentId] = React.useState("all");
  const [toDelete, setToDelete] = React.useState<Outlet | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return outlets.filter(
      (o) =>
        (status === "all" || o.status_outlet === status) &&
        (agentId === "all" || String(o.mitra_id) === agentId) &&
        (!q ||
          `${o.nama_outlet} ${o.nama_penanggungjawab} ${o.id_registrasi} ${o.kecamatan} ${o.nama_agen || ""}`
            .toLowerCase()
            .includes(q))
    );
  }, [outlets, query, status, agentId]);

  const confirmDelete = async () => {
    if (!toDelete?.outlet_id) return;
    setDeleting(true);
    try {
      await deleteOutletInDb(toDelete.outlet_id, toDelete.nama_outlet);
      toast.success("Data outlet berhasil dihapus", toDelete.nama_outlet);
      await onRefresh();
      if (view.mode !== "list") onViewChange({ mode: "list" });
    } catch (err) {
      toast.error("Gagal menghapus outlet", err instanceof Error ? err.message : undefined);
    } finally {
      setDeleting(false);
      setToDelete(null);
    }
  };

  const deleteDialog = (
    <AlertDialog open={Boolean(toDelete)} onOpenChange={(o) => !o && setToDelete(null)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Hapus data outlet?</AlertDialogTitle>
          <AlertDialogDescription>
            Data <strong>{toDelete?.nama_outlet}</strong> beserta stok pangkalannya akan
            dihapus dari sistem dan Peta Publik. Tindakan ini tidak dapat dibatalkan.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Batal</AlertDialogCancel>
          <AlertDialogAction
            disabled={deleting}
            onClick={confirmDelete}
            className="bg-destructive text-white hover:bg-destructive/90"
          >
            {deleting ? "Menghapus..." : "Ya, Hapus"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );

  /* ---------------- FORM ---------------- */
  if (view.mode === "form") {
    const editing = view.id ? outlets.find((o) => o.outlet_id === view.id) : undefined;
    return (
      <OutletForm
        key={view.id ?? "new"}
        outlet={editing}
        mitras={mitras}
        onCancel={() =>
          onViewChange(editing ? { mode: "detail", id: editing.outlet_id! } : { mode: "list" })
        }
        onSaved={async (id) => {
          await onRefresh();
          onViewChange(id ? { mode: "detail", id } : { mode: "list" });
        }}
      />
    );
  }

  /* ---------------- DETAIL ---------------- */
  if (view.mode === "detail") {
    const outlet = outlets.find((o) => o.outlet_id === view.id);
    if (!outlet) {
      return (
        <div className={`${card} p-8 text-center text-sm text-slate-500`}>
          Data outlet tidak ditemukan atau sudah dihapus.
          <div className="mt-3">
            <Button variant="outline" size="sm" onClick={() => onViewChange({ mode: "list" })}>
              Kembali ke Daftar Outlet
            </Button>
          </div>
        </div>
      );
    }
    const parent = mitras.find((m) => Number(m.mitra_id) === Number(outlet.mitra_id));
    const salesRows = buildSalesRows(parent ? [parent] : [], [outlet]);
    const sales = summarize(salesRows);

    return (
      <div className="flex flex-col gap-6">
        <div className={`${card} p-5 sm:p-6 flex flex-col gap-5`}>
          <PageHeader
            title={outlet.nama_outlet}
            subtitle={`${outlet.id_registrasi} · ${outlet.kecamatan}, ${outlet.kota_kabupaten}`}
            onBack={() => onViewChange({ mode: "list" })}
            actions={
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onViewChange({ mode: "form", id: outlet.outlet_id })}
                  className="text-xs font-bold rounded-lg gap-1.5"
                >
                  <RiEdit2Line /> Ubah Data
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setToDelete(outlet)}
                  className="text-xs font-bold rounded-lg gap-1.5 text-red-600 border-red-200 hover:bg-red-50"
                >
                  <RiDeleteBinLine /> Hapus
                </Button>
              </>
            }
          />
          <InfoGrid
            items={[
              { label: "Penanggung Jawab", value: outlet.nama_penanggungjawab },
              { label: "Kontak", value: outlet.no_hp_outlet },
              { label: "Email", value: outlet.email_outlet },
              { label: "Tipe Outlet", value: outlet.tipe_outlet || "Reguler" },
              {
                label: "Jam Operasional",
                value: (
                  <span className="inline-flex items-center gap-1">
                    <RiTimeLine className="size-3.5 text-slate-400" />
                    {outlet.jam_buka || "-"} – {outlet.jam_tutup || "-"}
                  </span>
                ),
              },
              { label: "Layanan Pesan Antar (PDS)", value: outlet.pds_active ? "Tersedia" : "Tidak tersedia" },
              {
                label: "Agen Pembina",
                value: parent ? (
                  <button
                    type="button"
                    onClick={() => onGoTo("manage-agents", { mode: "detail", id: parent.mitra_id })}
                    className="text-[#0037B8] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RiBuildingLine className="size-3.5" />
                    {parent.nama_agen}
                  </button>
                ) : (
                  outlet.nama_agen
                ),
              },
              { label: "Status", value: <Badge className={`${statusBadge(outlet.status_outlet)} text-[10px] font-bold`}>{outlet.status_outlet === "Pending_Approval" ? "Menunggu Verifikasi" : outlet.status_outlet}</Badge> },
              { label: "Alamat", value: `${outlet.alamat_lengkap}, ${outlet.kelurahan}, ${outlet.kecamatan}, ${outlet.kota_kabupaten} ${outlet.kode_pos}` },
              {
                label: "Koordinat",
                value: (
                  <a
                    href={`https://www.google.com/maps?q=${outlet.latitude},${outlet.longitude}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#0037B8] hover:underline inline-flex items-center gap-1"
                  >
                    <RiMapPin2Line className="size-3.5" />
                    {Number(outlet.latitude).toFixed(5)}, {Number(outlet.longitude).toFixed(5)}
                  </a>
                ),
              },
            ]}
          />
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { l: "Stok Siap Jual", v: `${outlet.total_ready_stock || 0} Tbg` },
            { l: "Tabung Kosong", v: `${outlet.total_empty_stock || 0} Tbg` },
            { l: "Tabung Rusak", v: `${outlet.total_quarantined_stock || 0} Tbg` },
            { l: "Catatan Penjualan Harian", v: formatRp(sales.revenue) },
          ].map((c) => (
            <div key={c.l} className={`${card} p-5 flex flex-col gap-1`}>
              <span className="text-xs font-bold uppercase text-slate-500">{c.l}</span>
              <span className="text-xl font-black text-[#1D2939]">{c.v}</span>
            </div>
          ))}
        </div>

        <div className={`${card} overflow-hidden`}>
          <div className="p-4 border-b border-[#EAECF0]">
            <h4 className="font-bold text-sm text-[#1D2939]">Stok & Harga Jual per Produk</h4>
          </div>
          <Table>
            <TableHeader>
              <TableRow className="bg-[#F9FAFB]">
                <TableHead className="text-xs uppercase font-bold text-slate-500">Produk</TableHead>
                <TableHead className="text-xs uppercase font-bold text-slate-500 text-right">Harga Jual</TableHead>
                <TableHead className="text-xs uppercase font-bold text-slate-500 text-right">Siap Jual</TableHead>
                <TableHead className="text-xs uppercase font-bold text-slate-500 text-right">Kosong</TableHead>
                <TableHead className="text-xs uppercase font-bold text-slate-500 text-right">Rusak</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(outlet.inventory || []).map((i) => (
                <TableRow key={i.product_id} className="text-xs">
                  <TableCell className="font-semibold">{i.nama_produk}</TableCell>
                  <TableCell className="text-right font-mono">{formatRp(i.harga_jual ?? i.harga_het)}</TableCell>
                  <TableCell className="text-right font-mono">{i.stock_ready}</TableCell>
                  <TableCell className="text-right font-mono">{i.stock_empty}</TableCell>
                  <TableCell className="text-right font-mono text-red-600">{i.stock_quarantined}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        <div className={`${card} overflow-hidden`}>
          <div className="p-4 border-b border-[#EAECF0]">
            <h4 className="font-bold text-sm text-[#1D2939]">
              Transaksi Penjualan Terakhir ({sales.transactions} total)
            </h4>
          </div>
          <Table>
            <TableHeader>
              <TableRow className="bg-[#F9FAFB]">
                <TableHead className="text-xs uppercase font-bold text-slate-500">Tanggal</TableHead>
                <TableHead className="text-xs uppercase font-bold text-slate-500">Pembeli</TableHead>
                <TableHead className="text-xs uppercase font-bold text-slate-500">Produk</TableHead>
                <TableHead className="text-xs uppercase font-bold text-slate-500 text-right">Jml</TableHead>
                <TableHead className="text-xs uppercase font-bold text-slate-500 text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {salesRows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-xs text-slate-500 py-8">
                    Outlet belum mengunggah catatan penjualan.
                  </TableCell>
                </TableRow>
              ) : (
                salesRows.slice(0, 5).map((r) => (
                  <TableRow key={r.key} className="text-xs">
                    <TableCell className="font-mono">{r.tanggal || "-"}</TableCell>
                    <TableCell>{r.nama_pelanggan}</TableCell>
                    <TableCell>{r.nama_produk}</TableCell>
                    <TableCell className="text-right">{r.jumlah}</TableCell>
                    <TableCell className="text-right font-mono font-bold">{formatRp(r.total_harga)}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
        {deleteDialog}
      </div>
    );
  }

  /* ---------------- LIST ---------------- */
  return (
    <div className="flex flex-col gap-6">
      <div className={`${card} p-5 sm:p-6 flex flex-col gap-4`}>
        <PageHeader
          title="Pengelolaan Data Outlet"
          subtitle={`${outlets.length} outlet terdaftar · ${outlets.filter((o) => o.status_outlet === "Aktif").length} aktif`}
          actions={
            <Button
              type="button"
              size="sm"
              disabled={mitras.length === 0}
              onClick={() => onViewChange({ mode: "form" })}
              className="bg-[#18181B] hover:bg-slate-800 text-white text-xs font-bold rounded-lg gap-1.5"
            >
              <RiAddLine /> Tambah Outlet
            </Button>
          }
        />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <RiSearchLine className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-slate-400" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari outlet, PIC, ID, kecamatan..."
              className="pl-8.5 h-9 text-xs rounded-lg"
            />
          </div>
          <Select value={status} onValueChange={(v) => v && setStatus(v)}>
            <SelectTrigger className="h-9 text-xs rounded-lg w-full">
              <SelectValue>
                {status === "all" ? "Semua Status" : status === "Pending_Approval" ? "Menunggu Verifikasi" : status}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Status</SelectItem>
              {OUTLET_STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {s === "Pending_Approval" ? "Menunggu Verifikasi" : s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={agentId} onValueChange={(v) => v && setAgentId(v)}>
            <SelectTrigger className="h-9 text-xs rounded-lg w-full">
              <SelectValue>
                {agentId === "all"
                  ? "Semua Agen Pembina"
                  : mitras.find((m) => String(m.mitra_id) === agentId)?.nama_agen}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Agen Pembina</SelectItem>
              {mitras.map((m) => (
                <SelectItem key={m.mitra_id} value={String(m.mitra_id)}>
                  {m.nama_agen}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className={`${card} overflow-hidden`}>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-[#F9FAFB]">
                <TableHead className="text-xs uppercase font-bold text-slate-500">Outlet</TableHead>
                <TableHead className="text-xs uppercase font-bold text-slate-500">Agen Pembina</TableHead>
                <TableHead className="text-xs uppercase font-bold text-slate-500">Lokasi</TableHead>
                <TableHead className="text-xs uppercase font-bold text-slate-500 text-right">Stok Ready</TableHead>
                <TableHead className="text-xs uppercase font-bold text-slate-500">Status</TableHead>
                <TableHead className="text-xs uppercase font-bold text-slate-500 text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-xs text-slate-500 py-10">
                    Tidak ada outlet yang cocok dengan filter.
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((o) => (
                  <TableRow key={o.outlet_id} className="text-xs">
                    <TableCell>
                      <div className="font-bold text-[#1D2939] inline-flex items-center gap-1.5">
                        <RiStore2Line className="size-3.5 text-slate-400" />
                        {o.nama_outlet}
                      </div>
                      <div className="font-mono text-[10px] text-slate-400">{o.id_registrasi}</div>
                    </TableCell>
                    <TableCell>{o.nama_agen}</TableCell>
                    <TableCell>
                      {o.kecamatan}
                      <div className="text-[11px] text-slate-400">{o.kota_kabupaten}</div>
                    </TableCell>
                    <TableCell className="text-right font-mono font-bold text-[#0037B8]">
                      {o.total_ready_stock || 0}
                    </TableCell>
                    <TableCell>
                      <Badge className={`${statusBadge(o.status_outlet)} text-[10px] font-bold`}>
                        {o.status_outlet === "Pending_Approval" ? "Menunggu Verifikasi" : o.status_outlet}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-1">
                        <Button type="button" variant="ghost" size="icon-sm" title="Lihat detail" aria-label="Lihat detail" onClick={() => onViewChange({ mode: "detail", id: o.outlet_id! })}>
                          <RiEyeLine />
                        </Button>
                        <Button type="button" variant="ghost" size="icon-sm" title="Ubah" aria-label="Ubah" onClick={() => onViewChange({ mode: "form", id: o.outlet_id })}>
                          <RiEdit2Line />
                        </Button>
                        <Button type="button" variant="ghost" size="icon-sm" title="Hapus" aria-label="Hapus" onClick={() => setToDelete(o)} className="text-red-600 hover:bg-red-50">
                          <RiDeleteBinLine />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
      {deleteDialog}
    </div>
  );
}

/* ---------------- Outlet form (create + update) ---------------- */

function OutletForm({
  outlet,
  mitras,
  onCancel,
  onSaved,
}: {
  outlet?: Outlet;
  mitras: MitraAgen[];
  onCancel: () => void;
  onSaved: (id?: number) => void | Promise<void>;
}) {
  const [f, setF] = React.useState({
    mitra_id: String(outlet?.mitra_id ?? mitras[0]?.mitra_id ?? ""),
    nama_outlet: outlet?.nama_outlet || "",
    tipe_outlet: (outlet?.tipe_outlet || "Reguler") as "Reguler" | "Modern Outlet",
    nama_penanggungjawab: outlet?.nama_penanggungjawab || "",
    no_hp_outlet: outlet?.no_hp_outlet || "",
    email_outlet: outlet?.email_outlet || "",
    password_akun: "",
    kota_kabupaten: outlet?.kota_kabupaten || "Kota Bandung",
    kecamatan: outlet?.kecamatan || "",
    kelurahan: outlet?.kelurahan || "",
    kode_pos: outlet?.kode_pos || "",
    alamat_lengkap: outlet?.alamat_lengkap || "",
    jam_buka: outlet?.jam_buka || "08:00",
    jam_tutup: outlet?.jam_tutup || "20:00",
    is_open_now: outlet?.is_open_now !== false,
    pds_active: outlet?.pds_active !== false,
    status_outlet: outlet?.status_outlet || "Aktif",
    lat: String(outlet?.latitude ?? "-6.9175"),
    lng: String(outlet?.longitude ?? "107.6191"),
  });
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [saving, setSaving] = React.useState(false);
  const [progressOpen, setProgressOpen] = React.useState(false);
  const [saveStep, setSaveStep] = React.useState(0);
  const saveSteps = ["Menyiapkan data", "Menyimpan data", "Sinkronisasi data"];
  const set = <K extends keyof typeof f>(k: K) => (v: (typeof f)[K]) =>
    setF((p) => ({ ...p, [k]: v }));

  const validate = () => {
    const e: Record<string, string> = {};
    if (!f.mitra_id) e.mitra_id = "Agen pembina wajib dipilih.";
    if (!f.nama_outlet.trim()) e.nama_outlet = "Nama outlet wajib diisi.";
    if (!f.nama_penanggungjawab.trim()) e.nama_penanggungjawab = "Nama penanggung jawab wajib diisi.";
    if (!PHONE_RE.test(f.no_hp_outlet.replace(/[\s-]/g, ""))) e.no_hp_outlet = "Nomor telepon harus 9–15 digit.";
    if (!EMAIL_RE.test(f.email_outlet.trim())) e.email_outlet = "Format email tidak valid.";
    if (!outlet && (!f.password_akun || f.password_akun.length < 6)) {
      e.password_akun = "Password akun sistem minimal 6 karakter.";
    }
    if (!f.alamat_lengkap.trim()) e.alamat_lengkap = "Alamat lengkap wajib diisi.";
    if (!/^\d{2}:\d{2}$/.test(f.jam_buka) || !/^\d{2}:\d{2}$/.test(f.jam_tutup))
      e.jam = "Format jam HH:MM.";
    else if (f.jam_buka >= f.jam_tutup) e.jam = "Jam buka harus sebelum jam tutup.";
    const lat = Number(f.lat);
    const lng = Number(f.lng);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90) e.lat = "Latitude tidak valid.";
    if (!Number.isFinite(lng) || lng < -180 || lng > 180) e.lng = "Longitude tidak valid.";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!validate()) {
      toast.error("Data belum valid", "Periksa kembali isian yang ditandai merah.");
      return;
    }
    setSaving(true);
    setProgressOpen(true);
    setSaveStep(0);
    try {
      setSaveStep(1);
      const base = {
        mitra_id: Number(f.mitra_id),
        nama_outlet: f.nama_outlet.trim(),
        nama_penanggungjawab: f.nama_penanggungjawab.trim(),
        no_hp_outlet: f.no_hp_outlet.trim(),
        email_outlet: f.email_outlet.trim(),
        kota_kabupaten: f.kota_kabupaten,
        kecamatan: f.kecamatan.trim() || f.kota_kabupaten,
        kelurahan: f.kelurahan.trim(),
        kode_pos: f.kode_pos.trim(),
        alamat_lengkap: f.alamat_lengkap.trim(),
        jam_buka: f.jam_buka,
        jam_tutup: f.jam_tutup,
        pds_active: f.pds_active,
        latitude: Number(f.lat),
        longitude: Number(f.lng),
      };
      if (outlet?.outlet_id) {
        setSaveStep(2);
        await updateOutletByPertaminaInDb({
          ...base,
          outlet_id: outlet.outlet_id,
          tipe_outlet: f.tipe_outlet,
          is_open_now: f.is_open_now,
          status_outlet: f.status_outlet,
        });
        toast.success("Data outlet berhasil diperbarui", f.nama_outlet);
        await onSaved(outlet.outlet_id);
      } else {
        // 1. Otomatis daftarkan akun login sistem untuk Outlet terlebih dahulu
        setSaveStep(2);
        const createdUser = await createUserAccountInDb({
          nama_lengkap: f.nama_penanggungjawab.trim() || f.nama_outlet.trim(),
          email: f.email_outlet.trim(),
          no_telepon: f.no_hp_outlet.trim(),
          role: "Outlet",
          password: f.password_akun,
          linked_mitra_id: Number(f.mitra_id),
          is_active: true,
        });

        const resolvedUserId = createdUser?.data?.id || null;

        // 2. Buat entitas Outlet di public.outlet dengan user_id terisi
        setSaveStep(3);
        const res = await createOutletByPertaminaInDb({
          ...base,
          user_id: resolvedUserId,
          tipe_outlet: f.tipe_outlet,
          status_outlet: f.status_outlet === "Ditolak" ? "Tidak Aktif" : f.status_outlet,
        });

        if (res.data?.outlet_id && resolvedUserId) {
          await supabase.from("outlet").update({ user_id: resolvedUserId }).eq("outlet_id", res.data.outlet_id);
          await supabase.from("users").update({ linked_outlet_id: res.data.outlet_id }).eq("id", resolvedUserId);
        }

        toast.success("Outlet baru berhasil ditambahkan", f.nama_outlet);
        await onSaved(res.data?.outlet_id ? Number(res.data.outlet_id) : undefined);
      }
    } catch (err) {
      toast.error(
        outlet ? "Gagal memperbarui outlet" : "Gagal menambahkan outlet",
        err instanceof Error ? err.message : "Terjadi kesalahan."
      );
    } finally {
      setSaving(false);
      setProgressOpen(false);
    }
  };

  return (
    <form onSubmit={submit} className={`${card} p-5 sm:p-6 flex flex-col gap-5`} noValidate>
      <PageHeader
        title={outlet ? `Ubah Data Outlet — ${outlet.nama_outlet}` : "Tambah Outlet Baru"}
        subtitle="Data tampil di Peta Publik dan pencarian outlet terdekat konsumen."
        onBack={onCancel}
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <FieldRow label="Agen Pembina" error={errors.mitra_id}>
          <Select value={f.mitra_id} onValueChange={(v) => v && set("mitra_id")(v)}>
            <SelectTrigger className="h-9 text-xs rounded-lg w-full">
              <SelectValue>{mitras.find((m) => String(m.mitra_id) === f.mitra_id)?.nama_agen || "Pilih agen"}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {mitras.map((m) => (
                <SelectItem key={m.mitra_id} value={String(m.mitra_id)}>{m.nama_agen}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FieldRow>
        <FieldRow label="Nama Outlet / Pangkalan" error={errors.nama_outlet}>
          <Input value={f.nama_outlet} aria-invalid={!!errors.nama_outlet} onChange={(e) => set("nama_outlet")(e.target.value)} className="h-9 text-xs rounded-lg" />
        </FieldRow>
        <FieldRow label="Penanggung Jawab" error={errors.nama_penanggungjawab}>
          <Input value={f.nama_penanggungjawab} aria-invalid={!!errors.nama_penanggungjawab} onChange={(e) => set("nama_penanggungjawab")(e.target.value)} className="h-9 text-xs rounded-lg" />
        </FieldRow>
        <FieldRow label="Nomor WhatsApp / Telepon" error={errors.no_hp_outlet}>
          <PhoneInput
            defaultCountry="ID"
            value={f.no_hp_outlet}
            aria-invalid={!!errors.no_hp_outlet}
            onChange={(val) => set("no_hp_outlet")(val)}
            placeholder="812 3456 7890"
          />
        </FieldRow>
        <FieldRow label="Email" error={errors.email_outlet}>
          <Input type="email" value={f.email_outlet} aria-invalid={!!errors.email_outlet} onChange={(e) => set("email_outlet")(e.target.value)} className="h-9 text-xs rounded-lg" />
        </FieldRow>
        {!outlet && (
          <FieldRow label="Password Akun Sistem" error={errors.password_akun}>
            <Input
              type="password"
              placeholder="Minimal 6 karakter..."
              value={f.password_akun}
              aria-invalid={!!errors.password_akun}
              onChange={(e) => set("password_akun")(e.target.value)}
              className="h-9 text-xs rounded-lg"
            />
          </FieldRow>
        )}
        <FieldRow label="Tipe Outlet">
          <Select value={f.tipe_outlet} onValueChange={(v) => v && set("tipe_outlet")(v as "Reguler" | "Modern Outlet")}>
            <SelectTrigger className="h-9 text-xs rounded-lg w-full">
              <SelectValue>{f.tipe_outlet}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Reguler">Reguler</SelectItem>
              <SelectItem value="Modern Outlet">Modern Outlet</SelectItem>
            </SelectContent>
          </Select>
        </FieldRow>
        <FieldRow label="Jam Operasional" error={errors.jam}>
          <div className="grid grid-cols-2 gap-2">
            <Input type="time" value={f.jam_buka} aria-invalid={!!errors.jam} onChange={(e) => set("jam_buka")(e.target.value)} className="h-9 text-xs rounded-lg" />
            <Input type="time" value={f.jam_tutup} aria-invalid={!!errors.jam} onChange={(e) => set("jam_tutup")(e.target.value)} className="h-9 text-xs rounded-lg" />
          </div>
        </FieldRow>
        <FieldRow label="Status Outlet">
          <Select value={f.status_outlet} onValueChange={(v) => v && set("status_outlet")(v as (typeof OUTLET_STATUSES)[number])}>
            <SelectTrigger className="h-9 text-xs rounded-lg w-full">
              <SelectValue>{f.status_outlet === "Pending_Approval" ? "Menunggu Verifikasi" : f.status_outlet}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {OUTLET_STATUSES.map((s) => (
                <SelectItem key={s} value={s}>{s === "Pending_Approval" ? "Menunggu Verifikasi" : s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FieldRow>
        <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
          <input type="checkbox" checked={f.pds_active} onChange={(e) => set("pds_active")(e.target.checked)} className="size-4 accent-[#18181B]" />
          Melayani pesan antar (PDS)
        </label>
        <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
          <input type="checkbox" checked={f.is_open_now} onChange={(e) => set("is_open_now")(e.target.checked)} className="size-4 accent-[#18181B]" />
          Sedang buka (status operasional)
        </label>
      </div>

      <FieldRow label="Lokasi Outlet" error={errors.alamat_lengkap || errors.lat || errors.lng}>
        <SmartAddressPinPicker
          variant="outlet"
          compact
          mapHeight="260px"
          address={f.alamat_lengkap}
          onAddressChange={set("alamat_lengkap")}
          kecamatan={f.kecamatan}
          onKecamatanChange={set("kecamatan")}
          kelurahan={f.kelurahan}
          onKelurahanChange={set("kelurahan")}
          kotaKabupaten={f.kota_kabupaten}
          onKotaKabupatenChange={set("kota_kabupaten")}
          kodePos={f.kode_pos}
          onKodePosChange={set("kode_pos")}
          latitude={f.lat}
          onLatitudeChange={set("lat")}
          longitude={f.lng}
          onLongitudeChange={set("lng")}
        />
      </FieldRow>

      <div className="flex items-center justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel} className="text-xs font-bold rounded-lg">
          Batal
        </Button>
        <Button type="submit" disabled={saving} className="bg-[#18181B] hover:bg-slate-800 text-white text-xs font-bold rounded-lg">
          {saving ? "Menyimpan..." : outlet ? "Simpan Perubahan" : "Simpan Outlet"}
        </Button>
      </div>
      <SaveProgressOverlay open={progressOpen} step={saveStep} steps={saveSteps} />
    </form>
  );
}
