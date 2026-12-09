"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import { ROLE_NAV_ROUTES } from "@/lib/dashboard-routes";
import {
  RiDashboardLine,
  RiStore2Line,
  RiBuildingLine,
  RiShieldCheckLine,
  RiLogoutBoxRLine,
  RiAddLine,
  RiCheckDoubleLine,
  RiHomeLine,
  RiSearchLine,
  RiFileList3Line,
  RiNotification3Line,
  RiGasStationLine,
  RiPieChartLine,
  RiUser3Line,
  RiArrowDownSLine,
  RiArrowUpSLine,
  RiArrowLeftSLine,
  RiArrowRightSLine,
  RiMapPin2Line,
  RiWhatsappLine,
  RiAlertLine,
  RiTimeLine,
  RiRefreshLine,
  RiCheckLine,
  RiCloseLine,
  RiCloseCircleLine,
  RiErrorWarningLine,
  RiProhibitedLine,
  RiLockLine,
  RiDownload2Line,
  RiSettings4Line,
  RiFileExcel2Line,
  RiUploadCloud2Line,
  RiDeleteBinLine,
  RiQuestionLine,
  RiInformationLine,
  RiAttachment2,
  RiTruckLine,
  RiInboxArchiveLine,
  RiExchangeLine,
  RiEditLine,
  RiFileTextLine,
  RiPrinterLine,
  RiEyeLine,
} from "react-icons/ri";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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

import { supabase } from "@/lib/supabaseClient";
import {
  fetchAllRegionalAgents,
  fetchAllOutletsEnriched,
  fetchLiveGasEntities,
  saveInventoryBalancesToDb,
  approveOrRejectOutletInDb,
  registerPendingOutletInDb,
  updateAgentProfileInDb,
  saveOutletProfileInDb,
  createAgentInDb,
  subscribeToRealtimeSync,
  getOutletExcelNotes,
  saveOutletExcelNotes,
  fetchOutletSalesRecordsFromDb,
  fetchAllTicketsEnriched,
  fetchAllUsersEnriched,
  createUserAccountInDb,
  updateUserAccountInDb,
  toggleUserAccountStatusInDb,
  deleteUserAccountInDb,
  createRestockTicketInDb,
  updateTicketStatusInDb,
  transferStockAgentToOutletInDb,
  getStockTransferHistory,
  fetchStockTransferHistoryFromDb,
  fetchSuratJalanHistoryFromDb,
  getSuratJalanHistory,
  fetchConsumerOrdersForOutlet,
  updateConsumerOrderStatusInDb,
} from "@/lib/supabaseService";
import { downloadSuratJalanPdf } from "@/lib/suratJalanPdf";
import { isWithinBandungRayaTerritory } from "@/lib/geocodingService";
import { toast } from "@/components/ui/toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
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
import { PhoneInput } from "@/components/ui/phone-input";
import { SmartAddressPinPicker } from "@/components/map/SmartAddressPinPicker";
import {
  exportToExcel,
  exportOutletExcelNotes,
  downloadOutletSalesTemplate,
  previewOutletExcelImport,
  OUTLET_TEMPLATE_VARIANTS,
  type OutletTemplateVariantCode,
  type OutletImportPreviewResult,
} from "@/lib/excelExport";
import type {
  MitraAgen,
  Outlet,
  GasEntity,
  OutletExcelRow,
  TicketRecord,
  ConsumerOrder,
  SuratJalanRecord,
  SuratJalanItemRecord,
} from "@/types";

const DynamicMapView = dynamic(
  () => import("@/components/ui/map").then((mod) => mod.MapView),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-[420px] rounded-2xl bg-slate-50 border border-[#EAECF0] flex items-center justify-center text-xs text-slate-400">
        Memuat Peta Komando Jaringan Gas Delivery...
      </div>
    ),
  }
);

import {
  NotificationBell,
  NotificationsPage,
} from "@/components/features/notification-center";
import { SalesReportPage } from "@/components/features/sales-report";
import {
  AgentManager,
  OutletManager,
  type NetworkView,
} from "@/components/features/network-manager";
import { ProfileSettingsPage } from "@/components/features/profile-settings";

const PRODUCT_LABEL_BY_ID: Record<number, string> = {
  1: "Bright Gas 5.5 kg",
  2: "Bright Gas 12 kg",
  3: "Bright Gas Canister 220 gr",
  4: "Elpiji Non-Subsidi 50 kg",
};

const AGENT_TRANSFER_VARIANTS = [
  { id: 1, name: "Bright Gas 5.5 kg", weight: "5.5 kg" },
  { id: 2, name: "Bright Gas 12 kg", weight: "12 kg" },
  { id: 3, name: "Bright Gas Canister 220 gr", weight: "220 gr" },
  { id: 4, name: "Elpiji Non-Subsidi 50 kg", weight: "50 kg" },
];

export function AgentDashboardContent({
  currentNav,
  setCurrentNav,
  agent,
  allOutlets,
  gasEntities,
  allTickets = [],
  onRefresh,
}: {
  currentNav: string;
  setCurrentNav: (nav: string) => void;
  agent: MitraAgen;
  allOutlets: Outlet[];
  gasEntities: GasEntity[];
  allTickets?: TicketRecord[];
  onRefresh: () => Promise<void>;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const navigateTo = React.useCallback(
    (nav: string, queryParams?: Record<string, string>) => {
      setCurrentNav(nav);
      const baseRoute =
        nav === "agent-profile"
          ? "/dashboard/profile"
          : ROLE_NAV_ROUTES[nav] || "/dashboard/agen";
      if (queryParams) {
        const params = new URLSearchParams(queryParams);
        router.push(`${baseRoute}?${params.toString()}`);
      } else {
        router.push(baseRoute);
      }
    },
    [router, setCurrentNav]
  );

  const [warehouseDraft, setWarehouseDraft] = React.useState(
    agent.inventory || []
  );
  const [savingWarehouse, setSavingWarehouse] = React.useState(false);
  const [saveSuccess, setSaveSuccess] = React.useState(false);
  const [saveError, setSaveError] = React.useState<string | null>(null);

  // Guard against removed menus
  React.useEffect(() => {
    if (
      ![
        "agent-overview",
        "sub-outlets",
        "stock-transfer",
        "outlet-requests",
        "approvals",
        "agent-profile",
        "sales-report",
        "agent-sales-report",
        "notifications",
        "settings",
      ].includes(currentNav)
    ) {
      setCurrentNav("agent-overview");
    }
  }, [currentNav, setCurrentNav]);

  // Agent profile & warehouse pin states
  const [agName, setAgName] = React.useState(agent.nama_agen || "");
  const [agManager, setAgManager] = React.useState(agent.nama_manager || "");
  const parseHours = (raw?: string) => {
    const match = (raw || "").match(/(\d{1,2}:\d{2})\s*[-–]\s*(\d{1,2}:\d{2})/);
    return {
      open: match ? match[1].padStart(5, "0") : "07:00",
      close: match ? match[2].padStart(5, "0") : "17:00",
    };
  };
  const initAgHours = parseHours(agent.jam_operasional);
  const [agPhone, setAgPhone] = React.useState(agent.no_hp_manager || "");
  const [agOpen, setAgOpen] = React.useState(initAgHours.open);
  const [agClose, setAgClose] = React.useState(initAgHours.close);
  const [agCapacity, setAgCapacity] = React.useState(
    String(agent.kapasitas_gudang_tabung || 1500)
  );
  const [agAddress, setAgAddress] = React.useState(
    agent.alamat_lengkap || ""
  );
  const [agKec, setAgKec] = React.useState(agent.kecamatan || "");
  const [agKel, setAgKel] = React.useState(agent.kelurahan || "");
  const [agKota, setAgKota] = React.useState(agent.kota_kab || "Kota Bandung");
  const [agKodePos, setAgKodePos] = React.useState(agent.kode_pos || "40111");
  const [agLat, setAgLat] = React.useState(String(agent.latitude ?? -6.9175));
  const [agLng, setAgLng] = React.useState(String(agent.longitude ?? 107.6191));
  const [savingAgentProfile, setSavingAgentProfile] = React.useState(false);
  const [agentProfileMsg, setAgentProfileMsg] = React.useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  React.useEffect(() => {
    setAgName(agent.nama_agen || "");
    setAgManager(agent.nama_manager || "");
    setAgPhone(agent.no_hp_manager || "");
    const h = parseHours(agent.jam_operasional);
    setAgOpen(h.open);
    setAgClose(h.close);
    setAgCapacity(String(agent.kapasitas_gudang_tabung || 1500));
    setAgAddress(agent.alamat_lengkap || "");
    setAgKec(agent.kecamatan || "");
    setAgKel(agent.kelurahan || "");
    setAgKota(agent.kota_kab || "Kota Bandung");
    setAgKodePos(agent.kode_pos || "40111");
    setAgLat(String(agent.latitude ?? -6.9175));
    setAgLng(String(agent.longitude ?? 107.6191));
  }, [
    agent.mitra_id,
    agent.nama_agen,
    agent.nama_manager,
    agent.no_hp_manager,
    agent.jam_operasional,
    agent.kapasitas_gudang_tabung,
    agent.alamat_lengkap,
    agent.kecamatan,
    agent.kelurahan,
    agent.kota_kab,
    agent.kode_pos,
    agent.latitude,
    agent.longitude,
  ]);

  const handleSaveAgentProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const aLat = parseFloat(agLat) || agent.latitude || -6.9175;
    const aLng = parseFloat(agLng) || agent.longitude || 107.6191;
    if (isNaN(aLat) || isNaN(aLng)) {
      setAgentProfileMsg({
        ok: false,
        text: "Titik lokasi gudang agen koordinat tidak valid.",
      });
      return;
    }
    setSavingAgentProfile(true);
    setAgentProfileMsg(null);
    const res = await updateAgentProfileInDb({
      mitraId: agent.mitra_id,
      namaAgen: agName.trim(),
      namaManager: agManager.trim(),
      noHpManager: agPhone.trim(),
      jamOperasional: `${agOpen} – ${agClose} WIB`,
      kapasitasGudang: Math.max(0, parseInt(agCapacity, 10) || 1500),
      namaJalan: agAddress.trim(),
      kecamatan: agKec.trim(),
      kelurahan: agKel.trim(),
      kotaKab: agKota,
      kodePos: agKodePos.trim(),
      alamatLengkap: agAddress.trim(),
      latitude: aLat,
      longitude: aLng,
    });
    if (res.success) {
      await onRefresh();
      setAgentProfileMsg({
        ok: true,
        text: "Profil gudang & titik peta Agen berhasil diperbarui!",
      });
    } else {
      setAgentProfileMsg({
        ok: false,
        text: res.error || "Gagal menyimpan profil agen.",
      });
    }
    setSavingAgentProfile(false);
    setTimeout(() => setAgentProfileMsg(null), 3500);
  };

  const [selectedMapEntity, setSelectedMapEntity] =
    React.useState<GasEntity | null>(null);
  const [processingId, setProcessingId] = React.useState<number | null>(null);

  React.useEffect(() => {
    setWarehouseDraft(agent.inventory || []);
  }, [agent]);

  const boundOutlets = allOutlets.filter(
    (o) =>
      Number(o.mitra_id) === Number(agent.mitra_id) &&
      o.status_outlet !== "Tidak Aktif" &&
      o.status_outlet !== "Ditolak"
  );
  const activeBoundOutlets = boundOutlets.filter(
    (o) => o.status_outlet === "Aktif"
  );
  const pendingBoundOutlets = boundOutlets.filter(
    (o) => o.status_outlet === "Pending_Approval"
  );

  // Low Stock Alert State & Logic (< 5 tabung) - Real-time Supabase Synced
  const [isLowStockAlertCollapsed, setIsLowStockAlertCollapsed] = React.useState(false);
  const lowStockScrollRef = React.useRef<HTMLDivElement>(null);

  const scrollLowStock = (direction: "left" | "right") => {
    if (!lowStockScrollRef.current) return;
    const scrollAmount = 340;
    lowStockScrollRef.current.scrollBy({
      left: direction === "left" ? -scrollAmount : scrollAmount,
      behavior: "smooth",
    });
  };

  const lowStockOutlets = React.useMemo(() => {
    return activeBoundOutlets
      .map((outlet) => {
        const inventory = outlet.inventory || [];
        // Deteksi seluruh kategori gas (5.5kg, 12kg, Canister 220g, 50kg) yang stok siap jualnya < 5
        const criticalItems = inventory
          .filter(
            (inv) =>
              [1, 2, 3, 4].includes(Number(inv.product_id)) &&
              Number(inv.stock_ready) < 5
          )
          .map((inv) => ({
            productId: inv.product_id,
            productName:
              inv.nama_produk ||
              PRODUCT_LABEL_BY_ID[inv.product_id] ||
              `Produk ${inv.product_id}`,
            stockReady: Number(inv.stock_ready),
          }));

        const totalReady =
          outlet.total_ready_stock !== undefined
            ? Number(outlet.total_ready_stock)
            : inventory.reduce((acc, i) => acc + (Number(i.stock_ready) || 0), 0);

        const isCritical = criticalItems.length > 0 || totalReady < 5;

        return {
          outlet,
          totalReady,
          criticalItems,
          isCritical,
        };
      })
      .filter((item) => item.isCritical);
  }, [activeBoundOutlets]);

  // Sub-outlets filtering & editing states (Diagram 15-16)
  const [subOutletSearch, setSubOutletSearch] = React.useState("");
  const [subOutletStatus, setSubOutletStatus] = React.useState("Semua");
  const [editingOutlet, setEditingOutlet] = React.useState<Outlet | null>(null);
  const [editOutletPic, setEditOutletPic] = React.useState("");
  const [editOutletPhone, setEditOutletPhone] = React.useState("");
  const [editOutletOpen, setEditOutletOpen] = React.useState("07:00");
  const [editOutletClose, setEditOutletClose] = React.useState("17:00");
  const [editOutletStatus, setEditOutletStatus] = React.useState<string>("Aktif");
  const [savingOutletEdit, setSavingOutletEdit] = React.useState(false);

  // Reject new outlet modal (Diagram 21)
  const [rejectingOutlet, setRejectingOutlet] = React.useState<Outlet | null>(null);
  const [outletRejectReason, setOutletRejectReason] = React.useState("");
  const [submittingOutletReject, setSubmittingOutletReject] = React.useState(false);

  // Stock transfer states (Diagram 26-29) - Multi-Varian
  const [txOutletId, setTxOutletId] = React.useState<string>("");
  const [txQuantities, setTxQuantities] = React.useState<Record<number, number>>({
    1: 10,
    2: 0,
    3: 0,
    4: 0,
  });
  const [txNotes, setTxNotes] = React.useState<string>("");
  const [txArmada, setTxArmada] = React.useState<string>("Truk Distribusi Agen");
  const [txDriver, setTxDriver] = React.useState<string>("Petugas Pengiriman Agen");
  const [txConfirmOpen, setTxConfirmOpen] = React.useState(false);
  const [isSubmittingTransfer, setIsSubmittingTransfer] = React.useState(false);
  const [stockTransferHistory, setStockTransferHistory] = React.useState<any[]>([]);
  const [suratJalanHistory, setSuratJalanHistory] = React.useState<SuratJalanRecord[]>([]);
  const [selectedSuratJalan, setSelectedSuratJalan] = React.useState<SuratJalanRecord | null>(null);
  const [isSuratJalanDialogOpen, setIsSuratJalanDialogOpen] = React.useState(false);
  const [downloadingSjId, setDownloadingSjId] = React.useState<string | null>(null);

  const handleDownloadSuratJalanPdf = React.useCallback(
    async (sj: SuratJalanRecord) => {
      try {
        setDownloadingSjId(sj.id);
        toast.info(
          "Memproses Dokumen...",
          `Menyiapkan file PDF Surat Jalan ${sj.nomor_surat_jalan || sj.id}`
        );
        await downloadSuratJalanPdf(sj, {
          nama_agen: agent.nama_agen,
          alamat_lengkap: agent.alamat_lengkap,
          nama_jalan: agent.nama_jalan,
          nama_manager: agent.nama_manager,
          no_hp_manager: agent.no_hp_manager,
        });
        toast.success(
          "Berhasil Diunduh!",
          `Surat Jalan ${sj.nomor_surat_jalan} langsung tersimpan di folder Unduhan Anda.`
        );
      } catch (err: any) {
        console.error("[SuratJalan] Gagal download PDF:", err);
        toast.error(
          "Gagal Mengunduh PDF",
          err?.message || "Terjadi kesalahan saat memproses file PDF."
        );
      } finally {
        setDownloadingSjId(null);
      }
    },
    [agent]
  );

  const handleSendSupply = React.useCallback(
    (outletId?: number | string | null) => {
      if (!outletId) return;
      const sId = String(outletId);
      setTxOutletId(sId);
      if (currentNav === "stock-transfer") {
        const el = document.getElementById("agent-transfer-form");
        if (el) el.scrollIntoView({ behavior: "smooth" });
      } else {
        navigateTo("stock-transfer", { outlet_id: sId });
      }
    },
    [currentNav, navigateTo]
  );

  React.useEffect(() => {
    const targetOutletParam = searchParams?.get("outlet_id");
    if (targetOutletParam) {
      setTxOutletId(targetOutletParam);
      setTimeout(() => {
        const el = document.getElementById("agent-transfer-form");
        if (el) el.scrollIntoView({ behavior: "smooth" });
      }, 150);
    } else if (activeBoundOutlets.length > 0 && !txOutletId) {
      setTxOutletId(String(activeBoundOutlets[0].outlet_id));
    }
  }, [searchParams, activeBoundOutlets]);

  const [outletSalesMap, setOutletSalesMap] = React.useState<Record<number, OutletExcelRow[]>>({});

  const refreshAgentSales = React.useCallback(async () => {
    const records = await fetchOutletSalesRecordsFromDb();
    const grouped: Record<number, OutletExcelRow[]> = {};
    (records || []).forEach((r) => {
      if (!grouped[r.outlet_id]) grouped[r.outlet_id] = [];
      grouped[r.outlet_id].push(r);
    });
    setOutletSalesMap(grouped);
  }, []);

  React.useEffect(() => {
    refreshAgentSales();
  }, [refreshAgentSales]);

  React.useEffect(() => {
    let isMounted = true;
    fetchSuratJalanHistoryFromDb(agent.mitra_id).then((data) => {
      if (isMounted) setSuratJalanHistory(data || []);
    });
    fetchStockTransferHistoryFromDb(agent.mitra_id).then((data) => {
      if (isMounted) setStockTransferHistory(data || []);
    });
    return () => {
      isMounted = false;
    };
  }, [agent.mitra_id]);

  React.useEffect(() => {
    let isMounted = true;
    const unsub = subscribeToRealtimeSync((payload) => {
      if (
        !payload?.table ||
        payload.table === "surat_jalan" ||
        payload.table === "stock_transfers" ||
        payload.table === "stock_transfer"
      ) {
        fetchSuratJalanHistoryFromDb(agent.mitra_id).then((data) => {
          if (isMounted) setSuratJalanHistory(data || []);
        });
      }
      if (
        !payload?.table ||
        payload.table === "outlet_sales_records" ||
        payload.table === "consumer_orders"
      ) {
        refreshAgentSales();
      }
      if (
        !payload?.table ||
        payload.table === "inventory_balances" ||
        payload.table === "outlet" ||
        payload.table === "mitra"
      ) {
        void onRefresh();
      }
    });
    return () => {
      isMounted = false;
      unsub();
    };
  }, [agent.mitra_id, refreshAgentSales, onRefresh]);

  // Incoming outlet restock requests (Diagram 08, 30-34)
  const incomingRequests = (allTickets || []).filter(
    (t) =>
      t.kategori === "Restock_Dropping" &&
      (Number(t.recipient_id) === Number(agent.mitra_id) ||
        (t.recipient_name &&
          agent.nama_agen &&
          t.recipient_name.trim().toLowerCase() === agent.nama_agen.trim().toLowerCase()))
  );
  const pendingIncomingRequests = incomingRequests.filter(
    (t) => t.status === "Diajukan" || t.status === "Ditinjau"
  );
  const [ticketToApprove, setTicketToApprove] = React.useState<TicketRecord | null>(null);
  const [isApprovingTicket, setIsApprovingTicket] = React.useState(false);
  const [ticketToReject, setTicketToReject] = React.useState<TicketRecord | null>(null);
  const [ticketRejectReason, setTicketRejectReason] = React.useState("");
  const [isRejectingTicket, setIsRejectingTicket] = React.useState(false);
  const [selectedOutletDetail, setSelectedOutletDetail] = React.useState<Outlet | null>(null);
  const [selectedTicketDetail, setSelectedTicketDetail] = React.useState<TicketRecord | null>(null);

  const filteredBoundOutlets = boundOutlets.filter((o) => {
    const q = subOutletSearch.toLowerCase();
    const matchesSearch =
      !q ||
      o.nama_outlet.toLowerCase().includes(q) ||
      o.id_registrasi.toLowerCase().includes(q) ||
      o.kecamatan.toLowerCase().includes(q);
    const matchesStatus =
      subOutletStatus === "Semua" || o.status_outlet === subOutletStatus;
    return matchesSearch && matchesStatus;
  });

  const totalBoundOutletsStock = boundOutlets.reduce(
    (acc, o) => acc + (o.total_ready_stock || 0),
    0
  );

  const handleSaveWarehouse = async () => {
    setSaveError(null);
    if (warehouseDraft.some((item) => !Number.isFinite(item.harga_jual ?? item.harga_het) || Number(item.harga_jual ?? item.harga_het) <= 0)) {
      setSaveError("Harga jual agen harus lebih dari Rp 0 untuk setiap produk.");
      return;
    }
    setSavingWarehouse(true);
    try {
      const res = await saveInventoryBalancesToDb({
        ownerType: "Agent",
        ownerId: agent.mitra_id,
        items: warehouseDraft.map((i) => ({
          product_id: i.product_id,
          stock_ready: i.stock_ready,
          stock_empty: i.stock_empty,
          stock_quarantined: i.stock_quarantined,
          kapasitas_target: i.kapasitas_target,
          harga_jual: i.harga_jual ?? i.harga_het,
        })),
      });

      if (res && res.success === false) {
        setSaveError(res.error || "Gagal menyimpan ke database");
      } else {
        await onRefresh();
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 2500);
      }
    } catch (err: any) {
      setSaveError(err?.message || "Terjadi kesalahan saat menyimpan stok");
    } finally {
      setSavingWarehouse(false);
    }
  };

  const handleApproveOutlet = async (outletId: number, approve: boolean) => {
    setProcessingId(outletId);
    await approveOrRejectOutletInDb({
      outletId,
      approve,
      note: approve
        ? `Disetujui resmi oleh ${agent.nama_agen} (${agent.kota_kab}). Stok perdana telah diaktifkan.`
        : `Ditolak oleh ${agent.nama_agen}.`,
    });
    await onRefresh();
    setProcessingId(null);
  };

  const agentAreaEntities = gasEntities.filter(
    (e) =>
      e.id === `agen-${agent.mitra_id}` ||
      (e.affiliatedAgentId === `agen-${agent.mitra_id}` &&
        e.status !== "Tidak Aktif" &&
        e.status !== "Ditolak")
  );

  // Strict Gating: Agents with status other than "Valid" (e.g. "Baru", "Perlu Review", "Tidak Aktif")
  // are locked from operational warehouse menus until formally approved by Pertamina.
  if (agent.status !== "Valid" && currentNav !== "agent-profile") {
    if (agent.status === "Perlu Review") {
      return (
        <div className="max-w-3xl mx-auto space-y-6 py-4">
          <div className="bg-white rounded-2xl border border-amber-300 shadow-xs p-6 sm:p-8 space-y-6">
            <div className="flex items-start gap-4">
              <div className="p-3.5 rounded-2xl bg-amber-50 text-amber-700 border border-amber-200 shrink-0">
                <RiErrorWarningLine className="size-8" />
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 uppercase tracking-wider">
                    Perlu Perbaikan Data Kemitraan
                  </span>
                  <span className="text-xs font-mono font-bold text-slate-500">
                    {agent.kode_agen || "AGN-REGIONAL"}
                  </span>
                </div>
                <h2 className="text-xl font-extrabold text-[#1D2939]">
                  {agent.nama_agen}
                </h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Manajemen Sales Area Pertamina Retail telah memeriksa berkas pendaftaran Anda dan meminta perbaikan atau kelengkapan data administratif sebelum persetujuan resmi diterbitkan.
                </p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 text-xs space-y-2">
              <div className="flex items-center gap-2 text-amber-900 font-bold">
                <RiErrorWarningLine className="size-4 shrink-0 text-amber-700" />
                <span>Instruksi Verifikator Pertamina:</span>
              </div>
              <p className="text-slate-800 font-medium pl-6 leading-relaxed">
                {(agent as any).catatan_verifikasi ||
                  "Mohon lengkapi atau periksa kembali titik koordinat depo gudang induk, dokumen legalitas perizinan, dan kontak penanggung jawab operasional agar sesuai dengan standar distribusi wilayah."}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-[#EAECF0] grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-slate-400 block text-[11px]">Penanggung Jawab (PIC Manager)</span>
                <span className="font-bold text-[#1D2939]">{agent.nama_manager || "-"}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Kontak Telepon / WhatsApp</span>
                <span className="font-bold text-[#1D2939]">{agent.no_hp_manager || "-"}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Wilayah Operasional</span>
                <span className="font-bold text-[#0037B8]">{agent.kota_kab} · Kec. {agent.kecamatan || "-"}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Email Resmi</span>
                <span className="font-bold text-[#1D2939]">{agent.email_agen || "-"}</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
              <a
                href={`https://wa.me/6281220011223?text=${encodeURIComponent(
                  `Halo Manajemen Sales Area Pertamina Retail, kami ingin berkonsultasi perihal perbaikan berkas pendaftaran agen kami: ${agent.nama_agen} (${agent.kode_agen || "AGN-REGIONAL"}) di wilayah ${agent.kota_kab}. Terima kasih.`
                )}`}
                target="_blank"
                rel="noreferrer"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-xs whitespace-nowrap"
              >
                <RiWhatsappLine className="size-4 shrink-0" /> Hubungi Sales Area via WhatsApp
              </a>
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => navigateTo("profile")}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition shadow-xs cursor-pointer whitespace-nowrap"
                >
                  <RiSettings4Line className="size-4 shrink-0" /> Perbarui Profil & Titik Gudang
                </button>
                <button
                  type="button"
                  onClick={() => onRefresh()}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition shadow-xs cursor-pointer whitespace-nowrap"
                >
                  <RiRefreshLine className="size-4 shrink-0" /> Cek Status
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (agent.status === "Tidak Aktif") {
      return (
        <div className="max-w-3xl mx-auto space-y-6 py-4">
          <div className="bg-white rounded-2xl border border-slate-300 shadow-xs p-6 sm:p-8 space-y-6">
            <div className="flex items-start gap-4">
              <div className="p-3.5 rounded-2xl bg-slate-100 text-slate-700 border border-slate-200 shrink-0">
                <RiProhibitedLine className="size-8" />
              </div>
              <div className="space-y-1.5">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 text-slate-700 uppercase tracking-wider">
                  Kemitraan Dinonaktifkan
                </span>
                <h2 className="text-xl font-extrabold text-[#1D2939]">
                  {agent.nama_agen} ({agent.kode_agen || "-"})
                </h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Status kemitraan distributor keagenan ini sedang dinonaktifkan atau dibekukan sementara oleh Manajemen Pertamina Retail. Seluruh modul operasional gudang, alokasi pasokan DO, dan transaksi pangkalan binaan dinonaktifkan.
                </p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-[#EAECF0] text-xs space-y-2">
              <p className="text-slate-600 leading-relaxed">
                Untuk pengaktifan kembali status kemitraan resmi, silakan hubungi Sales Representative Pertamina Retail Sales Area terkait.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
              <a
                href={`https://wa.me/6281220011223?text=${encodeURIComponent(
                  `Halo Manajemen Sales Area Pertamina, mohon konfirmasi terkait status kemitraan agen kami: ${agent.nama_agen} (${agent.kode_agen}) yang berstatus Tidak Aktif. Terima kasih.`
                )}`}
                target="_blank"
                rel="noreferrer"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-xs whitespace-nowrap"
              >
                <RiWhatsappLine className="size-4 shrink-0" /> Hubungi Sales Area Pertamina
              </a>
              <button
                type="button"
                onClick={() => onRefresh()}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition shadow-xs cursor-pointer whitespace-nowrap"
              >
                <RiRefreshLine className="size-4 shrink-0" /> Muat Ulang Status
              </button>
            </div>
          </div>
        </div>
      );
    }

    // Default: Status "Baru" -> Layar Menunggu Persetujuan Pertamina (Pending Approval)
    return (
      <div className="max-w-3xl mx-auto space-y-6 py-4">
        <div className="bg-white rounded-2xl border border-amber-200 shadow-xs p-6 sm:p-8 space-y-6">
          <div className="flex items-start gap-4">
            <div className="p-3.5 rounded-2xl bg-amber-50 text-amber-600 border border-amber-200 shrink-0">
              <RiTimeLine className="size-8" />
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 uppercase tracking-wider">
                  Menunggu Persetujuan Pertamina
                </span>
                <span className="text-xs font-mono font-bold text-slate-500">
                  {agent.kode_agen || "AGN-REGIONAL"}
                </span>
              </div>
              <h2 className="text-xl font-extrabold text-[#1D2939]">
                {agent.nama_agen}
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                Pendaftaran kemitraan distributor keagenan Anda untuk wilayah{" "}
                <strong className="text-slate-800">{agent.kota_kab}</strong> telah berhasil diajukan dan saat ini{" "}
                <strong className="text-amber-700">sedang dalam proses verifikasi & uji kelayakan oleh Manajemen Sales Area Pertamina Retail</strong>. Seluruh akses operasional gudang, alokasi stok DO, dan persetujuan pangkalan binaan dibekukan sementara hingga persetujuan resmi diterbitkan.
              </p>
            </div>
          </div>

          {/* Banner Informasi Persetujuan */}
          <div className="p-4 rounded-xl bg-amber-50/60 border border-amber-200 text-xs space-y-2">
            <div className="flex items-center gap-2 text-amber-900 font-bold">
              <RiInformationLine className="size-4 shrink-0 text-amber-600" />
              <span>Tahapan Verifikasi Keagenan Pertamina:</span>
            </div>
            <ul className="text-slate-700 space-y-1.5 pl-6 list-disc leading-relaxed">
              <li>Pemeriksaan legalitas perusahaan (PT / CV) dan kelengkapan dokumen perizinan migas.</li>
              <li>Inspeksi titik koordinat depo gudang dan verifikasi kapasitas daya tampung tabung ({(agent.kapasitas_gudang_tabung || 1500).toLocaleString("id-ID")} tabung).</li>
              <li>Aktivasi kuota alokasi bulanan ({(agent.kuota_bulanan_tabung || 8000).toLocaleString("id-ID")} tabung) dan penetapan SPPBE pasokan resmi ({agent.sppbe_asal || "SPPBE Padalarang"}).</li>
            </ul>
          </div>

          {/* Rincian Berkas Pendaftaran Agen */}
          <div className="p-4 rounded-xl bg-slate-50 border border-[#EAECF0] grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <span className="text-slate-400 block text-[11px]">Penanggung Jawab (PIC Manager)</span>
              <span className="font-bold text-[#1D2939]">{agent.nama_manager || "-"}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Nomor WhatsApp / HP Manager</span>
              <span className="font-bold text-[#1D2939]">{agent.no_hp_manager || "-"}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Email Resmi Keagenan</span>
              <span className="font-bold text-[#1D2939]">{agent.email_agen || "-"}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Wilayah Operasional Sales Area</span>
              <span className="font-bold text-[#0037B8]">{agent.kota_kab} · Kec. {agent.kecamatan || "-"}</span>
            </div>
            <div className="sm:col-span-2">
              <span className="text-slate-400 block text-[11px]">Alamat Depo Gudang Keagenan</span>
              <span className="font-medium text-slate-700">{agent.alamat_lengkap || agent.nama_jalan || "-"}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">SPPBE Pasokan Induk</span>
              <span className="font-bold text-[#1D2939]">{agent.sppbe_asal || "SPPBE Padalarang"}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Estimasi Kapasitas Depo</span>
              <span className="font-bold text-[#1D2939]">{(agent.kapasitas_gudang_tabung || 1500).toLocaleString("id-ID")} Tabung</span>
            </div>
          </div>

          {/* Aksi Kontak & Navigasi */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
            <a
              href={`https://wa.me/6281220011223?text=${encodeURIComponent(
                `Halo Manajemen Sales Area Pertamina Retail, mohon konfirmasi verifikasi pendaftaran akun agen baru kami: ${agent.nama_agen} (${agent.kode_agen || "AGN-REGIONAL"}) di wilayah ${agent.kota_kab}. Terima kasih.`
              )}`}
              target="_blank"
              rel="noreferrer"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-xs whitespace-nowrap"
            >
              <RiWhatsappLine className="size-4 shrink-0" /> Hubungi Sales Area Pertamina
            </a>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => navigateTo("profile")}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition shadow-xs cursor-pointer whitespace-nowrap"
              >
                <RiSettings4Line className="size-4 text-slate-500 shrink-0" /> Periksa Profil & Lokasi
              </button>
              <button
                type="button"
                onClick={() => onRefresh()}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition shadow-xs cursor-pointer whitespace-nowrap"
              >
                <RiRefreshLine className="size-4 shrink-0" /> Muat Ulang Status
              </button>
            </div>
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-[11px] text-slate-500 flex items-center gap-2">
            <RiShieldCheckLine className="size-4 text-emerald-600 shrink-0" />
            <span>
              Saat akun disetujui oleh Manajemen Pertamina melalui panel verifikasi, halaman ini akan otomatis membuka seluruh modul operasional tanpa perlu login ulang.
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full min-w-0 max-w-full space-y-6">
      {/* ALERT PERINGATAN STOK PANGKALAN MENIPIS (< 5 TABUNG) - NON-INTRUSIVE & REAL-TIME SUPABASE */}
      {lowStockOutlets.length > 0 &&
        ["agent-overview", "overview", "dashboard", "sub-outlets", "stock-transfer", "outlet-requests"].includes(currentNav) && (
          <div className="w-full rounded-2xl border border-amber-200 bg-linear-to-r from-amber-50/90 via-amber-50/60 to-orange-50/70 p-4 sm:p-5 shadow-xs transition-all duration-200">
            {/* Header Alert Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start sm:items-center gap-3">
                <div className="size-9 rounded-xl bg-amber-500/15 border border-amber-300 text-amber-700 flex items-center justify-center shrink-0">
                  <RiAlertLine className="size-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm font-bold text-amber-950">
                      Peringatan Pasokan: {lowStockOutlets.length} Pangkalan Memerlukan Dropping Stok
                    </h3>
                    <Badge className="bg-amber-100 text-amber-800 border-amber-300 text-[10px] font-bold">
                      Stok Kritis &lt; 5 Tabung
                    </Badge>
                  </div>
                  <p className="text-xs text-amber-800/80 mt-0.5">
                    Stok tabung siap jual di pangkalan binaan Anda menipis. Segera jadwalkan pengiriman stok (DO) agar pasokan energi masyarakat tetap lancar.
                  </p>
                </div>
              </div>

              {/* Tombol Kontrol (Navigasi Geser & Ciutkan/Buka) */}
              <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                {!isLowStockAlertCollapsed && lowStockOutlets.length > 1 && (
                  <div className="flex items-center gap-1 bg-white/80 p-0.5 rounded-xl border border-amber-200 shadow-2xs">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => scrollLowStock("left")}
                      className="size-7 text-amber-900 hover:bg-amber-100 rounded-lg cursor-pointer"
                      title="Geser ke kiri"
                    >
                      <RiArrowLeftSLine className="size-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => scrollLowStock("right")}
                      className="size-7 text-amber-900 hover:bg-amber-100 rounded-lg cursor-pointer"
                      title="Geser ke kanan"
                    >
                      <RiArrowRightSLine className="size-4" />
                    </Button>
                  </div>
                )}

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsLowStockAlertCollapsed((prev) => !prev)}
                  className="h-8 text-xs font-semibold bg-white/90 border-amber-300 text-amber-900 hover:bg-amber-100/70 rounded-xl gap-1.5 shadow-2xs cursor-pointer"
                >
                  {isLowStockAlertCollapsed ? (
                    <>
                      <span>Lihat Rincian ({lowStockOutlets.length})</span>
                      <RiArrowDownSLine className="size-3.5" />
                    </>
                  ) : (
                    <>
                      <span>Ciutkan Peringatan</span>
                      <RiArrowUpSLine className="size-3.5" />
                    </>
                  )}
                </Button>
              </div>
            </div>

            {/* Konten Rincian Pangkalan (Hanya tampil jika tidak diciutkan) */}
            {!isLowStockAlertCollapsed && (
              <div className="mt-4 pt-3.5 border-t border-amber-200/80 space-y-2">
                {lowStockOutlets.length > 1 && (
                  <div className="flex items-center justify-between px-1 text-[11px] text-amber-900/80">
                    <span>
                      Menampilkan <b>{lowStockOutlets.length}</b> pangkalan memerlukan pasokan stok:
                    </span>
                    <span className="hidden sm:inline-flex items-center gap-1 font-medium text-amber-800">
                      Geser horizontal ke kanan untuk melihat pangkalan lainnya &rarr;
                    </span>
                  </div>
                )}

                {/* Horizontal In-Frame Scrolling Container */}
                <div
                  ref={lowStockScrollRef}
                  className="flex items-stretch gap-3 overflow-x-auto pb-3.5 pt-1 px-1 scroll-smooth snap-x snap-mandatory focus:outline-hidden"
                  style={{
                    scrollbarWidth: "thin",
                    scrollbarColor: "#D97706 rgba(254, 243, 199, 0.7)",
                  }}
                >
                  {lowStockOutlets.map(({ outlet, totalReady, criticalItems }) => (
                    <div
                      key={outlet.outlet_id}
                      className="w-[300px] sm:w-[325px] md:w-[340px] shrink-0 snap-start p-3.5 rounded-xl bg-white/95 border border-amber-200/90 shadow-2xs flex flex-col justify-between gap-3 hover:border-amber-300 hover:shadow-xs transition-all"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="font-bold text-slate-900 text-xs leading-snug line-clamp-1" title={outlet.nama_outlet}>
                            {outlet.nama_outlet}
                          </h4>
                          <span
                            className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${
                              totalReady === 0
                                ? "bg-red-100 text-red-700 border-red-200"
                                : "bg-amber-100 text-amber-800 border-amber-200"
                            }`}
                          >
                            Total: {totalReady} Tabung
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 line-clamp-1">
                          📍 {outlet.kecamatan || outlet.kota_kabupaten || "Bandung Raya"}
                          {outlet.nama_penanggungjawab ? ` • PIC: ${outlet.nama_penanggungjawab}` : ""}
                        </p>

                        {/* Rincian Varian yang < 5 (Sekarang mencakup 4 varian lengkap: 5.5kg, 12kg, Canister 220g, 50kg) */}
                        <div className="pt-1 space-y-1">
                          {criticalItems.length > 0 ? (
                            criticalItems.map((item) => (
                              <div
                                key={item.productId}
                                className="flex items-center justify-between text-[11px] px-2 py-1 rounded-lg bg-amber-50/70 border border-amber-100/90"
                              >
                                <span className="text-slate-700 font-medium truncate pr-2">{item.productName}:</span>
                                <span
                                  className={`font-mono text-xs shrink-0 ${
                                    item.stockReady === 0
                                      ? "text-red-600 font-black"
                                      : "text-amber-800 font-bold"
                                  }`}
                                >
                                  {item.stockReady === 0 ? "KOSONG (0)" : `${item.stockReady} tabung`}
                                </span>
                              </div>
                            ))
                          ) : (
                            <div className="text-[11px] px-2 py-1 rounded-lg bg-amber-50/70 text-amber-800">
                              Total stok siap jual tersisa {totalReady} tabung (&lt; 5)
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Aksi Cepat */}
                      <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => handleSendSupply(outlet.outlet_id)}
                          className="flex-1 h-7 text-[11px] font-bold bg-[#0037B8] hover:bg-blue-800 text-white rounded-lg gap-1 shadow-2xs cursor-pointer"
                        >
                          <RiTruckLine className="size-3" />
                          <span>Kirim Pasokan (DO)</span>
                        </Button>
                        {outlet.no_hp_outlet && (
                          <a
                            href={`https://wa.me/${outlet.no_hp_outlet.replace(/\D/g, "")}?text=${encodeURIComponent(
                              `Halo Pengelola ${outlet.nama_outlet}, sistem kami mencatat stok tabung gas Bright Gas di pangkalan Anda saat ini tersisa ${totalReady} tabung (< 5). Apakah memerlukan jadwal dropping pasokan hari ini?`
                            )}`}
                            target="_blank"
                            rel="noreferrer"
                            className="h-7 px-2.5 inline-flex items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 text-[11px] font-semibold transition"
                            title="Hubungi Pangkalan via WhatsApp"
                          >
                            <RiWhatsappLine className="size-3.5" />
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

      {/* Agent KPI Cards — Hanya muncul pada menu Ringkasan & Gudang */}
      {(currentNav === "agent-overview" || currentNav === "overview" || currentNav === "dashboard") && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div
            onClick={() => navigateTo("stock-transfer")}
            className="bg-white p-5 rounded-2xl border border-[#EAECF0] shadow-2xs space-y-1 cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm hover:border-slate-300 group"
          >
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase">
              <span>Stok Gas di Gudang Agen</span>
              <RiGasStationLine className="size-4 text-[#0037B8]" />
            </div>
            <div className="text-2xl font-black text-[#0037B8]">
              {(agent.total_ready_stock || 0).toLocaleString("id-ID")} Tabung
            </div>
            <div className="flex items-center justify-between pt-0.5">
              <p className="text-xs text-slate-500">
                Kapasitas: {agent.kapasitas_gudang_tabung || 1500} Tabung
              </p>
              <span className="text-[11px] font-semibold text-[#0037B8] group-hover:underline inline-flex items-center gap-0.5">
                Kirim Pasokan DO <span className="transition-transform duration-200 group-hover:translate-x-1">→</span>
              </span>
            </div>
          </div>

          <div
            onClick={() => navigateTo("sub-outlets")}
            className="bg-white p-5 rounded-2xl border border-[#EAECF0] shadow-2xs space-y-1 cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm hover:border-slate-300 group"
          >
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase">
              <span>Mitra Pangkalan Binaan</span>
              <RiStore2Line className="size-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-black text-[#1D2939]">
              {activeBoundOutlets.length} Aktif
            </div>
            <div className="flex items-center justify-between pt-0.5">
              <p className="text-xs text-emerald-600 font-medium">
                Wilayah {agent.kota_kab}
              </p>
              <span className="text-[11px] font-semibold text-[#0037B8] group-hover:underline inline-flex items-center gap-0.5">
                Kelola Pangkalan <span className="transition-transform duration-200 group-hover:translate-x-1">→</span>
              </span>
            </div>
          </div>

          <div
            onClick={() => navigateTo("sub-outlets")}
            className="bg-white p-5 rounded-2xl border border-[#EAECF0] shadow-2xs space-y-1 cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm hover:border-slate-300 group"
          >
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase">
              <span>Total Gas Siap Jual di Pangkalan</span>
              <RiGasStationLine className="size-4 text-teal-600" />
            </div>
            <div className="text-2xl font-black text-teal-700">
              {totalBoundOutletsStock.toLocaleString("id-ID")} Tabung
            </div>
            <div className="flex items-center justify-between pt-0.5">
              <p className="text-xs text-slate-500">
                Akumulasi di seluruh pangkalan
              </p>
              <span className="text-[11px] font-semibold text-teal-700 group-hover:underline inline-flex items-center gap-0.5">
                Lihat Stok Binaan <span className="transition-transform duration-200 group-hover:translate-x-1">→</span>
              </span>
            </div>
          </div>

          <div
            onClick={() => navigateTo("outlet-requests")}
            className="bg-white p-5 rounded-2xl border border-[#EAECF0] shadow-2xs space-y-1 cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm hover:border-slate-300 group"
          >
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase">
              <span>Pesanan Masuk dari Pangkalan</span>
              <RiInboxArchiveLine className="size-4 text-[#0037B8]" />
            </div>
            <div className={`text-2xl font-black ${pendingIncomingRequests.length > 0 ? "text-[#0037B8]" : "text-slate-800"}`}>
              {pendingIncomingRequests.length} Permintaan
            </div>
            <div className="flex items-center justify-between pt-0.5">
              <p className="text-xs text-slate-500">
                {pendingIncomingRequests.length > 0 ? "Menunggu respon agen" : "Belum ada pesanan baru"}
              </p>
              <span className="text-[11px] font-semibold text-[#0037B8] group-hover:underline inline-flex items-center gap-0.5">
                Buka Pesanan <span className="transition-transform duration-200 group-hover:translate-x-1">→</span>
              </span>
            </div>
          </div>

          <div
            onClick={() => navigateTo("approvals")}
            className="bg-white p-5 rounded-2xl border border-[#EAECF0] shadow-2xs space-y-1 cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm hover:border-slate-300 group"
          >
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase">
              <span>Permohonan Pangkalan Baru</span>
              <RiNotification3Line className={`size-4 ${pendingBoundOutlets.length > 0 ? "text-amber-600" : "text-slate-500"}`} />
            </div>
            <div className={`text-2xl font-black ${pendingBoundOutlets.length > 0 ? "text-amber-600" : "text-slate-800"}`}>
              {pendingBoundOutlets.length} Permohonan
            </div>
            <div className="flex items-center justify-between pt-0.5">
              <p className="text-xs text-slate-500">
                {pendingBoundOutlets.length > 0 ? "Perlu verifikasi agen" : "Antrean verifikasi kosong"}
              </p>
              <span className="text-[11px] font-semibold text-amber-700 group-hover:underline inline-flex items-center gap-0.5">
                Buka Verifikasi <span className="transition-transform duration-200 group-hover:translate-x-1">→</span>
              </span>
            </div>
          </div>

          <div
            onClick={() => {
              if (currentNav !== "agent-overview") {
                navigateTo("agent-overview");
              }
              setTimeout(() => {
                const el = document.getElementById("tabel-stok-gudang");
                if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
              }, 100);
            }}
            className="bg-white p-5 rounded-2xl border border-[#EAECF0] shadow-2xs space-y-1 cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm hover:border-slate-300 group"
          >
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase">
              <span>Tabung Kosong & Rusak</span>
              <RiRefreshLine className="size-4 text-slate-600" />
            </div>
            <div className="text-2xl font-black text-[#1D2939]">
              {(agent.total_empty_stock || 0).toLocaleString("id-ID")} Kosong
            </div>
            <div className="flex items-center justify-between pt-0.5">
              <p className="text-xs text-slate-500">
                Rusak: {agent.total_quarantined_stock || 0} Tabung
              </p>
              <span className="text-[11px] font-semibold text-slate-700 group-hover:underline inline-flex items-center gap-0.5">
                Kelola Stok Fisik <span className="transition-transform duration-200 group-hover:translate-x-1">→</span>
              </span>
            </div>
          </div>
        </div>
      )}

      {/* MENU 4: PROFIL & TITIK PETA GUDANG AGEN */}
      {currentNav === "agent-profile" && (
        <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xs p-5 sm:p-6 space-y-5">
          <div className="border-b border-[#EAECF0] pb-4">
            <h3 className="font-bold text-base text-[#1D2939]">
              Pengaturan Biodata Perusahaan, Jam Operasional & Titik Gudang Induk
            </h3>
            <p className="text-xs text-slate-500">
              Informasi ini tampil di Peta Publik Pencarian Warga dan Peta
              Persebaran Pertamina.
            </p>
          </div>

          {agentProfileMsg && (
            <div
              className={`p-3 rounded-xl border text-xs font-bold ${
                agentProfileMsg.ok
                  ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                  : "bg-red-50 border-red-200 text-red-800"
              }`}
            >
              {agentProfileMsg.ok ? "✓ " : "✕ "}
              {agentProfileMsg.text}
            </div>
          )}

          <form
            onSubmit={handleSaveAgentProfile}
            className="grid grid-cols-1 sm:grid-cols-2 gap-4"
          >
            <div className="space-y-1">
              <Label className="text-xs font-bold text-slate-700">
                Nama Perusahaan Agen (PT)
              </Label>
              <Input
                required
                value={agName}
                onChange={(e) => setAgName(e.target.value)}
                className="h-9.5 text-xs rounded-xl"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-bold text-slate-700">
                Nama PIC / Manajer Area
              </Label>
              <Input
                required
                value={agManager}
                onChange={(e) => setAgManager(e.target.value)}
                className="h-9.5 text-xs rounded-xl"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-bold text-slate-700">
                Nomor WhatsApp Hotline Agen
              </Label>
              <PhoneInput
                defaultCountry="ID"
                value={agPhone}
                onChange={(val) => setAgPhone(val)}
                placeholder="812 3456 7890"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-700">
                  Jam Operasional
                </Label>
                <div className="grid grid-cols-2 gap-1.5">
                  <Input
                    type="time"
                    value={agOpen}
                    onChange={(e) => setAgOpen(e.target.value)}
                    className="h-9.5 text-xs rounded-xl"
                  />
                  <Input
                    type="time"
                    value={agClose}
                    onChange={(e) => setAgClose(e.target.value)}
                    className="h-9.5 text-xs rounded-xl"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-700">
                  Kapasitas Gudang (Tabung)
                </Label>
                <Input
                  type="number"
                  min={0}
                  value={agCapacity}
                  onChange={(e) => setAgCapacity(e.target.value)}
                  className="h-9.5 text-xs font-mono rounded-xl"
                />
              </div>
            </div>
            <div className="sm:col-span-2">
              <SmartAddressPinPicker
                variant="agen"
                address={agAddress}
                onAddressChange={setAgAddress}
                kecamatan={agKec}
                onKecamatanChange={setAgKec}
                kelurahan={agKel}
                onKelurahanChange={setAgKel}
                kotaKabupaten={agKota}
                onKotaKabupatenChange={setAgKota}
                kodePos={agKodePos}
                onKodePosChange={setAgKodePos}
                latitude={agLat}
                onLatitudeChange={setAgLat}
                longitude={agLng}
                onLongitudeChange={setAgLng}
              />
            </div>
            <div className="sm:col-span-2 pt-1">
              <Button
                type="submit"
                disabled={savingAgentProfile}
                className="bg-[#18181B] hover:bg-slate-800 text-white text-xs font-bold rounded-xl h-10 px-5"
              >
                {savingAgentProfile
                  ? "Menyimpan..."
                  : "Simpan Profil & Koordinat Gudang"}
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* MENU 1: RINGKASAN & GUDANG INDUK */}
      {currentNav === "agent-overview" && (
        <div id="tabel-stok-gudang" className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xs p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EAECF0] pb-4">
            <div>
              <h3 className="font-bold text-base text-[#1D2939]">
                Pengelolaan Stok Gudang Agen — {agent.nama_agen}
              </h3>
              <p className="text-xs text-slate-500">
                Pembaruan jumlah tabung gas siap jual, tabung kosong siap tukar, dan tabung rusak di gudang agen.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {saveSuccess && (
                <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200">
                  ✓ Stok Gudang Berhasil Disimpan!
                </span>
              )}
              {saveError && (
                <span className="text-xs font-bold text-red-600 bg-red-50 px-3 py-1.5 rounded-lg border border-red-200">
                  ✕ {saveError}
                </span>
              )}
              <Button
                type="button"
                disabled={savingWarehouse}
                onClick={handleSaveWarehouse}
                className="bg-[#18181B] hover:bg-slate-800 text-white text-xs font-bold rounded-xl h-9 px-4"
              >
                {savingWarehouse ? "Menyimpan..." : "Simpan Stok Gudang"}
              </Button>
            </div>
          </div>

          <Table>
            <TableHeader>
              <TableRow className="bg-[#F9FAFB]">
                <TableHead className="font-bold text-slate-500 text-xs uppercase">
                  Varian Produk Gas
                </TableHead>
                <TableHead className="font-bold text-slate-500 text-xs uppercase">
                  Harga Jual
                </TableHead>
                <TableHead className="font-bold text-slate-500 text-xs uppercase">
                  Gas Siap Jual
                </TableHead>
                <TableHead className="font-bold text-slate-500 text-xs uppercase">
                  Tabung Kosong
                </TableHead>
                <TableHead className="font-bold text-slate-500 text-xs uppercase">
                  Tabung Rusak
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {warehouseDraft.map((item, idx) => (
                <TableRow key={item.product_id} className="text-xs">
                  <TableCell className="font-bold text-[#1D2939]">
                    {item.nama_produk}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-semibold text-slate-400">
                        Rp
                      </span>
                      <Input
                        type="number"
                        min={0}
                        step={500}
                        value={item.harga_jual ?? item.harga_het}
                        onChange={(e) => {
                          const val = Number(e.target.value) || 0;
                          setWarehouseDraft((prev) =>
                            prev.map((row, i) =>
                              i === idx ? { ...row, harga_jual: val } : row
                            )
                          );
                        }}
                        className="w-32 h-8 text-xs font-mono font-bold text-slate-900 rounded-lg"
                      />
                    </div>
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      min={0}
                      value={item.stock_ready}
                      onChange={(e) => {
                        const val = Number(e.target.value) || 0;
                        setWarehouseDraft((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, stock_ready: val } : row
                          )
                        );
                      }}
                      className="w-28 h-8 text-xs font-bold text-[#0037B8] rounded-lg"
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      min={0}
                      value={item.stock_empty}
                      onChange={(e) => {
                        const val = Number(e.target.value) || 0;
                        setWarehouseDraft((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, stock_empty: val } : row
                          )
                        );
                      }}
                      className="w-24 h-8 text-xs rounded-lg"
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      min={0}
                      value={item.stock_quarantined}
                      onChange={(e) => {
                        const val = Number(e.target.value) || 0;
                        setWarehouseDraft((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, stock_quarantined: val } : row
                          )
                        );
                      }}
                      className="w-24 h-8 text-xs text-red-600 rounded-lg"
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* MENU 2: PANGKALAN BINAAN & PETA WILAYAH */}
      {currentNav === "sub-outlets" && (
        <div className="w-full min-w-0 max-w-full space-y-6">
          <div className="w-full min-w-0 max-w-full bg-white rounded-2xl border border-[#EAECF0] shadow-2xs p-4 sm:p-6 space-y-4 overflow-hidden">
            <div>
              <h3 className="font-bold text-base text-[#1D2939]">
                Peta Sebaran Pangkalan Binaan — Wilayah {agent.kota_kab}
              </h3>
              <p className="text-xs text-slate-500">
                Menampilkan titik Gudang {agent.nama_agen} beserta seluruh
                pangkalan aktif yang bekerja sama.
              </p>
            </div>
            <DynamicMapView
              entities={agentAreaEntities}
              selectedEntity={selectedMapEntity}
              onSelectEntity={setSelectedMapEntity}
              center={
                agent.latitude && agent.longitude
                  ? [agent.latitude, agent.longitude]
                  : undefined
              }
              zoom={agent.latitude && agent.longitude ? 13 : 11}
            />
          </div>

          <div className="w-full min-w-0 max-w-full bg-white rounded-2xl border border-[#EAECF0] shadow-2xs overflow-hidden">
            <div className="p-5 border-b border-[#EAECF0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-base text-[#1D2939]">
                  Daftar Pangkalan Binaan ({filteredBoundOutlets.length} Titik)
                </h3>
                <p className="text-xs text-slate-500">
                  Kelola profil, jam operasional, dan pantau stok pangkalan binaan Anda
                </p>
              </div>
              <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
                <Input
                  value={subOutletSearch}
                  onChange={(e) => setSubOutletSearch(e.target.value)}
                  placeholder="Cari nama / ID / kecamatan..."
                  className="w-full sm:w-52 h-8 text-xs rounded-lg bg-white"
                />
                <Select value={subOutletStatus} onValueChange={(v) => v && setSubOutletStatus(v)}>
                  <SelectTrigger className="w-full sm:w-36 h-8 text-xs rounded-lg bg-white">
                    <SelectValue>{subOutletStatus}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Semua">Semua Status</SelectItem>
                    <SelectItem value="Aktif">Aktif</SelectItem>
                    <SelectItem value="Pending_Approval">Menunggu Verifikasi</SelectItem>
                    <SelectItem value="Tidak Aktif">Tidak Aktif</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="w-full min-w-0 max-w-full overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-[#F9FAFB]">
                  <TableHead className="font-bold text-slate-500 text-xs uppercase">
                    ID & Nama Pangkalan
                  </TableHead>
                  <TableHead className="font-bold text-slate-500 text-xs uppercase">
                    Kecamatan & Alamat
                  </TableHead>
                  <TableHead className="font-bold text-slate-500 text-xs uppercase">
                    Penanggung Jawab & Kontak WA
                  </TableHead>
                  <TableHead className="font-bold text-slate-500 text-xs uppercase">
                    Gas Siap Jual
                  </TableHead>
                  <TableHead className="font-bold text-slate-500 text-xs uppercase">
                    Catatan Penjualan Harian
                  </TableHead>
                  <TableHead className="font-bold text-slate-500 text-xs uppercase">
                    Status
                  </TableHead>
                  <TableHead className="font-bold text-slate-500 text-xs uppercase text-right">
                    Aksi
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredBoundOutlets.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-xs text-slate-400">
                      Tidak ada pangkalan yang sesuai dengan filter pencarian.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredBoundOutlets.map((o) => {
                    const outletNotes = (o.outlet_id && outletSalesMap[o.outlet_id])
                      ? outletSalesMap[o.outlet_id]
                      : o.outlet_id
                      ? getOutletExcelNotes(o.outlet_id, o.nama_outlet)
                      : [];
                    const totalSoldTbg = outletNotes.reduce(
                      (acc, r) => acc + (Number(r.jumlah) || 0),
                      0
                    );
                    const totalOmzet = outletNotes.reduce(
                      (acc, r) => acc + (Number(r.total_harga) || 0),
                      0
                    );
                    return (
                      <TableRow key={o.outlet_id} className="text-xs">
                        <TableCell>
                          <div className="font-bold text-[#1D2939]">
                            {o.nama_outlet}
                          </div>
                          <div className="font-mono text-[10px] text-slate-400">
                            {o.id_registrasi}
                          </div>
                        </TableCell>
                        <TableCell className="text-slate-600">
                          {o.kecamatan}, {o.kota_kabupaten}
                          <div className="text-[11px] text-slate-400 truncate max-w-xs">
                            {o.alamat_lengkap}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="font-semibold text-slate-800">
                            {o.nama_penanggungjawab}
                          </div>
                          <a
                            href={`https://wa.me/${o.no_hp_outlet.replace(/\D/g, "")}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[11px] text-emerald-600 font-bold hover:underline inline-flex items-center gap-1"
                          >
                            <RiWhatsappLine className="size-3" /> {o.no_hp_outlet}
                          </a>
                        </TableCell>
                        <TableCell className="font-mono font-bold text-[#0037B8]">
                          {o.total_ready_stock || 0} Tabung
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
                              Aktif ({o.stock_status})
                            </Badge>
                          ) : (
                            <Badge className="bg-amber-50 text-amber-800 border-amber-200 text-[10px] font-bold">
                              {o.status_outlet}
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setSelectedOutletDetail(o)}
                              className="h-7 text-[11px] font-bold rounded-md gap-1 text-slate-700"
                            >
                              <RiInformationLine className="size-3" /> Detail
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setEditingOutlet(o);
                                setEditOutletPic(o.nama_penanggungjawab || "");
                                setEditOutletPhone(o.no_hp_outlet || "");
                                setEditOutletOpen(o.jam_buka || "07:00");
                                setEditOutletClose(o.jam_tutup || "17:00");
                                setEditOutletStatus(o.status_outlet || "Aktif");
                              }}
                              className="h-7 text-[11px] font-bold rounded-md gap-1"
                            >
                              <RiEditLine className="size-3" /> Edit
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
            </div>
          </div>
        </div>
      )}

      {/* MENU 3: APPROVAL OUTLET BARU & NOTIFIKASI PENDAFTAR */}
      {currentNav === "approvals" && (
        <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xs p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EAECF0] pb-4">
            <div>
              <h3 className="font-bold text-base text-[#1D2939]">
                Verifikasi & Persetujuan Pangkalan Baru — Regional{" "}
                {agent.kota_kab}
              </h3>
              <p className="text-xs text-slate-500">
                Verifikasi pendaftaran pangkalan resmi di bawah naungan{" "}
                <strong>{agent.nama_agen}</strong>. Setelah disetujui, pangkalan
                langsung aktif di peta publik dan dapat menerima pasokan gas.
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <Badge className="bg-amber-50 text-amber-800 border-amber-200 text-xs font-bold w-fit">
                {pendingBoundOutlets.length} Menunggu Verifikasi
              </Badge>
            </div>
          </div>

          {pendingBoundOutlets.length === 0 ? (
            <div className="p-8 text-center rounded-xl bg-slate-50 border border-dashed border-[#EAECF0] space-y-2">
              <RiCheckDoubleLine className="size-8 text-emerald-600 mx-auto" />
              <div className="text-sm font-bold text-[#1D2939]">
                Seluruh Permohonan Pangkalan di Wilayah {agent.kota_kab} Telah
                Diproses
              </div>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Tidak ada antrean pangkalan baru yang menunggu verifikasi saat
                ini. Seluruh pendaftaran mitra outlet baru yang memilih keagenan Anda akan otomatis muncul di sini.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {pendingBoundOutlets.map((o) => (
                <div
                  key={o.outlet_id}
                  className="p-4 rounded-xl border border-amber-200 bg-amber-50/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">
                        PENDAFTARAN PANGKALAN BARU
                      </span>
                      <span className="font-mono text-xs text-slate-500">
                        {o.id_registrasi}
                      </span>
                    </div>
                    <h4 className="font-bold text-sm text-[#1D2939]">
                      {o.nama_outlet}
                    </h4>
                    <p className="text-xs text-slate-600">
                      Pemilik / PIC: <strong>{o.nama_penanggungjawab}</strong> ·
                      WA: <strong>{o.no_hp_outlet}</strong> · Email:{" "}
                      {o.email_outlet}
                    </p>
                    <p className="text-xs text-slate-500">
                      Lokasi: {o.alamat_lengkap} (Kec. {o.kecamatan},{" "}
                      {o.kota_kabupaten})
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      type="button"
                      size="sm"
                      disabled={processingId === o.outlet_id}
                      onClick={() => handleApproveOutlet(o.outlet_id!, true)}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg h-9 gap-1.5"
                    >
                      <RiCheckLine className="size-4" /> Setujui & Aktifkan
                      Pangkalan
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={processingId === o.outlet_id}
                      onClick={() => {
                        setRejectingOutlet(o);
                        setOutletRejectReason("");
                      }}
                      className="border-red-200 text-red-600 hover:bg-red-50 text-xs font-bold rounded-lg h-9 gap-1"
                    >
                      <RiCloseLine className="size-4" /> Tolak
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MENU 4: TRANSFER STOK AGEN KE OUTLET (Diagram 26-29) */}
      {currentNav === "stock-transfer" && (
        <div className="space-y-6">
          <div id="agent-transfer-form" className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xs p-5 sm:p-6 space-y-5">
            <div className="border-b border-[#EAECF0] pb-4">
              <h3 className="font-bold text-base text-[#1D2939]">
                Kirim Pasokan Gas ke Pangkalan Binaan
              </h3>
              <p className="text-xs text-slate-500">
                Kirim pasokan tabung Bright Gas dari Gudang Agen {agent.nama_agen} ke pangkalan binaan.
                Stok gudang agen otomatis disesuaikan dan stok siap jual pangkalan bertambah.
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const targetOutlet = activeBoundOutlets.find(
                  (o) => String(o.outlet_id) === txOutletId
                );
                if (!targetOutlet) {
                  toast.error(
                    "Pangkalan Belum Dipilih",
                    "Silakan pilih salah satu pangkalan binaan tujuan transfer."
                  );
                  return;
                }
                const totalTxQty = Object.values(txQuantities).reduce((acc, q) => acc + (Number(q) || 0), 0);
                const activeTxItems = Object.entries(txQuantities)
                  .map(([pid, q]) => ({ productId: Number(pid), quantity: Number(q) || 0 }))
                  .filter((it) => it.quantity > 0);

                if (totalTxQty <= 0) {
                  toast.error(
                    "Jumlah Tabung Kosong",
                    "Silakan isi jumlah tabung minimal 1 tabung pada salah satu varian produk."
                  );
                  return;
                }
                for (const it of activeTxItems) {
                  const aItem = (agent.inventory || []).find(
                    (i) => Number(i.product_id) === it.productId
                  );
                  const available = aItem?.stock_ready || 0;
                  if (it.quantity > available) {
                    toast.error(
                      "Stok Gudang Tidak Mencukupi!",
                      `Stok siap jual untuk ${PRODUCT_LABEL_BY_ID[it.productId] || "produk"} di gudang ${agent.nama_agen} hanya ${available} tabung. Anda memasukkan ${it.quantity} tabung.`
                    );
                    return;
                  }
                }
                setTxConfirmOpen(true);
              }}
              className="space-y-4"
            >
              <div className="space-y-4">
                <div className="space-y-1">
                  <Label className="text-xs font-bold text-slate-700">
                    Pangkalan Tujuan Pengiriman
                  </Label>
                  <Select
                    value={txOutletId}
                    onValueChange={(v) => v && setTxOutletId(v)}
                  >
                    <SelectTrigger className="w-full h-9.5 text-xs rounded-xl bg-white">
                      <SelectValue placeholder="Pilih Pangkalan Binaan...">
                        {(() => {
                          const target =
                            allOutlets.find((o) => String(o.outlet_id) === String(txOutletId)) ||
                            activeBoundOutlets.find((o) => String(o.outlet_id) === String(txOutletId));
                          return target
                            ? `${target.nama_outlet} (${target.id_registrasi}) — Kec. ${target.kecamatan}`
                            : "Pilih Pangkalan Binaan...";
                        })()}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {activeBoundOutlets.map((o) => (
                        <SelectItem key={o.outlet_id} value={String(o.outlet_id)}>
                          {o.nama_outlet} ({o.id_registrasi}) — Kec. {o.kecamatan}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label className="text-xs font-bold text-slate-800">
                        Jumlah Tabung Dikirim per Varian Produk
                      </Label>
                      <p className="text-[11px] text-slate-500">
                        Isi jumlah tabung yang akan dikirim untuk masing-masing varian Bright Gas.
                      </p>
                    </div>
                    <span className="text-xs font-medium text-slate-500 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200">
                      Total: <strong className="text-[#0037B8] font-bold font-mono">
                        {Object.values(txQuantities).reduce((acc, q) => acc + (Number(q) || 0), 0)} Tabung
                      </strong>
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {AGENT_TRANSFER_VARIANTS.map((prod) => {
                      const aItem = (agent.inventory || []).find((i) => Number(i.product_id) === prod.id);
                      const available = aItem?.stock_ready || 0;
                      const qty = txQuantities[prod.id] || 0;
                      const isExceeded = available > 0 && qty > available;
                      const isZeroStock = available <= 0;

                      return (
                        <div
                          key={prod.id}
                          className={`p-3.5 rounded-xl border transition-all ${
                            qty > 0
                              ? "bg-blue-50/50 border-[#0037B8]/40 shadow-2xs"
                              : "bg-slate-50/60 border-slate-200"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-1 mb-2">
                            <div>
                              <span className="block text-xs font-bold text-slate-900 leading-snug">
                                {prod.name}
                              </span>
                              <span className="text-[10px] text-slate-500 font-medium">
                                {prod.weight}
                              </span>
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                                available > 0
                                  ? "bg-blue-100 text-[#0037B8]"
                                  : "bg-slate-200 text-slate-600"
                              }`}
                            >
                              {available > 0 ? `Tersedia: ${available}` : "Stok 0"}
                            </span>
                          </div>

                          <div className="space-y-1">
                            <div className="flex items-center justify-between">
                              <label className="text-[11px] font-semibold text-slate-600">
                                Jumlah Tabung
                              </label>
                              {isExceeded && (
                                <span className="text-[10px] font-bold text-red-600">
                                  Maks {available}
                                </span>
                              )}
                            </div>
                            <Input
                              type="number"
                              min={0}
                              max={available > 0 ? available : 0}
                              disabled={isZeroStock}
                              value={isZeroStock ? 0 : qty || ""}
                              onChange={(e) => {
                                const val = Math.max(0, parseInt(e.target.value, 10) || 0);
                                setTxQuantities((prev) => ({
                                  ...prev,
                                  [prod.id]: val,
                                }));
                              }}
                              placeholder={isZeroStock ? "Stok 0" : "0"}
                              className={`h-9 text-xs font-bold rounded-lg bg-white ${
                                isExceeded ? "border-red-500 focus-visible:ring-red-400" : ""
                              }`}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-bold text-slate-700">
                    Catatan Pengiriman / Armada Truk / Driver
                  </Label>
                  <Input
                    value={txNotes}
                    onChange={(e) => setTxNotes(e.target.value)}
                    placeholder="Contoh: Truk Pick Up D 1234 XY · Driver Pak Yanto"
                    className="h-9.5 text-xs rounded-xl"
                  />
                </div>
              </div>

              {(() => {
                const totalTxQty = Object.values(txQuantities).reduce((acc, q) => acc + (Number(q) || 0), 0);
                const activeTxItems = Object.entries(txQuantities)
                  .map(([pid, q]) => ({ productId: Number(pid), quantity: Number(q) || 0 }))
                  .filter((it) => it.quantity > 0);
                const hasExceeded = activeTxItems.some((it) => {
                  const avail = (agent.inventory || []).find((i) => Number(i.product_id) === it.productId)?.stock_ready || 0;
                  return it.quantity > avail;
                });

                return (
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                    <div className="text-xs text-slate-500">
                      {totalTxQty > 0 ? (
                        <span>
                          Rincian:{" "}
                          <strong className="text-slate-800">
                            {activeTxItems.map((it) => `${it.quantity} Tbg ${PRODUCT_LABEL_BY_ID[it.productId]}`).join(" · ")}
                          </strong>
                        </span>
                      ) : (
                        <span>Tentukan minimal 1 varian tabung yang akan dikirimkan.</span>
                      )}
                    </div>
                    <Button
                      type="submit"
                      disabled={
                        activeBoundOutlets.length === 0 ||
                        totalTxQty === 0 ||
                        hasExceeded
                      }
                      className="bg-[#18181B] hover:bg-slate-800 text-white text-xs font-bold rounded-xl h-10 px-5 gap-2 w-full sm:w-auto"
                    >
                      <RiTruckLine className="size-4" />
                      {totalTxQty === 0
                        ? "Masukkan Jumlah Tabung Minimal 1 Varian"
                        : `Kirim Pasokan Gas (${totalTxQty} Tabung) ke Pangkalan`}
                    </Button>
                  </div>
                );
              })()}
            </form>
          </div>

          {/* Riwayat Surat Jalan Pengiriman ke Pangkalan (Master-Detail 1-to-Many Architecture) */}
          <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xs overflow-hidden">
            <div className="p-5 border-b border-[#EAECF0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-base text-[#1D2939] flex items-center gap-2">
                  <RiFileTextLine className="size-5 text-[#0037B8]" />
                  <span>Riwayat Surat Jalan Pengiriman ke Pangkalan ({suratJalanHistory.length} Surat Jalan)</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Daftar dokumen Surat Jalan resmi pengiriman pasokan gas multi-varian ke pangkalan binaan.
                </p>
              </div>
              <Badge className="bg-blue-50 text-[#0037B8] border-blue-200 text-xs font-bold w-fit">
                1 Surat Jalan = 1 Pengiriman Terpadu
              </Badge>
            </div>
            <Table>
              <TableHeader>
                <TableRow className="bg-[#F9FAFB]">
                  <TableHead className="font-bold text-slate-500 text-xs uppercase">No Surat Jalan</TableHead>
                  <TableHead className="font-bold text-slate-500 text-xs uppercase">Waktu Pengiriman</TableHead>
                  <TableHead className="font-bold text-slate-500 text-xs uppercase">Pangkalan Tujuan</TableHead>
                  <TableHead className="font-bold text-slate-500 text-xs uppercase">Total Pasokan</TableHead>
                  <TableHead className="font-bold text-slate-500 text-xs uppercase">Rincian Varian Tabung</TableHead>
                  <TableHead className="font-bold text-slate-500 text-xs uppercase">Status</TableHead>
                  <TableHead className="font-bold text-slate-500 text-xs uppercase text-right">Aksi Dokumen</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {suratJalanHistory.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-xs text-slate-400">
                      Belum ada riwayat surat jalan pengiriman pasokan gas ke pangkalan.
                    </TableCell>
                  </TableRow>
                ) : (
                  suratJalanHistory.map((sj) => (
                    <TableRow key={sj.id} className="text-xs hover:bg-slate-50/80 transition-colors">
                      <TableCell className="font-mono font-bold text-[#0037B8] whitespace-nowrap">
                        {sj.nomor_surat_jalan}
                      </TableCell>
                      <TableCell className="text-slate-600 whitespace-nowrap">
                        {new Date(sj.tanggal_pengiriman).toLocaleString("id-ID", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </TableCell>
                      <TableCell className="font-bold text-[#1D2939] whitespace-nowrap">
                        {sj.outlet_name}
                      </TableCell>
                      <TableCell>
                        <span className="font-mono font-bold text-slate-900 bg-slate-100 px-2.5 py-1 rounded-lg">
                          {sj.total_tabung} Tabung
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1.5 max-w-md">
                          {sj.items.map((it, idx) => (
                            <span
                              key={idx}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50/80 border border-blue-100 text-slate-700 text-[11px]"
                            >
                              <span className="font-bold text-[#0037B8]">{it.jumlah}×</span>
                              <span>{it.nama_produk}</span>
                            </span>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] font-bold">
                          {sj.status || "Selesai"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={downloadingSjId === sj.id}
                            onClick={() => handleDownloadSuratJalanPdf(sj)}
                            className="h-8 text-xs font-bold rounded-lg border-blue-200 text-[#0037B8] hover:bg-blue-50 gap-1.5 shadow-2xs"
                            title="Download langsung file PDF tanpa print dialog"
                          >
                            <RiDownload2Line
                              className={`size-3.5 ${
                                downloadingSjId === sj.id ? "animate-bounce" : ""
                              }`}
                            />
                            <span>
                              {downloadingSjId === sj.id
                                ? "Mengunduh..."
                                : "Unduh PDF"}
                            </span>
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setSelectedSuratJalan(sj);
                              setIsSuratJalanDialogOpen(true);
                            }}
                            className="h-8 text-xs font-semibold rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 gap-1"
                            title="Lihat Detail Dokumen"
                          >
                            <RiEyeLine className="size-3.5" />
                            <span className="hidden sm:inline">Detail</span>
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
      )}

      {/* MENU 5: PERMINTAAN STOK MASUK DARI OUTLET (Diagram 08, 30-34) */}
      {currentNav === "outlet-requests" && (
        <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xs p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EAECF0] pb-4">
            <div>
              <h3 className="font-bold text-base text-[#1D2939]">
                Pesanan Masuk dari Pangkalan Binaan ({incomingRequests.length} Pesanan)
              </h3>
              <p className="text-xs text-slate-500">
                Kelola pesanan pasokan tabung gas dari mitra pangkalan resmi di bawah naungan {agent.nama_agen}.
              </p>
            </div>
            <Badge className="bg-blue-50 text-[#0037B8] border-blue-200 text-xs font-bold w-fit">
              {pendingIncomingRequests.length} Perlu Diproses
            </Badge>
          </div>

          <Table>
            <TableHeader>
              <TableRow className="bg-[#F9FAFB]">
                <TableHead className="font-bold text-slate-500 text-xs uppercase">No Pesanan</TableHead>
                <TableHead className="font-bold text-slate-500 text-xs uppercase">Tanggal</TableHead>
                <TableHead className="font-bold text-slate-500 text-xs uppercase">Pangkalan Pemohon</TableHead>
                <TableHead className="font-bold text-slate-500 text-xs uppercase">Varian & Jumlah</TableHead>
                <TableHead className="font-bold text-slate-500 text-xs uppercase">Prioritas</TableHead>
                <TableHead className="font-bold text-slate-500 text-xs uppercase">Status</TableHead>
                <TableHead className="font-bold text-slate-500 text-xs uppercase">Catatan</TableHead>
                <TableHead className="font-bold text-slate-500 text-xs uppercase text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {incomingRequests.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-xs text-slate-400">
                    Belum ada pesanan pasokan gas yang masuk dari pangkalan binaan.
                  </TableCell>
                </TableRow>
              ) : (
                incomingRequests.map((req) => {
                  const items = req.items || [];
                  const totalRequestedQty = items.reduce((sum, it) => sum + (Number(it.jumlah_diminta) || 0), 0);
                  const canFulfill = items.every((it) => {
                    const aInv = (agent.inventory || []).find((i) => Number(i.product_id) === Number(it.product_id));
                    return (aInv?.stock_ready || 0) >= Number(it.jumlah_diminta || 0);
                  });

                  return (
                    <TableRow key={req.id} className="text-xs">
                      <TableCell className="font-mono text-slate-500">{req.nomor_tiket}</TableCell>
                      <TableCell className="text-slate-600">
                        {new Date(req.created_at).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "short",
                        })}
                      </TableCell>
                      <TableCell className="font-bold text-[#1D2939]">{req.sender_name}</TableCell>
                      <TableCell>
                        <span className="font-bold text-slate-800">
                          {items.length === 1 ? items[0].nama_produk : `${items.length} Varian Produk`}
                        </span>{" "}
                        <span className="font-mono font-bold text-[#0037B8]">({totalRequestedQty} Tbg)</span>
                      </TableCell>
                      <TableCell>
                        {req.priority === "Urgent_Safety" ? (
                          <Badge className="bg-red-50 text-red-700 border-red-200 text-[10px] font-bold">
                            Mendesak
                          </Badge>
                        ) : (
                          <Badge className="bg-slate-100 text-slate-700 border-slate-200 text-[10px] font-bold">
                            Normal
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge
                          className={`text-[10px] font-bold ${
                            req.status === "Disetujui" || req.status === "Selesai"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : req.status === "Ditolak"
                              ? "bg-red-50 text-red-700 border-red-200"
                              : "bg-amber-50 text-amber-800 border-amber-200"
                          }`}
                        >
                          {req.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-slate-500 max-w-[180px] truncate">
                        {req.catatan_pengirim || "-"}
                        {req.catatan_tanggapan && (
                          <div className="text-[10px] text-blue-600">Tanggapan: {req.catatan_tanggapan}</div>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => setSelectedTicketDetail(req)}
                            className="h-7 px-2 text-slate-700 hover:bg-slate-50 text-[11px] font-bold rounded-md gap-1"
                          >
                            <RiInformationLine className="size-3.5" /> Detail
                          </Button>
                          {(req.status === "Diajukan" || req.status === "Ditinjau") && (
                            <>
                              <Button
                                type="button"
                                size="sm"
                                onClick={() => {
                                  if (!canFulfill) {
                                    const deficient = items.find((it) => {
                                      const aInv = (agent.inventory || []).find(
                                        (i) => Number(i.product_id) === Number(it.product_id)
                                      );
                                      return (aInv?.stock_ready || 0) < Number(it.jumlah_diminta || 0);
                                    });
                                    const aInv = (agent.inventory || []).find(
                                      (i) => Number(i.product_id) === Number(deficient?.product_id)
                                    );
                                    toast.error(
                                      "Stok Gudang Tidak Mencukupi!",
                                      `Stok siap jual di gudang Anda untuk "${deficient?.nama_produk || "produk ini"}" (${aInv?.stock_ready || 0} tbg) tidak mencukupi permintaan ${deficient?.jumlah_diminta || 0} tbg.`
                                    );
                                    return;
                                  }
                                  setTicketToApprove(req);
                                }}
                                className="h-7 px-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold rounded-md gap-1"
                              >
                                <RiCheckLine className="size-3.5" /> Setujui
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setTicketToReject(req);
                                  setTicketRejectReason("");
                                }}
                                className="h-7 px-2 border-red-200 text-red-600 hover:bg-red-50 text-[11px] font-bold rounded-md gap-1"
                              >
                                <RiCloseLine className="size-3.5" /> Tolak
                              </Button>
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      )}

      {/* DIALOG: EDIT PANGKALAN BINAAN (Diagram 16) */}
      {editingOutlet && (
        <Dialog open={!!editingOutlet} onOpenChange={(open) => !open && setEditingOutlet(null)}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-base font-bold text-[#1D2939]">
                Edit Pangkalan: {editingOutlet.nama_outlet}
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500">
                Perbarui PIC, nomor kontak WhatsApp, jam operasional, dan status kemitraan.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3 py-2">
              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-700">Nama Penanggung Jawab (PIC)</Label>
                <Input
                  value={editOutletPic}
                  onChange={(e) => setEditOutletPic(e.target.value)}
                  className="h-9 text-xs rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-700">Nomor HP / WhatsApp</Label>
                <PhoneInput
                  defaultCountry="ID"
                  value={editOutletPhone}
                  onChange={(val) => setEditOutletPhone(val)}
                  placeholder="812 3456 7890"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs font-bold text-slate-700">Jam Buka</Label>
                  <Input
                    type="time"
                    value={editOutletOpen}
                    onChange={(e) => setEditOutletOpen(e.target.value)}
                    className="h-9 text-xs rounded-xl"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-bold text-slate-700">Jam Tutup</Label>
                  <Input
                    type="time"
                    value={editOutletClose}
                    onChange={(e) => setEditOutletClose(e.target.value)}
                    className="h-9 text-xs rounded-xl"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-700">Status Kemitraan Pangkalan</Label>
                <Select value={editOutletStatus} onValueChange={(v) => v && setEditOutletStatus(v)}>
                  <SelectTrigger className="h-9 text-xs rounded-xl bg-white">
                    <SelectValue>
                      {editOutletStatus === "Pending_Approval" ? "Menunggu Verifikasi" : editOutletStatus}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Aktif">Aktif</SelectItem>
                    <SelectItem value="Pending_Approval">Menunggu Verifikasi</SelectItem>
                    <SelectItem value="Tidak Aktif">Tidak Aktif</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setEditingOutlet(null)}
                className="text-xs font-bold rounded-lg"
              >
                Batal
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={savingOutletEdit || !editOutletPic.trim() || !editOutletPhone.trim()}
                onClick={async () => {
                  if (!editingOutlet.outlet_id) return;
                  setSavingOutletEdit(true);
                  await saveOutletProfileInDb({
                    outletId: editingOutlet.outlet_id,
                    namaOutlet: editingOutlet.nama_outlet,
                    namaPenanggungjawab: editOutletPic.trim(),
                    noHpOutlet: editOutletPhone.trim(),
                    jamBuka: editOutletOpen,
                    jamTutup: editOutletClose,
                    statusOutlet: editOutletStatus,
                    alamatLengkap: editingOutlet.alamat_lengkap || "",
                    kecamatan: editingOutlet.kecamatan || "",
                  });
                  toast.success(
                    "Profil Pangkalan Berhasil Diperbarui",
                    `Data operasional ${editingOutlet.nama_outlet} telah berhasil disimpan.`
                  );
                  await onRefresh();
                  setSavingOutletEdit(false);
                  setEditingOutlet(null);
                }}
                className="bg-[#18181B] hover:bg-slate-800 text-white text-xs font-bold rounded-lg"
              >
                {savingOutletEdit ? "Menyimpan..." : "Simpan Perubahan"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* DIALOG: ALASAN PENOLAKAN OUTLET BARU (Diagram 21) */}
      {rejectingOutlet && (
        <Dialog open={!!rejectingOutlet} onOpenChange={(open) => !open && setRejectingOutlet(null)}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-base font-bold text-[#1D2939]">
                Tolak Pendaftaran: {rejectingOutlet.nama_outlet}
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500">
                Masukkan alasan resmi penolakan permohonan kemitraan outlet ini.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3 py-2">
              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-700">Alasan Penolakan</Label>
                <textarea
                  rows={3}
                  value={outletRejectReason}
                  onChange={(e) => setOutletRejectReason(e.target.value)}
                  placeholder="Contoh: Lokasi radius terlalu dekat dengan pangkalan lain / persyaratan berkas fisik belum terpenuhi."
                  className="w-full rounded-xl border border-[#EAECF0] p-2.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                />
              </div>
            </div>
            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setRejectingOutlet(null)}
                className="text-xs font-bold rounded-lg"
              >
                Batal
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={submittingOutletReject || !outletRejectReason.trim()}
                onClick={async () => {
                  if (!rejectingOutlet.outlet_id) return;
                  setSubmittingOutletReject(true);
                  await approveOrRejectOutletInDb({
                    outletId: rejectingOutlet.outlet_id,
                    approve: false,
                    note: outletRejectReason.trim() || `Ditolak oleh Agen ${agent.nama_agen}`,
                  });
                  toast.info(
                    "Pendaftaran Outlet Ditolak",
                    `Pendaftaran ${rejectingOutlet.nama_outlet} telah ditolak. Alasan penolakan telah tercatat.`
                  );
                  await onRefresh();
                  setSubmittingOutletReject(false);
                  setRejectingOutlet(null);
                }}
                className="bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-lg"
              >
                {submittingOutletReject ? "Memproses..." : "Konfirmasi Tolak Outlet"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* ALERT DIALOG: KONFIRMASI TRANSFER STOK (Diagram 27) */}
      <AlertDialog open={txConfirmOpen} onOpenChange={setTxConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base font-bold text-[#1D2939]">
              Konfirmasi Pengiriman Pasokan ke Pangkalan
            </AlertDialogTitle>
            {(() => {
              const totalTxQty = Object.values(txQuantities).reduce((acc, q) => acc + (Number(q) || 0), 0);
              const activeTxItems = Object.entries(txQuantities)
                .map(([pid, q]) => ({ productId: Number(pid), quantity: Number(q) || 0 }))
                .filter((it) => it.quantity > 0);
              const targetOutlet = activeBoundOutlets.find((o) => String(o.outlet_id) === txOutletId);

              return (
                <AlertDialogDescription className="text-xs text-slate-600 space-y-2.5">
                  <p>
                    Apakah Anda yakin mengirimkan pasokan sejumlah total{" "}
                    <strong className="text-slate-900">{totalTxQty} Tabung</strong> ke pangkalan{" "}
                    <strong>{targetOutlet?.nama_outlet || "Pangkalan Terpilih"}</strong>?
                  </p>
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5 text-slate-700">
                    <span className="font-bold text-[11px] text-slate-500 uppercase tracking-wider block mb-1">
                      Rincian Tabung per Varian:
                    </span>
                    {activeTxItems.map((it) => (
                      <div key={it.productId} className="flex justify-between items-center text-xs">
                        <span>{PRODUCT_LABEL_BY_ID[it.productId] || `Produk #${it.productId}`}</span>
                        <strong className="text-[#0037B8] font-mono font-bold">{it.quantity} Tabung</strong>
                      </div>
                    ))}
                  </div>
                  {txNotes.trim() && (
                    <p className="text-[11px] text-slate-500 italic">
                      Catatan: {txNotes.trim()}
                    </p>
                  )}
                  <p className="text-[11px] text-slate-500">
                    Stok gudang agen {agent.nama_agen} otomatis berkurang dan stok siap jual pangkalan bertambah.
                  </p>
                </AlertDialogDescription>
              );
            })()}
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="text-xs font-bold rounded-lg">Batal</AlertDialogCancel>
            <AlertDialogAction
              disabled={isSubmittingTransfer}
              onClick={async () => {
                const targetOutlet = activeBoundOutlets.find(
                  (o) => String(o.outlet_id) === txOutletId
                );
                if (!targetOutlet) return;
                const totalTxQty = Object.values(txQuantities).reduce((acc, q) => acc + (Number(q) || 0), 0);
                const activeTxItems = Object.entries(txQuantities)
                  .map(([pid, q]) => ({ productId: Number(pid), quantity: Number(q) || 0 }))
                  .filter((it) => it.quantity > 0);

                setIsSubmittingTransfer(true);
                const res = await transferStockAgentToOutletInDb({
                  agent,
                  outlet: targetOutlet,
                  items: activeTxItems,
                  armada: txArmada || undefined,
                  driver: txDriver || undefined,
                  catatan: txNotes.trim() || undefined,
                });
                if (res.success) {
                  const freshSj = await fetchSuratJalanHistoryFromDb(agent.mitra_id);
                  setSuratJalanHistory(freshSj);
                  const freshSt = await fetchStockTransferHistoryFromDb(agent.mitra_id);
                  setStockTransferHistory(freshSt);
                  toast.success(
                    "Pengiriman Pasokan Berhasil!",
                    `Surat Jalan ${res.suratJalan?.nomor_surat_jalan || ""} berhasil diterbitkan untuk ${targetOutlet.nama_outlet} (${totalTxQty} Tabung).`
                  );
                  setTxQuantities({ 1: 0, 2: 0, 3: 0, 4: 0 });
                  await onRefresh();
                  setTxNotes("");
                } else {
                  toast.error(
                    "Pengiriman Gagal",
                    res.error || "Gagal memproses pengiriman pasokan."
                  );
                }
                setIsSubmittingTransfer(false);
                setTxConfirmOpen(false);
              }}
              className="bg-[#18181B] hover:bg-slate-800 text-white text-xs font-bold rounded-lg"
            >
              {isSubmittingTransfer ? "Mengirim..." : "Ya, Kirim Pasokan"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ALERT DIALOG: SETUJUI PERMINTAAN RESTOCK (Diagram 32) */}
      <AlertDialog open={!!ticketToApprove} onOpenChange={(open) => !open && setTicketToApprove(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base font-bold text-[#1D2939]">
              Setujui Pesanan Pasokan Pangkalan
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-slate-600 space-y-2">
              <p>
                Apakah Anda yakin menyetujui pesanan pasokan dari{" "}
                <strong>{ticketToApprove?.sender_name}</strong>?
              </p>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5 text-slate-700">
                <span className="font-bold text-[11px] text-slate-500 uppercase tracking-wider block mb-1">
                  Rincian Tabung Diminta:
                </span>
                {(ticketToApprove?.items || []).map((it, idx) => (
                  <div key={idx} className="flex justify-between items-center text-xs">
                    <span>{it.nama_produk || `Produk ID ${it.product_id}`}</span>
                    <strong className="text-emerald-700 font-mono font-bold">{it.jumlah_diminta} Tabung</strong>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-slate-500">
                Stok gudang agen akan otomatis dipotong dan dialokasikan ke armada pengiriman. Pangkalan akan mengonfirmasi penerimaan fisik begitu tabung tiba untuk menambah saldo stok tokonya.
              </p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="text-xs font-bold rounded-lg">Batal</AlertDialogCancel>
            <AlertDialogAction
              disabled={isApprovingTicket}
              onClick={async () => {
                if (!ticketToApprove) return;
                setIsApprovingTicket(true);
                const res = await updateTicketStatusInDb({
                  ticketId: ticketToApprove.id,
                  nextStatus: "Disetujui",
                  catatanTanggapan: "Pesanan pasokan disetujui resmi oleh agen pembina. Tabung gas dialokasikan ke armada pengiriman.",
                });
                if (res.success) {
                  toast.success(
                    "Pesanan Pasokan Disetujui!",
                    `Stok tabung telah dialokasikan ke armada pengiriman menuju ${ticketToApprove.sender_name}.`
                  );
                  await onRefresh();
                } else {
                  toast.error("Gagal Memproses Tiket", res.error);
                }
                setIsApprovingTicket(false);
                setTicketToApprove(null);
              }}
              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg"
            >
              {isApprovingTicket ? "Memproses..." : "Ya, Setujui Pesanan"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* DIALOG: TOLAK PERMINTAAN RESTOCK (Diagram 33) */}
      {ticketToReject && (
        <Dialog open={!!ticketToReject} onOpenChange={(open) => !open && setTicketToReject(null)}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-base font-bold text-[#1D2939]">
                Tolak Pesanan Pasokan: {ticketToReject.nomor_tiket}
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500">
                Masukkan alasan penolakan pesanan pasokan dari pangkalan {ticketToReject.sender_name}.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3 py-2">
              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-700">Alasan Penolakan</Label>
                <textarea
                  rows={3}
                  value={ticketRejectReason}
                  onChange={(e) => setTicketRejectReason(e.target.value)}
                  placeholder="Contoh: Alokasi pengiriman wilayah ini penuh untuk hari ini / armada sedang dalam perbaikan."
                  className="w-full rounded-xl border border-[#EAECF0] p-2.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setTicketToReject(null)}
                className="text-xs font-bold rounded-lg"
              >
                Batal
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={isRejectingTicket || !ticketRejectReason.trim()}
                onClick={async () => {
                  if (!ticketToReject) return;
                  setIsRejectingTicket(true);
                  const res = await updateTicketStatusInDb({
                    ticketId: ticketToReject.id,
                    nextStatus: "Ditolak",
                    catatanTanggapan: ticketRejectReason.trim() || "Permintaan stok ditolak oleh agen.",
                  });
                  if (res.success) {
                    toast.info(
                      "Permintaan Stok Ditolak",
                      `Pangkalan ${ticketToReject.sender_name} telah menerima notifikasi penolakan.`
                    );
                    await onRefresh();
                  }
                  setIsRejectingTicket(false);
                  setTicketToReject(null);
                }}
                className="bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-lg"
              >
                {isRejectingTicket ? "Memproses..." : "Konfirmasi Tolak Permintaan"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* DIALOG: DETAIL OUTLET BINAAN (Diagram 14) */}
      {selectedOutletDetail && (
        <Dialog open={!!selectedOutletDetail} onOpenChange={(open) => !open && setSelectedOutletDetail(null)}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <div className="flex items-center gap-2">
                <Badge
                  className={
                    selectedOutletDetail.status_outlet === "Aktif"
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] font-bold"
                      : "bg-amber-50 text-amber-800 border-amber-200 text-[10px] font-bold"
                  }
                >
                  {selectedOutletDetail.status_outlet}
                </Badge>
                <span className="font-mono text-xs text-slate-400">{selectedOutletDetail.id_registrasi}</span>
              </div>
              <DialogTitle className="text-base font-bold text-[#1D2939] pt-1">
                {selectedOutletDetail.nama_outlet}
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500">
                Pangkalan Resmi binaan {agent.nama_agen} di wilayah {selectedOutletDetail.kecamatan}.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3 py-2 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-[#EAECF0] space-y-2 text-slate-700">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-[11px] text-slate-400 block">Penanggung Jawab</span>
                    <span className="font-bold text-slate-900">{selectedOutletDetail.nama_penanggungjawab || "-"}</span>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-400 block">No. WhatsApp / HP</span>
                    <a
                      href={`https://wa.me/${(selectedOutletDetail.no_hp_outlet || "").replace(/\D/g, "")}`}
                      target="_blank"
                      rel="noreferrer"
                      className="font-bold text-emerald-600 hover:underline inline-flex items-center gap-1"
                    >
                      <RiWhatsappLine className="size-3.5" />
                      {selectedOutletDetail.no_hp_outlet || "-"}
                    </a>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-200/60">
                  <div>
                    <span className="text-[11px] text-slate-400 block">Jam Operasional</span>
                    <span className="font-semibold text-slate-800">
                      {selectedOutletDetail.jam_buka || "07:00"} - {selectedOutletDetail.jam_tutup || "17:00"} WIB
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-400 block">Layanan PDS</span>
                    <span className="font-bold text-slate-800">
                      {selectedOutletDetail.pds_active ? "✓ Pesan Antar Aktif" : "Hanya Ambil di Tempat"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-[11px] font-bold text-slate-600 block">Alamat Pangkalan</span>
                <p className="text-slate-700">
                  {selectedOutletDetail.alamat_lengkap || selectedOutletDetail.nama_jalan}, Kec. {selectedOutletDetail.kecamatan}, {selectedOutletDetail.kota_kabupaten}
                </p>
                <div className="font-mono text-[10px] text-slate-400">
                  Koordinat: {selectedOutletDetail.latitude ?? -6.9}, {selectedOutletDetail.longitude ?? 107.6}
                </div>
              </div>

              <div className="space-y-1 pt-1 border-t border-slate-100">
                <span className="text-[11px] font-bold text-slate-700 block">Stok Siap Jual Pangkalan:</span>
                <div className="grid grid-cols-2 gap-2">
                  {(selectedOutletDetail.inventory || []).map((inv) => (
                    <div key={inv.product_id} className="p-2 rounded-lg bg-blue-50/50 border border-blue-100 flex justify-between items-center text-[11px]">
                      <span className="font-medium text-slate-700">{inv.nama_produk}</span>
                      <span className="font-bold font-mono text-[#0037B8]">{inv.stock_ready} Tbg</span>
                    </div>
                  ))}
                  {(!selectedOutletDetail.inventory || selectedOutletDetail.inventory.length === 0) && (
                    <span className="text-slate-400 italic text-[11px] col-span-2">Belum ada data stok tersinkronisasi.</span>
                  )}
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSelectedOutletDetail(null)}
                className="text-xs font-bold rounded-lg"
              >
                Tutup
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* DIALOG: DETAIL PERMINTAAN STOK (Diagram 31 & 34) */}
      {selectedTicketDetail && (
        <Dialog open={!!selectedTicketDetail} onOpenChange={(open) => !open && setSelectedTicketDetail(null)}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <div className="flex items-center justify-between">
                <Badge
                  className={`text-[10px] font-bold ${
                    selectedTicketDetail.status === "Disetujui" || selectedTicketDetail.status === "Selesai"
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : selectedTicketDetail.status === "Ditolak"
                      ? "bg-red-50 text-red-700 border-red-200"
                      : "bg-amber-50 text-amber-800 border-amber-200"
                  }`}
                >
                  {selectedTicketDetail.status}
                </Badge>
                <span className="font-mono text-xs text-slate-400">{selectedTicketDetail.nomor_tiket}</span>
              </div>
              <DialogTitle className="text-base font-bold text-[#1D2939] pt-1">
                {selectedTicketDetail.judul}
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500">
                Diajukan oleh {selectedTicketDetail.sender_name} pada{" "}
                {new Date(selectedTicketDetail.created_at).toLocaleString("id-ID", {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3 py-2 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-[#EAECF0] space-y-2">
                <div className="text-[11px] font-bold text-slate-600 block">Rincian Tabung Diminta:</div>
                <div className="space-y-1.5">
                  {(selectedTicketDetail.items || []).map((it) => {
                    const aInv = (agent.inventory || []).find((i) => Number(i.product_id) === Number(it.product_id));
                    const stockAvail = aInv?.stock_ready || 0;
                    const isEnough = stockAvail >= Number(it.jumlah_diminta || 0);
                    return (
                      <div key={it.product_id} className="flex justify-between items-center p-2 rounded-lg bg-white border border-slate-200 text-xs">
                        <div>
                          <span className="font-bold text-slate-800 block">{it.nama_produk}</span>
                          <span className={`text-[10px] font-semibold ${isEnough ? "text-emerald-600" : "text-red-500"}`}>
                            Stok Gudang Agen: {stockAvail} Tbg {isEnough ? "(Cukup)" : "(Kurang)"}
                          </span>
                        </div>
                        <span className="font-mono font-bold text-[#0037B8] text-sm">
                          {it.jumlah_diminta} Tabung
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-[11px] font-bold text-slate-600 block">Catatan Pangkalan</span>
                <p className="text-slate-700 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                  {selectedTicketDetail.catatan_pengirim || "Tidak ada catatan pengirim."}
                </p>
              </div>

              {selectedTicketDetail.catatan_tanggapan && (
                <div className="space-y-1">
                  <span className="text-[11px] font-bold text-slate-600 block">Tanggapan Agen</span>
                  <p className="text-slate-700 bg-blue-50/50 p-2.5 rounded-xl border border-blue-100">
                    {selectedTicketDetail.catatan_tanggapan}
                  </p>
                </div>
              )}
            </div>

            {(() => {
              const detailItems = selectedTicketDetail.items || [];
              const canFulfillDetail = detailItems.every((it) => {
                const aInv = (agent.inventory || []).find((i) => Number(i.product_id) === Number(it.product_id));
                return (aInv?.stock_ready || 0) >= Number(it.jumlah_diminta || 0);
              });

              return (
                <>
                  {!canFulfillDetail && (selectedTicketDetail.status === "Diajukan" || selectedTicketDetail.status === "Ditinjau") && (
                    <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-xs flex items-center gap-2">
                      <RiAlertLine className="size-4 shrink-0 text-amber-600" />
                      <span>Stok gudang agen saat ini tidak mencukupi untuk memenuhi pesanan pasokan ini. Silakan tambahkan stok agen terlebih dahulu atau tolak pengajuan.</span>
                    </div>
                  )}

                  <DialogFooter className="gap-2 sm:gap-0">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedTicketDetail(null)}
                      className="text-xs font-bold rounded-lg"
                    >
                      Tutup
                    </Button>
                    {(selectedTicketDetail.status === "Diajukan" || selectedTicketDetail.status === "Ditinjau") && (
                      <div className="flex gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            const t = selectedTicketDetail;
                            setSelectedTicketDetail(null);
                            setTicketToReject(t);
                            setTicketRejectReason("");
                          }}
                          className="border-red-200 text-red-600 hover:bg-red-50 text-xs font-bold rounded-lg"
                        >
                          Tolak
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          disabled={!canFulfillDetail}
                          onClick={() => {
                            if (!canFulfillDetail) {
                              toast.error("Stok Gudang Tidak Cukup!", "Stok gudang agen saat ini tidak mencukupi permintaan tabung ini.");
                              return;
                            }
                            const t = selectedTicketDetail;
                            setSelectedTicketDetail(null);
                            setTicketToApprove(t);
                          }}
                          className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs font-bold rounded-lg"
                        >
                          {canFulfillDetail ? "Setujui Permintaan" : "Stok Gudang Kurang"}
                        </Button>
                      </div>
                    )}
                  </DialogFooter>
                </>
              );
            })()}
          </DialogContent>
        </Dialog>
      )}

      {/* DIALOG CETAK SURAT JALAN RESMI PERTAMINA (Master-Detail View & Print) */}
      {selectedSuratJalan && (
        <Dialog open={isSuratJalanDialogOpen} onOpenChange={setIsSuratJalanDialogOpen}>
          <DialogContent className="w-[96vw] max-w-[96vw] sm:max-w-4xl max-h-[92vh] overflow-y-auto p-4 sm:p-8">
            <div id="print-surat-jalan" className="space-y-6">
              {/* Header Surat Jalan Resmi */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between border-b-2 border-slate-900 pb-4 gap-3 sm:gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                    <span className="text-[11px] sm:text-xs font-black tracking-widest text-red-600 uppercase">
                      PT PERTAMINA PATRA NIAGA
                    </span>
                    <span className="hidden sm:inline text-xs text-slate-300">|</span>
                    <span className="text-[11px] sm:text-xs font-bold text-slate-600 uppercase">
                      Distribusi Resmi LPG Non-Subsidi
                    </span>
                  </div>
                  <h2 className="text-lg sm:text-2xl font-black text-slate-900 tracking-tight mt-1">
                    SURAT JALAN PENGIRIMAN LPG NON-SUBSIDI
                  </h2>
                  <p className="text-xs text-slate-500 font-mono mt-0.5">
                    No. Dokumen: <strong className="text-[#0037B8] font-bold">{selectedSuratJalan.nomor_surat_jalan}</strong>
                  </p>
                </div>
                <div className="flex flex-row sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-1">
                  <Badge className="bg-emerald-50 text-emerald-700 border-emerald-300 text-xs font-bold">
                    STATUS: {(selectedSuratJalan.status || "SELESAI").toUpperCase()}
                  </Badge>
                  <p className="text-[11px] sm:text-xs text-slate-500 mt-1">
                    Tanggal: {new Date(selectedSuratJalan.tanggal_pengiriman).toLocaleString("id-ID", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </p>
                </div>
              </div>

              {/* Info Pengirim dan Penerima */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                <div className="space-y-1">
                  <span className="font-bold text-slate-400 uppercase text-[10px] tracking-wider block">
                    PENGIRIM (AGEN RESMI):
                  </span>
                  <p className="font-bold text-slate-900 text-sm">{selectedSuratJalan.agent_name}</p>
                  <p className="text-slate-600 leading-relaxed">{agent.alamat_lengkap || agent.nama_jalan || "Gudang Distribusi Agen"}</p>
                  <p className="text-slate-500">
                    PIC / Manager: <strong className="text-slate-700">{agent.nama_manager || "-"}</strong> ({agent.no_hp_manager || "-"})
                  </p>
                  <p className="text-slate-500">
                    Armada: <strong className="text-slate-700">{selectedSuratJalan.armada || "Truk Distribusi"}</strong> · Pengemudi: <strong className="text-slate-700">{selectedSuratJalan.driver || "Petugas Agen"}</strong>
                  </p>
                </div>
                <div className="space-y-1 border-t md:border-t-0 md:border-l md:pl-4 border-slate-200 pt-3 md:pt-0">
                  <span className="font-bold text-slate-400 uppercase text-[10px] tracking-wider block">
                    PENERIMA (PANGKALAN BINAAN):
                  </span>
                  <p className="font-bold text-slate-900 text-sm">{selectedSuratJalan.outlet_name}</p>
                  <p className="text-slate-600">
                    ID Pangkalan: <strong className="text-slate-700">#{selectedSuratJalan.outlet_id}</strong>
                  </p>
                  <p className="text-slate-500 leading-relaxed">
                    Catatan Pengiriman: {selectedSuratJalan.catatan || "-"}
                  </p>
                </div>
              </div>

              {/* Tabel Rincian Tabung Multi-Produk */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                    RINCIAN MUATAN TABUNG GAS DALAM 1 SURAT JALAN
                  </span>
                  <span className="text-[11px] text-slate-400 hidden sm:inline">
                    *Multi-Produk Terkonsolidasi
                  </span>
                </div>
                <div className="overflow-x-auto rounded-lg border border-slate-200">
                  <Table className="min-w-[520px] sm:min-w-full">
                    <TableHeader>
                      <TableRow className="bg-slate-100/90 text-slate-700 text-xs">
                        <TableHead className="w-12 font-bold text-center">NO</TableHead>
                        <TableHead className="font-bold">KODE SKU</TableHead>
                        <TableHead className="font-bold">VARIAN PRODUK</TableHead>
                        <TableHead className="font-bold text-center">KONDISI</TableHead>
                        <TableHead className="font-bold text-right">JUMLAH (TABUNG)</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {selectedSuratJalan.items && selectedSuratJalan.items.length > 0 ? (
                        selectedSuratJalan.items.map((it, idx) => (
                          <TableRow key={idx} className="text-xs">
                            <TableCell className="text-center font-bold text-slate-500">{idx + 1}</TableCell>
                            <TableCell className="font-mono text-slate-600">{it.kode_sku}</TableCell>
                            <TableCell className="font-bold text-slate-900">{it.nama_produk}</TableCell>
                            <TableCell className="text-center">
                              <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded text-[11px] font-semibold whitespace-nowrap">
                                {it.kondisi || "Ready"}
                              </span>
                            </TableCell>
                            <TableCell className="text-right font-mono font-black text-[#0037B8] text-sm whitespace-nowrap">
                              {it.jumlah} Tabung
                            </TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow className="text-xs">
                          <TableCell colSpan={5} className="text-center py-4 text-slate-400">
                            Tidak ada rincian item tabung.
                          </TableCell>
                        </TableRow>
                      )}
                      <TableRow className="bg-slate-50 font-bold">
                        <TableCell colSpan={4} className="text-right text-xs uppercase text-slate-700">
                          TOTAL KESELURUHAN MUATAN:
                        </TableCell>
                        <TableCell className="text-right font-mono font-black text-slate-900 text-base whitespace-nowrap">
                          {selectedSuratJalan.total_tabung} Tabung
                        </TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </div>
              </div>

              {/* Tanda Tangan */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-4 pt-4 text-center text-xs text-slate-700">
                <div className="space-y-8 sm:space-y-12 bg-slate-50/50 sm:bg-transparent p-3 sm:p-0 rounded-lg">
                  <p className="font-bold text-slate-500 uppercase text-[10px]">Yang Menyerahkan (Driver)</p>
                  <div className="border-t border-slate-300 pt-1 font-semibold text-slate-900">
                    ( {selectedSuratJalan.driver || "Petugas Pengiriman"} )
                  </div>
                </div>
                <div className="space-y-8 sm:space-y-12 bg-slate-50/50 sm:bg-transparent p-3 sm:p-0 rounded-lg">
                  <p className="font-bold text-slate-500 uppercase text-[10px]">Yang Menerima (Pangkalan)</p>
                  <div className="border-t border-slate-300 pt-1 font-semibold text-slate-900">
                    ( {selectedSuratJalan.outlet_name} )
                  </div>
                </div>
                <div className="space-y-8 sm:space-y-12 bg-slate-50/50 sm:bg-transparent p-3 sm:p-0 rounded-lg">
                  <p className="font-bold text-slate-500 uppercase text-[10px]">Mengetahui (Pimpinan Agen)</p>
                  <div className="border-t border-slate-300 pt-1 font-semibold text-slate-900">
                    ( {agent.nama_manager || agent.nama_agen} )
                  </div>
                </div>
              </div>
            </div>

            <DialogFooter className="mt-6 flex flex-row items-center justify-between gap-3 border-t border-slate-100 pt-4">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsSuratJalanDialogOpen(false)}
                className="text-xs font-bold rounded-lg px-4"
              >
                Tutup
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={downloadingSjId === selectedSuratJalan.id}
                onClick={() => handleDownloadSuratJalanPdf(selectedSuratJalan)}
                className="bg-[#0037B8] hover:bg-blue-700 text-white text-xs font-bold rounded-lg gap-2 px-4 shadow-sm"
              >
                <RiDownload2Line
                  className={`size-4 shrink-0 ${
                    downloadingSjId === selectedSuratJalan.id ? "animate-bounce" : ""
                  }`}
                />
                <span>
                  {downloadingSjId === selectedSuratJalan.id
                    ? "Mengunduh File PDF..."
                    : "Download PDF Resmi"}
                </span>
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
