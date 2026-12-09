"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { ROLE_NAV_ROUTES } from "@/lib/dashboard-routes";
import { cn } from "@/lib/utils";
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
  RiMapPin2Line,
  RiWhatsappLine,
  RiAlertLine,
  RiTimeLine,
  RiCloseCircleLine,
  RiErrorWarningLine,
  RiProhibitedLine,
  RiPhoneLine,
  RiRefreshLine,
  RiCheckLine,
  RiCheckboxCircleLine,
  RiCloseLine,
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
  RiEyeLine,
  RiImageLine,
  RiExternalLinkLine,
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
import { Textarea } from "@/components/ui/textarea";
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
import { Switch } from "@/components/ui/switch";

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
  captureOutletAgentHpp,
  createAgentInDb,
  subscribeToRealtimeSync,
  fetchOutletSalesRecordsFromDb,
  getOutletExcelNotes,
  saveOutletExcelNotes,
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
  fetchConsumerOrdersForOutlet,
  updateConsumerOrderStatusInDb,
  updateOutletOpenStatusInDb,
  updateOutletPdsStatusInDb,
  fetchOutletDeliverySettings,
  saveOutletDeliverySettings,
  fetchOutletTradeInSettings,
  saveOutletTradeInPricing,
} from "@/lib/supabaseService";
import { isWithinBandungRayaTerritory } from "@/lib/geocodingService";
import { hasWebsiteOrderRow, summarizeSavedPhysicalSales } from "@/lib/salesClosingSummary";
import {
  DEFAULT_DELIVERY_FEE_12,
  DEFAULT_DELIVERY_FEE_55,
  isFreeDeliveryConfig,
  resolveDeliveryFee,
} from "@/lib/deliveryPricing";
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
  TradeInPricingItem,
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

const OUTLET_RESTOCK_VARIANTS = [
  { id: 1, name: "Bright Gas 5.5 kg", weight: "5.5 kg" },
  { id: 2, name: "Bright Gas 12 kg", weight: "12 kg" },
  { id: 3, name: "Bright Gas Canister 220 gr", weight: "220 gr" },
  { id: 4, name: "Elpiji Non-Subsidi 50 kg", weight: "50 kg" },
];

export function OutletDashboardContent({
  currentNav,
  setCurrentNav,
  outlet,
  mitras,
  authUser,
  allTickets = [],
  onRefresh,
  onSelectCreatedOutlet,
}: {
  currentNav: string;
  setCurrentNav: (nav: string) => void;
  outlet: Outlet | null;
  mitras: MitraAgen[];
  authUser: { id: string; email: string; name: string; dbRole: string } | null;
  allTickets?: TicketRecord[];
  onRefresh: () => Promise<void>;
  onSelectCreatedOutlet: (outletId: number) => void;
}) {
  const router = useRouter();

  const navigateTo = React.useCallback(
    (nav: string, queryParams?: Record<string, string>) => {
      setCurrentNav(nav);
      const baseRoute =
        nav === "settings"
          ? "/dashboard/settings"
          : nav === "profile"
          ? "/dashboard/profile"
          : ROLE_NAV_ROUTES[nav] || "/dashboard/outlet";
      if (queryParams) {
        const params = new URLSearchParams(queryParams);
        router.push(`${baseRoute}?${params.toString()}`);
      } else {
        router.push(baseRoute);
      }
    },
    [router, setCurrentNav]
  );

  // Guard against removed menus
  React.useEffect(() => {
    if (
      ![
        "stock",
        "stock-requests",
        "excel-notes",
        "profile",
        "sales-report",
        "outlet-sales-report",
        "notifications",
        "settings",
      ].includes(currentNav)
    ) {
      setCurrentNav("stock");
    }
  }, [currentNav, setCurrentNav]);

  // 1. ONBOARDING FORM STATE (For new Google OAuth user without an outlet row yet)
  const [onbName, setOnbName] = React.useState("");
  const [onbOwner, setOnbOwner] = React.useState(authUser?.name || "");
  const [onbPhone, setOnbPhone] = React.useState("");
  const [onbRegion, setOnbRegion] = React.useState("Kota Bandung");
  const [onbKecamatan, setOnbKecamatan] = React.useState("Coblong");
  const [onbAddress, setOnbAddress] = React.useState("");
  const [onbKelurahan, setOnbKelurahan] = React.useState("Dago");
  const [onbKodePos, setOnbKodePos] = React.useState("40111");
  const [onbLat, setOnbLat] = React.useState("-6.9175");
  const [onbLng, setOnbLng] = React.useState("107.6191");
  const [onbAgentId, setOnbAgentId] = React.useState<string>("1");
  const [submittingOnb, setSubmittingOnb] = React.useState(false);

  // 2. ACTIVE OUTLET STATES
  const [stockDraft, setStockDraft] = React.useState(outlet?.inventory || []);
  const [isOpenNow, setIsOpenNow] = React.useState(outlet?.is_open_now ?? true);
  const [updatingOpenStatus, setUpdatingOpenStatus] = React.useState(false);
  const [pdsActive, setPdsActive] = React.useState(outlet?.pds_active ?? true);
  const [updatingPdsStatus, setUpdatingPdsStatus] = React.useState(false);
  const [savingStock, setSavingStock] = React.useState(false);
  const [stockSaved, setStockSaved] = React.useState(false);

  React.useEffect(() => {
    if (outlet?.is_open_now !== undefined) {
      setIsOpenNow(outlet.is_open_now);
    }
  }, [outlet?.is_open_now]);

  React.useEffect(() => {
    if (outlet?.pds_active !== undefined) {
      setPdsActive(outlet.pds_active);
    }
  }, [outlet?.pds_active]);

  // 3. PENGATURAN ONGKIR & RADIUS PENGANTARAN PDS
  const initialFee55 = resolveDeliveryFee(outlet?.ongkir_55, DEFAULT_DELIVERY_FEE_55);
  const initialFee12 = resolveDeliveryFee(outlet?.ongkir_12, DEFAULT_DELIVERY_FEE_12);
  const [deliveryModalOpen, setDeliveryModalOpen] = React.useState(false);
  const [maxDistanceKm, setMaxDistanceKm] = React.useState<number>(5.0);
  const [ongkir55Input, setOngkir55Input] = React.useState<string>(String(initialFee55));
  const [ongkir12Input, setOngkir12Input] = React.useState<string>(String(initialFee12));
  const [costPerKmInput, setCostPerKmInput] = React.useState<string>("0");
  const [freeDelivery, setFreeDelivery] = React.useState<boolean>(
    isFreeDeliveryConfig({ base_fee_55: initialFee55, base_fee_12: initialFee12, cost_per_km: 0 })
  );
  const lastPaidFeesRef = React.useRef<{ fee55: number; fee12: number; perKm: number }>({
    fee55: initialFee55 > 0 ? initialFee55 : DEFAULT_DELIVERY_FEE_55,
    fee12: initialFee12 > 0 ? initialFee12 : DEFAULT_DELIVERY_FEE_12,
    perKm: 0,
  });
  const [catatanPengiriman, setCatatanPengiriman] = React.useState<string>(
    "Pengantaran PDS langsung oleh kurir resmi pangkalan ke rumah Anda"
  );
  const [savingDeliverySettings, setSavingDeliverySettings] = React.useState(false);

  const loadDeliverySettingsState = React.useCallback((numId: number) => {
    fetchOutletDeliverySettings(numId).then((res) => {
      if (res) {
        const fee55 = resolveDeliveryFee(res.base_fee_55, DEFAULT_DELIVERY_FEE_55);
        const fee12 = resolveDeliveryFee(res.base_fee_12, DEFAULT_DELIVERY_FEE_12);
        const perKm = resolveDeliveryFee(res.cost_per_km, 0);
        const isFree = isFreeDeliveryConfig({
          base_fee_55: fee55,
          base_fee_12: fee12,
          cost_per_km: perKm,
        });
        if (!isFree) {
          lastPaidFeesRef.current = {
            fee55,
            fee12,
            perKm,
          };
        }
        setMaxDistanceKm(res.max_distance_km || 5.0);
        setOngkir55Input(String(fee55));
        setOngkir12Input(String(fee12));
        setCostPerKmInput(String(perKm));
        setFreeDelivery(isFree);
        if (res.catatan_pengiriman) setCatatanPengiriman(res.catatan_pengiriman);
      }
    });
  }, []);

  React.useEffect(() => {
    if (!outlet?.outlet_id) return;
    const numId = Number(outlet.outlet_id);
    if (!numId) return;
    loadDeliverySettingsState(numId);
  }, [outlet?.outlet_id, loadDeliverySettingsState]);

  const handleSanitizeFeeInput = (raw: string): string => {
    if (raw.trim() === "") return "";
    const digitsOnly = raw.replace(/[^\d]/g, "");
    if (digitsOnly === "") return "";
    return String(Number(digitsOnly));
  };

  const handleToggleFreeDelivery = (checked: boolean) => {
    if (checked) {
      const current55 = resolveDeliveryFee(ongkir55Input, 0);
      const current12 = resolveDeliveryFee(ongkir12Input, 0);
      const currentPerKm = resolveDeliveryFee(costPerKmInput, 0);
      if (current55 > 0 || current12 > 0 || currentPerKm > 0) {
        lastPaidFeesRef.current = {
          fee55: current55,
          fee12: current12,
          perKm: currentPerKm,
        };
      }
      setFreeDelivery(true);
      setOngkir55Input("0");
      setOngkir12Input("0");
      setCostPerKmInput("0");
    } else {
      const prev = lastPaidFeesRef.current;
      setFreeDelivery(false);
      setOngkir55Input(String(prev.fee55));
      setOngkir12Input(String(prev.fee12));
      setCostPerKmInput(String(prev.perKm));
    }
  };

  const handleSaveDeliverySettings = async () => {
    if (!outlet?.outlet_id) return;
    setSavingDeliverySettings(true);
    try {
      const numId = Number(outlet.outlet_id);
      const clampedDist = Math.max(0.5, Math.min(5.0, Number(maxDistanceKm) || 5.0));
      const finalFee55 = freeDelivery ? 0 : resolveDeliveryFee(ongkir55Input, 0);
      const finalFee12 = freeDelivery ? 0 : resolveDeliveryFee(ongkir12Input, 0);
      const finalCostPerKm = freeDelivery ? 0 : resolveDeliveryFee(costPerKmInput, 0);

      const res = await saveOutletDeliverySettings({
        outlet_id: numId,
        is_pds_active: pdsActive,
        max_distance_km: clampedDist,
        base_fee_55: finalFee55,
        base_fee_12: finalFee12,
        cost_per_km: finalCostPerKm,
        catatan_pengiriman: catatanPengiriman,
      });
      if (res.success) {
        const isNowFree = isFreeDeliveryConfig({
          base_fee_55: finalFee55,
          base_fee_12: finalFee12,
          cost_per_km: finalCostPerKm,
        });
        if (!isNowFree) {
          lastPaidFeesRef.current = {
            fee55: finalFee55,
            fee12: finalFee12,
            perKm: finalCostPerKm,
          };
        }
        setOngkir55Input(String(finalFee55));
        setOngkir12Input(String(finalFee12));
        setCostPerKmInput(String(finalCostPerKm));
        setFreeDelivery(isNowFree);
        toast.success(
          "Pengaturan Pengantaran Disimpan",
          isNowFree
            ? `Gratis Ongkir (Rp 0) aktif untuk jangkauan maks. ${clampedDist} km!`
            : `Ongkir 5,5 Kg: Rp ${finalFee55.toLocaleString("id-ID")}, 12 Kg: Rp ${finalFee12.toLocaleString("id-ID")}, Radius Maks: ${clampedDist} km berhasil diperbarui!`
        );
        setDeliveryModalOpen(false);
        await onRefresh();
      } else {
        toast.error("Gagal Menyimpan", res.error || "Gagal memperbarui pengaturan pengantaran.");
      }
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : "Gagal menyimpan pengaturan.";
      toast.error("Kesalahan", errMsg);
    } finally {
      setSavingDeliverySettings(false);
    }
  };

  // 3B. PENGATURAN SKEMA TRADE-IN & TABUNG PERDANA OUTLET
  const [tradeInModalOpen, setTradeInModalOpen] = React.useState(false);
  const [tradeInList, setTradeInList] = React.useState<TradeInPricingItem[]>([]);
  const [loadingTradeIn, setLoadingTradeIn] = React.useState(false);
  const [savingTradeIn, setSavingTradeIn] = React.useState(false);
  const [tradeInActiveTab, setTradeInActiveTab] = React.useState<1 | 2>(1); // 1 = 5.5 kg, 2 = 12 kg

  const loadOutletTradeInRules = React.useCallback(async () => {
    if (!outlet?.outlet_id) return;
    const numId = Number(outlet.outlet_id);
    if (!numId) return;
    setLoadingTradeIn(true);
    try {
      const items = await fetchOutletTradeInSettings(numId);
      setTradeInList(items);
    } catch (e) {
      console.warn("Gagal memuat aturan trade-in outlet:", e);
    } finally {
      setLoadingTradeIn(false);
    }
  }, [outlet?.outlet_id]);

  React.useEffect(() => {
    loadOutletTradeInRules();
  }, [loadOutletTradeInRules]);

  const getProductGasPrice = React.useCallback(
    (prodId: number) => {
      const match = stockDraft.find((s) => s.product_id === prodId);
      if (match?.harga_jual && Number(match.harga_jual) > 0) return Number(match.harga_jual);
      if (match?.harga_het && Number(match.harga_het) > 0) return Number(match.harga_het);
      return prodId === 1 ? 104000 : 218000;
    },
    [stockDraft]
  );

  const getPricingItem = React.useCallback(
    (prodId: number, type: "REFILL" | "TRADE_IN" | "NEW_CYLINDER"): TradeInPricingItem => {
      const gasPrice = getProductGasPrice(prodId);
      const is55 = prodId === 1;
      const existing = tradeInList.find((i) => i.product_id === prodId && i.exchange_type === type);
      if (existing) {
        return {
          ...existing,
          harga_gas: gasPrice,
          total_harga_satuan: gasPrice + Number(existing.biaya_tabung || 0),
        };
      }
      if (type === "REFILL") {
        return {
          id: 0,
          outlet_id: Number(outlet?.outlet_id || 0),
          product_id: prodId,
          exchange_type: "REFILL",
          label: "Isi Ulang (Refill) Tabung Sejenis",
          deskripsi_syarat: is55
            ? "Siapkan 1 tabung kosong Bright Gas 5,5 Kg untuk diserahkan ke kurir."
            : "Siapkan 1 tabung kosong Bright Gas 12 Kg sejenis untuk ditukar.",
          tabung_wajib_kembali: is55 ? "1 Tabung Kosong Bright Gas 5,5 Kg" : "1 Tabung Kosong Bright Gas 12 Kg",
          harga_gas: gasPrice,
          biaya_tabung: 0,
          total_harga_satuan: gasPrice,
          is_active: true,
          created_at: "",
          updated_at: "",
        };
      }
      if (type === "TRADE_IN") {
        return {
          id: 0,
          outlet_id: Number(outlet?.outlet_id || 0),
          product_id: prodId,
          exchange_type: "TRADE_IN",
          label: is55
            ? "Program Trade-In Resmi (Tukar 2 Tabung Melon 3 Kg)"
            : "Program Trade-In Resmi (Tukar 2 Tabung 3 Kg / 1 Tabung Biru 12 Kg)",
          deskripsi_syarat: is55
            ? "Tukar 2 tabung kosong LPG 3 Kg subsidi untuk beralih ke Bright Gas 5,5 Kg."
            : "Tukar 2 tabung kosong LPG 3 Kg subsidi atau 1 tabung Elpiji biru 12 Kg lama.",
          tabung_wajib_kembali: is55 ? "2 Tabung Kosong LPG 3 Kg" : "2 Tabung 3 Kg / 1 Tabung 12 Kg Lama",
          harga_gas: gasPrice,
          biaya_tabung: is55 ? 0 : 65000,
          total_harga_satuan: gasPrice + (is55 ? 0 : 65000),
          is_active: true,
          created_at: "",
          updated_at: "",
        };
      }
      return {
        id: 0,
        outlet_id: Number(outlet?.outlet_id || 0),
        product_id: prodId,
        exchange_type: "NEW_CYLINDER",
        label: "Beli Tabung Baru Perdana + Isi (Tanpa Tukar)",
        deskripsi_syarat: "Pembelian paket perdana tabung baja Bright Gas baru beserta isi resmi.",
        tabung_wajib_kembali: "Tidak Perlu Tabung Kosong",
        harga_gas: gasPrice,
        biaya_tabung: is55 ? 220000 : 340000,
        total_harga_satuan: gasPrice + (is55 ? 220000 : 340000),
        is_active: true,
        created_at: "",
        updated_at: "",
      };
    },
    [tradeInList, outlet?.outlet_id, getProductGasPrice]
  );

  const handleUpdateTradeInItem = (
    productId: number,
    exchangeType: "REFILL" | "TRADE_IN" | "NEW_CYLINDER",
    updates: Partial<TradeInPricingItem>
  ) => {
    setTradeInList((prev) => {
      const idx = prev.findIndex((item) => item.product_id === productId && item.exchange_type === exchangeType);
      const gasPrice = getProductGasPrice(productId);
      if (idx >= 0) {
        const copy = [...prev];
        const item = copy[idx];
        const updated = { ...item, ...updates };
        const bTabung = updated.biaya_tabung !== undefined ? Number(updated.biaya_tabung) : Number(item.biaya_tabung);
        updated.harga_gas = gasPrice;
        updated.biaya_tabung = bTabung;
        updated.total_harga_satuan = gasPrice + bTabung;
        copy[idx] = updated;
        return copy;
      } else {
        const base = getPricingItem(productId, exchangeType);
        const updated = { ...base, ...updates };
        const bTabung = updated.biaya_tabung !== undefined ? Number(updated.biaya_tabung) : Number(base.biaya_tabung);
        updated.harga_gas = gasPrice;
        updated.biaya_tabung = bTabung;
        updated.total_harga_satuan = gasPrice + bTabung;
        return [...prev, updated];
      }
    });
  };

  const handleSaveTradeInRules = async () => {
    if (!outlet?.outlet_id) return;
    setSavingTradeIn(true);
    try {
      const numId = Number(outlet.outlet_id);
      const allItems: TradeInPricingItem[] = [];
      for (const prodId of [1, 2]) {
        const gasPrice = getProductGasPrice(prodId);
        const is55 = prodId === 1;

        // 1. Refill
        allItems.push({
          id: 0,
          outlet_id: numId,
          product_id: prodId,
          exchange_type: "REFILL",
          label: "Isi Ulang (Refill) Tabung Sejenis",
          deskripsi_syarat: is55
            ? "Siapkan 1 tabung kosong Bright Gas 5,5 Kg untuk diserahkan ke kurir."
            : "Siapkan 1 tabung kosong Bright Gas 12 Kg sejenis untuk ditukar.",
          tabung_wajib_kembali: is55 ? "1 Tabung Kosong Bright Gas 5,5 Kg" : "1 Tabung Kosong Bright Gas 12 Kg",
          harga_gas: gasPrice,
          biaya_tabung: 0,
          total_harga_satuan: gasPrice,
          is_active: true,
        });

        // 2. Trade-In
        const tradeIn = getPricingItem(prodId, "TRADE_IN");
        allItems.push({
          ...tradeIn,
          outlet_id: numId,
          product_id: prodId,
          exchange_type: "TRADE_IN",
          harga_gas: gasPrice,
          total_harga_satuan: gasPrice + Number(tradeIn.biaya_tabung || 0),
        });

        // 3. New Cylinder
        const newCyl = getPricingItem(prodId, "NEW_CYLINDER");
        allItems.push({
          ...newCyl,
          outlet_id: numId,
          product_id: prodId,
          exchange_type: "NEW_CYLINDER",
          harga_gas: gasPrice,
          total_harga_satuan: gasPrice + Number(newCyl.biaya_tabung || 0),
        });
      }
      const res = await saveOutletTradeInPricing(numId, allItems);
      if (res.success) {
        toast.success(
          "Skema Penjualan Disimpan",
          "Pengaturan Trade-In dan Tabung Perdana pangkalan berhasil diperbarui ke database secara realtime!"
        );
        setTradeInModalOpen(false);
      } else {
        toast.error("Gagal Menyimpan", res.error || "Terjadi kesalahan saat menyimpan skema penjualan.");
      }
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : "Gagal menyimpan skema penjualan.";
      toast.error("Kesalahan", errMsg);
    } finally {
      setSavingTradeIn(false);
    }
  };

  // 4. CONSUMER INQUIRY ORDERS STATES & HANDLERS
  const [consumerOrders, setConsumerOrders] = React.useState<ConsumerOrder[]>([]);
  const [loadingOrders, setLoadingOrders] = React.useState(false);
  const [reconcilingOrderId, setReconcilingOrderId] = React.useState<number | null>(null);

  // Modal Pop-up Pratinjau Bukti Transfer Pembayaran
  const [selectedProofOrder, setSelectedProofOrder] = React.useState<ConsumerOrder | null>(null);
  const [imageLoadError, setImageLoadError] = React.useState(false);

  const loadConsumerOrders = React.useCallback(async () => {
    if (!outlet?.outlet_id) return;
    setLoadingOrders(true);
    try {
      const orders = await fetchConsumerOrdersForOutlet(outlet.outlet_id);
      setConsumerOrders(orders);
    } catch (err) {
      console.warn("Failed fetching consumer orders:", err);
    } finally {
      setLoadingOrders(false);
    }
  }, [outlet?.outlet_id]);

  // Real-time synchronization dengan Supabase untuk consumer_orders
  React.useEffect(() => {
    void loadConsumerOrders();
    const unsubscribe = subscribeToRealtimeSync((payload) => {
      if (payload.table === "consumer_orders") {
        void loadConsumerOrders();
      }
    });
    return () => {
      unsubscribe();
    };
  }, [loadConsumerOrders]);

  // Jaga agar pop-up bukti transfer tetap sinkron dengan update status pesanan dari Supabase
  React.useEffect(() => {
    if (selectedProofOrder) {
      const updated = consumerOrders.find((o) => o.id === selectedProofOrder.id);
      if (updated) {
        setSelectedProofOrder(updated);
      }
    }
  }, [consumerOrders]);

  // Helper untuk membuka gambar di tab baru dengan Blob URL aman (mencegah blokir top-frame Data URI Chrome)
  const handleOpenFullImage = (dataUrl: string) => {
    try {
      if (dataUrl.startsWith("https://")) {
        window.open(dataUrl, "_blank", "noopener,noreferrer");
        return;
      }
      const parts = dataUrl.split(",");
      const mime = parts[0].match(/:(.*?);/)?.[1] || "image/jpeg";
      const bstr = atob(parts[1]);
      let n = bstr.length;
      const u8arr = new Uint8Array(n);
      while (n--) {
        u8arr[n] = bstr.charCodeAt(n);
      }
      const blob = new Blob([u8arr], { type: mime });
      const blobUrl = URL.createObjectURL(blob);
      const newTab = window.open(blobUrl, "_blank");
      if (newTab) {
        newTab.focus();
      }
      setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
    } catch (e) {
      console.warn("Failed opening blob image in new tab:", e);
    }
  };

  // Helper untuk mengunduh bukti transfer ke perangkat pengguna
  const handleDownloadProof = (dataUrl: string, orderId: number | string) => {
    try {
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `bukti-transfer-order-${orderId}.jpg`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (e) {
      console.warn("Failed downloading proof:", e);
    }
  };

  const handleCompleteOrder = async (order: ConsumerOrder) => {
    if (!outlet?.outlet_id) return;
    setReconcilingOrderId(order.id);
    try {
      let pid = order.product_id;
      if (!pid || pid === 1) {
        if (order.nama_produk.includes("12")) pid = 2;
        else if (order.nama_produk.includes("220") || order.nama_produk.toLowerCase().includes("canister")) pid = 3;
        else if (order.nama_produk.includes("50")) pid = 4;
        else pid = 1;
      }
      const res = await updateConsumerOrderStatusInDb({
        orderId: order.id,
        outletId: outlet.outlet_id,
        newStatus: "Selesai",
        productId: pid,
        productName: order.nama_produk,
        actualQty: order.jumlah || 1,
      });
      if (res.success) {
        toast.success(
          "Pesanan Selesai & Stok Berkurang Otomatis",
          `Stok ${order.nama_produk} berhasil dipotong ${order.jumlah} tabung di gudang pangkalan.`
        );
        await onRefresh();
        await loadConsumerOrders();
      } else {
        toast.error("Gagal Memperbarui Pesanan", res.error || "Terjadi kesalahan.");
      }
    } catch (err: any) {
      toast.error("Gagal", err?.message || "Terjadi kesalahan sistem.");
    } finally {
      setReconcilingOrderId(null);
    }
  };

  const handleCancelOrder = async (order: ConsumerOrder) => {
    if (!outlet?.outlet_id) return;
    setReconcilingOrderId(order.id);
    try {
      const res = await updateConsumerOrderStatusInDb({
        orderId: order.id,
        outletId: outlet.outlet_id,
        newStatus: "Dibatalkan",
      });
      if (res.success) {
        toast.success("Pesanan Dibatalkan", "Pesanan telah dibatalkan tanpa memotong stok gas.");
        // Mitigasi Integritas Data: Bersihkan langsung row transaksi terkait dari tabel penjualan seketika
        setExcelRows((prev) =>
          prev.filter(
            (r) =>
              r.id !== `web-${order.id}` &&
              r.id !== `ORD-${order.id}` &&
              r.id !== String(order.id) &&
              (!r.keterangan ||
                (!r.keterangan.includes(`Order #${order.id}`) &&
                  !r.keterangan.includes(`ORD-${order.id}`)))
          )
        );
        await onRefresh();
        await loadConsumerOrders();
      } else {
        toast.error("Gagal Membatalkan Pesanan", res.error || "Terjadi kesalahan.");
      }
    } catch (err: any) {
      toast.error("Gagal", err?.message || "Terjadi kesalahan sistem.");
    } finally {
      setReconcilingOrderId(null);
    }
  };

  // 3. EXCEL NOTES STATES (Import Laporan Penjualan Outlet — Run 2 Reference UI)
  const [excelRows, setExcelRows] = React.useState<OutletExcelRow[]>([]);
  const [exTanggal, setExTanggal] = React.useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [exPembeli, setExPembeli] = React.useState("");
  const [exProduk, setExProduk] = React.useState<
    | "Bright Gas 5.5 kg"
    | "Bright Gas 12 kg"
    | "Bright Gas Canister 220 gr"
    | "Elpiji Non-Subsidi 50 kg"
  >("Bright Gas 12 kg");
  const [exQty, setExQty] = React.useState<number>(1);
  const [exHargaJual, setExHargaJual] = React.useState<number>(218000);
  const [exMetode, setExMetode] = React.useState<
    "Tunai" | "Transfer / QRIS"
  >("Tunai");
  const [exKeterangan, setExKeterangan] = React.useState("");
  const [exSyncStock, setExSyncStock] = React.useState(true);
  const [excelFeedback, setExcelFeedback] = React.useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  // Smart Daily Closing States (Opsi 1 — Direct Daily Physical Store & Web Sync)
  const [closingDate, setClosingDate] = React.useState<string>(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [physicalSalesQty, setPhysicalSalesQty] = React.useState<Record<number, number>>({
    1: 0,
    2: 0,
    3: 0,
    4: 0,
  });
  const [physicalBuyerNote, setPhysicalBuyerNote] = React.useState("Warga Sekitar / Pembeli Toko Fisik");
  const [closingSyncStock, setClosingSyncStock] = React.useState(true);
  const [savingClosing, setSavingClosing] = React.useState(false);

  // Run 2 Template & Import States (Legacy compatibility)
  const [templateVariantSelection, setTemplateVariantSelection] =
    React.useState<OutletTemplateVariantCode>("ALL");
  const [selectedExcelFile, setSelectedExcelFile] =
    React.useState<File | null>(null);
  const [previewData, setPreviewData] =
    React.useState<OutletImportPreviewResult | null>(null);
  const [previewingExcel, setPreviewingExcel] = React.useState(false);
  const [importMode] = React.useState<"append">("append");
  const [syncStockOnImport, setSyncStockOnImport] = React.useState(true);
  const [ignoreRejectedSheets, setIgnoreRejectedSheets] = React.useState(false);
  const [showManualEntry, setShowManualEntry] = React.useState(false);

  // 4. PROFILE EDIT STATES
  const [profName, setProfName] = React.useState(outlet?.nama_outlet || "");
  const [profPic, setProfPic] = React.useState(
    outlet?.nama_penanggungjawab || ""
  );
  const [profPhone, setProfPhone] = React.useState(outlet?.no_hp_outlet || "");
  const [profOpen, setProfOpen] = React.useState(outlet?.jam_buka || "07:00");
  const [profClose, setProfClose] = React.useState(
    outlet?.jam_tutup || "20:00"
  );
  const [profAddress, setProfAddress] = React.useState(
    outlet?.alamat_lengkap || ""
  );
  const [profLat, setProfLat] = React.useState(
    String(outlet?.latitude ?? -6.8852)
  );
  const [profLng, setProfLng] = React.useState(
    String(outlet?.longitude ?? 107.6135)
  );
  const [profKec, setProfKec] = React.useState(outlet?.kecamatan || "");
  const [profKel, setProfKel] = React.useState(outlet?.kelurahan || "");
  const [profKota, setProfKota] = React.useState(
    outlet?.kota_kabupaten || "Kota Bandung"
  );
  const [profKodePos, setProfKodePos] = React.useState(
    outlet?.kode_pos || "40111"
  );
  const [savingProfile, setSavingProfile] = React.useState(false);
  const [profileSaved, setProfileSaved] = React.useState(false);

  const prevOutletIdRef = React.useRef<number | undefined | null>(
    outlet?.outlet_id
  );

  React.useEffect(() => {
    if (outlet) {
      setStockDraft(outlet.inventory || []);
      setIsOpenNow(outlet.is_open_now ?? true);
      setPdsActive(outlet.pds_active ?? true);
      setProfName(outlet.nama_outlet);
      setProfPic(outlet.nama_penanggungjawab);
      setProfPhone(outlet.no_hp_outlet);
      setProfOpen(outlet.jam_buka || "07:00");
      setProfClose(outlet.jam_tutup || "20:00");
      setProfAddress(outlet.alamat_lengkap);
      setProfLat(String(outlet.latitude ?? -6.8852));
      setProfLng(String(outlet.longitude ?? 107.6135));
      setProfKec(outlet.kecamatan || "");
      setProfKel(outlet.kelurahan || "");
      setProfKota(outlet.kota_kabupaten || "Kota Bandung");
      setProfKodePos(outlet.kode_pos || "40111");
      if (outlet.outlet_id) {
        fetchOutletSalesRecordsFromDb(outlet.outlet_id).then((rows) => {
          setExcelRows(rows);
        });
      }
      // shortcut: only clear staged file when user explicitly switches to another outlet
      if (prevOutletIdRef.current !== outlet.outlet_id) {
        setSelectedExcelFile(null);
        setPreviewData(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
        prevOutletIdRef.current = outlet.outlet_id;
      }
    }
  }, [outlet]);

  // Parent Agent reference & Agent Detail modal (Diagram 03, 18-20)
  const parentAgent = React.useMemo(() => {
    if (!outlet) return null;
    return (
      mitras.find((m) => m.mitra_id === outlet.mitra_id) ||
      mitras.find((m) => m.nama_agen === outlet.nama_agen) ||
      null
    );
  }, [outlet, mitras]);
  const [agentDetailOpen, setAgentDetailOpen] = React.useState(false);

  // Edit Sales Record Dialog (Diagram 36)
  const [editingExcelRow, setEditingExcelRow] = React.useState<OutletExcelRow | null>(null);
  const [editExTanggal, setEditExTanggal] = React.useState("");
  const [editExPembeli, setEditExPembeli] = React.useState("");
  const [editExProduk, setEditExProduk] = React.useState<string>("Bright Gas 12 kg");
  const [editExQty, setEditExQty] = React.useState<number>(1);
  const [editExHargaJual, setEditExHargaJual] = React.useState<number>(218000);
  const [editExMetode, setEditExMetode] = React.useState<string>("Tunai");
  const [editExKeterangan, setEditExKeterangan] = React.useState("");
  const [savingEditRow, setSavingEditRow] = React.useState(false);

  // Restock Request states (Diagram 06, 28-32) - Multi-Varian
  const [reqQuantities, setReqQuantities] = React.useState<Record<number, number>>({
    1: 10,
    2: 0,
    3: 0,
    4: 0,
  });
  const [reqPriority, setReqPriority] = React.useState<"Normal" | "Urgent_Safety">("Normal");
  const [reqNotes, setReqNotes] = React.useState("");
  const [submittingRestock, setSubmittingRestock] = React.useState(false);
  const [selectedOutletTicketDetail, setSelectedOutletTicketDetail] = React.useState<TicketRecord | null>(null);
  const [ticketToConfirmReceipt, setTicketToConfirmReceipt] = React.useState<TicketRecord | null>(null);
  const [isConfirmingReceipt, setIsConfirmingReceipt] = React.useState(false);

  const myRestockTickets = (allTickets || []).filter(
    (t) =>
      (t.sender_id === outlet?.outlet_id ||
        t.sender_name === outlet?.nama_outlet) &&
      t.kategori === "Restock_Dropping"
  );

  const getProductSellingPrice = React.useCallback(
    (product: string | number): number => {
      let pid = typeof product === "number" ? product : 0;
      if (!pid) {
        const s = String(product).toLowerCase();
        if (s.includes("5.5") || s.includes("5,5")) pid = 1;
        else if (s.includes("12")) pid = 2;
        else if (s.includes("canister") || s.includes("220")) pid = 3;
        else if (s.includes("50")) pid = 4;
        else pid = 1;
      }
      const item = stockDraft.find((s) => s.product_id === pid);
      if (item) return item.harga_jual || item.harga_het;
      return pid === 1
        ? 104000
        : pid === 2
        ? 218000
        : pid === 3
        ? 24000
        : 890000;
    },
    [stockDraft]
  );

  React.useEffect(() => {
    setExHargaJual(getProductSellingPrice(exProduk));
  }, [exProduk, getProductSellingPrice]);

  // Keep Agen Pembina Regional selection in sync with region (auto-detected from pin)
  React.useEffect(() => {
    const key = onbRegion.toLowerCase().split(" ")[1] || "";
    const matched = mitras.filter((m) =>
      m.kota_kab.toLowerCase().includes(key)
    );
    if (
      matched.length > 0 &&
      !matched.some((m) => String(m.mitra_id) === onbAgentId)
    ) {
      setOnbAgentId(String(matched[0].mitra_id));
    }
  }, [onbRegion, mitras, onbAgentId]);

  // CASE A: User logged in via Google OAuth and has NOT filled Outlet Registration yet
  if (!outlet) {
    const regionalAgents = mitras.filter((m) =>
      m.kota_kab
        .toLowerCase()
        .includes(onbRegion.toLowerCase().split(" ")[1] || "")
    );
    const activeAgentsList =
      regionalAgents.length > 0 ? regionalAgents : mitras;
    const selectedOnboardingAgent = activeAgentsList.find(
      (ag) => String(ag.mitra_id) === onbAgentId
    );

    const handleCompleteGoogleOnboarding = async (e: React.FormEvent) => {
      e.preventDefault();
      const oLat = parseFloat(onbLat) || -6.9175;
      const oLng = parseFloat(onbLng) || 107.6191;
      if (isNaN(oLat) || isNaN(oLng)) {
        toast.error("Validasi Lokasi Gagal", "Titik koordinat pangkalan tidak valid.");
        return;
      }
      setSubmittingOnb(true);
      const res = await registerPendingOutletInDb({
        userId: authUser?.id || "33333333-3333-4333-8333-333333333003",
        email: authUser?.email || "pangkalan.baru@gasdelivery.id",
        namaOutlet: onbName.trim(),
        namaPemilik: onbOwner.trim(),
        noHp: onbPhone.trim(),
        kotaKabupaten: onbRegion,
        kecamatan: onbKecamatan.trim(),
        alamatLengkap: onbAddress.trim(),
        mitraId: Number(onbAgentId) || 1,
        latitude: parseFloat(onbLat) || undefined,
        longitude: parseFloat(onbLng) || undefined,
      });
      await onRefresh();
      if (res.outlet?.outlet_id) {
        onSelectCreatedOutlet(Number(res.outlet.outlet_id));
      }
      setSubmittingOnb(false);
    };

    return (
      <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-[#EAECF0] shadow-xs p-6 sm:p-8 space-y-5">
        <div className="space-y-1">
          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-blue-50 text-[#0037B8] border border-blue-200 uppercase">
            Tahap 1 · Registrasi Pangkalan Baru
          </span>
          <h2 className="text-lg font-extrabold text-[#1D2939] pt-1">
            Lengkapi Data Pangkalan & Pilih Agen Pembina Regional
          </h2>
          <p className="text-xs text-slate-500">
            Akun Anda telah terautentikasi. Silakan lengkapi profil pangkalan di
            bawah ini untuk diteruskan ke Agen Pembina sesuai wilayah operasi
            Anda.
          </p>
        </div>

        <form onSubmit={handleCompleteGoogleOnboarding} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs font-bold text-slate-700">
                Nama Pangkalan / Outlet
              </Label>
              <Input
                required
                value={onbName}
                onChange={(e) => setOnbName(e.target.value)}
                placeholder="Cth: Pangkalan Berkah Gas"
                className="h-9.5 text-xs rounded-xl"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-bold text-slate-700">
                Nama Pemilik / Penanggung Jawab
              </Label>
              <Input
                required
                value={onbOwner}
                onChange={(e) => setOnbOwner(e.target.value)}
                placeholder="Nama lengkap sesuai KTP"
                className="h-9.5 text-xs rounded-xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs font-bold text-slate-700">
                Wilayah Operasi
              </Label>
              <Select
                value={onbRegion}
                onValueChange={(v) => v && setOnbRegion(v)}
              >
                <SelectTrigger className="h-9.5 text-xs rounded-xl">
                  <SelectValue>{onbRegion}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Kota Bandung">Kota Bandung</SelectItem>
                  <SelectItem value="Kabupaten Bandung">
                    Kabupaten Bandung
                  </SelectItem>
                  <SelectItem value="Kota Cimahi">Kota Cimahi</SelectItem>
                  <SelectItem value="Kabupaten Bandung Barat">
                    Kabupaten Bandung Barat
                  </SelectItem>
                  <SelectItem value="Kabupaten Sumedang">
                    Kabupaten Sumedang
                  </SelectItem>
                  <SelectItem value="Kabupaten Garut">
                    Kabupaten Garut
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-bold text-slate-700">
                Agen Pembina Regional
              </Label>
              <Select
                value={onbAgentId}
                onValueChange={(v) => v && setOnbAgentId(v)}
              >
                <SelectTrigger className="h-9.5 text-xs rounded-xl">
                  <SelectValue>
                    {selectedOnboardingAgent
                      ? `${selectedOnboardingAgent.nama_agen} (${selectedOnboardingAgent.kota_kab})`
                      : "Pilih Agen Pembina"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {activeAgentsList.map((ag) => (
                    <SelectItem key={ag.mitra_id} value={String(ag.mitra_id)}>
                      {ag.nama_agen} ({ag.kota_kab})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs font-bold text-slate-700">
                Nomor WhatsApp Aktif
              </Label>
              <PhoneInput
                defaultCountry="ID"
                value={onbPhone}
                onChange={(val) => setOnbPhone(val)}
                placeholder="812 3456 7890"
              />
            </div>
          </div>

          <SmartAddressPinPicker
            variant="outlet"
            compact
            mapHeight="260px"
            address={onbAddress}
            onAddressChange={setOnbAddress}
            kecamatan={onbKecamatan}
            onKecamatanChange={setOnbKecamatan}
            kelurahan={onbKelurahan}
            onKelurahanChange={setOnbKelurahan}
            kotaKabupaten={onbRegion}
            onKotaKabupatenChange={setOnbRegion}
            kodePos={onbKodePos}
            onKodePosChange={setOnbKodePos}
            latitude={onbLat}
            onLatitudeChange={setOnbLat}
            longitude={onbLng}
            onLongitudeChange={setOnbLng}
            onRegionDetected={(region) => setOnbRegion(region)}
          />

          <Button
            type="submit"
            disabled={submittingOnb}
            className="w-full bg-[#18181B] hover:bg-slate-800 text-white text-xs font-bold rounded-xl h-10"
          >
            {submittingOnb
              ? "Mengirim Pengajuan ke Agen Regional..."
              : "Kirim Pengajuan Pangkalan ke Agen Pembina"}
          </Button>
        </form>
      </div>
    );
  }

  // CASE B: Outlet status is Pending_Approval -> Show Waiting Regional Agent Approval Gate
  if (outlet.status_outlet === "Pending_Approval") {
    return (
      <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-amber-200 shadow-xs p-6 sm:p-8 space-y-5">
        <div className="flex items-start gap-4">
          <div className="p-3 rounded-2xl bg-amber-50 text-amber-600 border border-amber-200 shrink-0">
            <RiTimeLine className="size-7" />
          </div>
          <div className="space-y-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 uppercase">
              Menunggu Verifikasi Agen Pembina Regional
            </span>
            <h2 className="text-lg font-extrabold text-[#1D2939]">
              {outlet.nama_outlet} ({outlet.id_registrasi})
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Pendaftaran pangkalan Anda di wilayah{" "}
              <strong>
                Kec. {outlet.kecamatan}, {outlet.kota_kabupaten}
              </strong>{" "}
              telah tercatat di database dan sedang menunggu persetujuan dari
              Agen Pembina Regional:{" "}
              <strong className="text-[#0037B8]">{outlet.nama_agen}</strong>.
            </p>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-50 border border-[#EAECF0] grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <span className="text-slate-400 block text-[11px]">
              Penanggung Jawab (PIC)
            </span>
            <span className="font-bold text-[#1D2939]">
              {outlet.nama_penanggungjawab}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block text-[11px]">
              Kontak Pangkalan
            </span>
            <span className="font-bold text-[#1D2939]">
              {outlet.no_hp_outlet}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block text-[11px]">
              Agen Pembina Induk
            </span>
            <span className="font-bold text-[#0037B8]">{outlet.nama_agen}</span>
          </div>
          <div>
            <span className="text-slate-400 block text-[11px]">
              Catatan Status
            </span>
            <span className="font-medium text-slate-700">
              {outlet.catatan_verifikasi ||
                "Menunggu verifikasi lapangan & alokasi tabung perdana"}
            </span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
          <a
            href={`https://wa.me/${(outlet.no_hp_agen || "6281220011223").replace(
              /\D/g,
              ""
            )}?text=${encodeURIComponent(
              `Halo Admin Agen ${outlet.nama_agen}, mohon bantuannya untuk verifikasi pendaftaran pangkalan baru kami: ${outlet.nama_outlet} (${outlet.id_registrasi}) di Kec. ${outlet.kecamatan}. Terima kasih.`
            )}`}
            target="_blank"
            rel="noreferrer"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-xs whitespace-nowrap"
          >
            <RiWhatsappLine className="size-4 shrink-0" /> Hubungi WhatsApp Agen Pembina
          </a>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => navigateTo("settings")}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition shadow-xs cursor-pointer whitespace-nowrap"
            >
              <RiSettings4Line className="size-4 text-slate-500 shrink-0" /> Profil & Titik Peta
            </button>
            <span className="text-[11px] text-slate-400">
              Tips: Masuk sebagai <strong>Mitra Agen Resmi</strong> untuk langsung menyetujui pendaftaran pangkalan ini.
            </span>
          </div>
        </div>
      </div>
    );
  }

  // CASE C: Outlet status is Ditolak -> Show Formal Rejection Screen with Contact & Appeal
  if (outlet.status_outlet === "Ditolak") {
    return (
      <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-rose-200 shadow-xs p-6 sm:p-8 space-y-5">
        <div className="flex items-start gap-4">
          <div className="p-3 rounded-2xl bg-rose-50 text-rose-600 border border-rose-200 shrink-0">
            <RiCloseCircleLine className="size-7" />
          </div>
          <div className="space-y-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 uppercase">
              Pengajuan Kemitraan Ditolak
            </span>
            <h2 className="text-lg font-extrabold text-[#1D2939]">
              {outlet.nama_outlet} ({outlet.id_registrasi || "-"})
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Pendaftaran pangkalan Anda di wilayah{" "}
              <strong>
                Kec. {outlet.kecamatan}, {outlet.kota_kabupaten}
              </strong>{" "}
              saat ini berstatus <strong>Ditolak</strong> oleh Manajemen Pertamina / Agen Pembina:{" "}
              <strong className="text-[#0037B8]">{outlet.nama_agen}</strong>. Seluruh akses ke modul operasional dibekukan.
            </p>
          </div>
        </div>

        {/* Pemberitahuan Alasan / Instruksi Penolakan */}
        <div className="p-4 rounded-xl bg-rose-50/70 border border-rose-200 text-xs space-y-2">
          <div className="flex items-center gap-2 text-rose-800 font-bold text-xs">
            <RiErrorWarningLine className="size-4 shrink-0" />
            <span>Catatan Verifikasi / Alasan Penolakan:</span>
          </div>
          <p className="text-slate-700 leading-relaxed pl-6">
            {outlet.catatan_verifikasi ||
              "Dokumen administratif atau titik koordinat pangkalan belum memenuhi kriteria standardisasi operasional distribusi LPG Non-Subsidi Pertamina. Silakan koordinasikan dengan Agen Pembina atau perbarui data lokasi pangkalan Anda."}
          </p>
        </div>

        <div className="p-4 rounded-xl bg-slate-50 border border-[#EAECF0] grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <span className="text-slate-400 block text-[11px]">Penanggung Jawab (PIC)</span>
            <span className="font-bold text-[#1D2939]">{outlet.nama_penanggungjawab}</span>
          </div>
          <div>
            <span className="text-slate-400 block text-[11px]">Kontak Pangkalan</span>
            <span className="font-bold text-[#1D2939]">{outlet.no_hp_outlet}</span>
          </div>
          <div>
            <span className="text-slate-400 block text-[11px]">Agen Pembina Induk</span>
            <span className="font-bold text-[#0037B8]">{outlet.nama_agen}</span>
          </div>
          <div>
            <span className="text-slate-400 block text-[11px]">Alamat Terdaftar</span>
            <span className="font-medium text-slate-700 line-clamp-2">{outlet.alamat_lengkap}</span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
          <a
            href={`https://wa.me/${(outlet.no_hp_agen || "6281220011223").replace(
              /\D/g,
              ""
            )}?text=${encodeURIComponent(
              `Halo Admin Agen ${outlet.nama_agen}, pendaftaran pangkalan kami: ${outlet.nama_outlet} (${outlet.id_registrasi}) saat ini berstatus Ditolak. Mohon arahan persyaratan apa yang perlu kami lengkapi agar dapat diverifikasi ulang. Terima kasih.`
            )}`}
            target="_blank"
            rel="noreferrer"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-xs whitespace-nowrap"
          >
            <RiWhatsappLine className="size-4 shrink-0" /> Hubungi WhatsApp Agen Pembina
          </a>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => navigateTo("settings")}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition shadow-xs cursor-pointer whitespace-nowrap"
            >
              <RiSettings4Line className="size-4 text-slate-500 shrink-0" /> Perbarui Profil & Lokasi
            </button>
            <button
              type="button"
              onClick={onRefresh}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-bold transition shadow-xs cursor-pointer"
            >
              <RiRefreshLine className="size-3.5" /> Refresh Status
            </button>
          </div>
        </div>
      </div>
    );
  }

  // CASE D: Outlet status is Tidak Aktif -> Show Deactivated Screen
  if (outlet.status_outlet === "Tidak Aktif") {
    return (
      <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-slate-300 shadow-xs p-6 sm:p-8 space-y-5">
        <div className="flex items-start gap-4">
          <div className="p-3 rounded-2xl bg-slate-100 text-slate-600 border border-slate-200 shrink-0">
            <RiProhibitedLine className="size-7" />
          </div>
          <div className="space-y-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-800 uppercase">
              Kemitraan Dinonaktifkan
            </span>
            <h2 className="text-lg font-extrabold text-[#1D2939]">
              {outlet.nama_outlet} ({outlet.id_registrasi || "-"})
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Status operasional pangkalan Anda saat ini dinonaktifkan dari sistem distribusi LPG Non-Subsidi Pertamina. Seluruh fitur pencatatan stok dan transaksi dinonaktifkan sementara.
            </p>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-50 border border-[#EAECF0] grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <span className="text-slate-400 block text-[11px]">Penanggung Jawab (PIC)</span>
            <span className="font-bold text-[#1D2939]">{outlet.nama_penanggungjawab}</span>
          </div>
          <div>
            <span className="text-slate-400 block text-[11px]">Kontak Pangkalan</span>
            <span className="font-bold text-[#1D2939]">{outlet.no_hp_outlet}</span>
          </div>
          <div>
            <span className="text-slate-400 block text-[11px]">Agen Pembina Induk</span>
            <span className="font-bold text-[#0037B8]">{outlet.nama_agen}</span>
          </div>
          <div>
            <span className="text-slate-400 block text-[11px]">Alamat Terdaftar</span>
            <span className="font-medium text-slate-700 line-clamp-2">{outlet.alamat_lengkap}</span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
          {/* <a
            href="tel:135"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0037B8] hover:bg-blue-800 text-white text-xs font-bold transition shadow-xs whitespace-nowrap"
          >
            <RiPhoneLine className="size-4 shrink-0" /> Hubungi Pertamina Contact Center 
          </a> */}
          <button
            type="button"
            onClick={onRefresh}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-bold transition shadow-xs cursor-pointer"
          >
            <RiRefreshLine className="size-3.5" /> Periksa Ulang Status
          </button>
        </div>
      </div>
    );
  }

  // Fallback gate: only "Aktif" reaches the operational dashboard!
  if (outlet.status_outlet !== "Aktif") {
    return (
      <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-3">
        <h3 className="font-bold text-base text-slate-800">Status Pangkalan Belum Aktif</h3>
        <p className="text-xs text-slate-500">
          Akun pangkalan Anda saat ini berstatus <strong>{outlet.status_outlet}</strong>. Anda belum dapat mengakses fitur operasional sampai status diaktifkan secara resmi.
        </p>
        <button
          type="button"
          onClick={onRefresh}
          className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold"
        >
          Refresh Status
        </button>
      </div>
    );
  }

  // CASE E: ACTIVE OUTLET FULL DASHBOARD (Stok & Operasional, Smart Daily Closing, Profil & Titik Peta)
  const handleToggleOpenStatus = async (checked: boolean) => {
    if (!outlet?.outlet_id) return;
    setIsOpenNow(checked);
    setUpdatingOpenStatus(true);
    try {
      const res = await updateOutletOpenStatusInDb({
        outletId: outlet.outlet_id,
        isOpenNow: checked,
      });
      if (res.success) {
        toast.success(
          checked ? "Pangkalan Sekarang Buka" : "Pangkalan Ditutup",
          checked
            ? "Status pangkalan kini Buka dan warga dapat melakukan pemesanan."
            : "Status pangkalan kini Tutup pada peta pencarian warga."
        );
        await onRefresh();
      } else {
        setIsOpenNow(!checked);
        toast.error("Gagal Mengubah Status", res.error || "Terjadi kesalahan.");
      }
    } catch (err: any) {
      setIsOpenNow(!checked);
      toast.error("Gagal", err?.message || "Terjadi kesalahan koneksi.");
    } finally {
      setUpdatingOpenStatus(false);
    }
  };

  const handleTogglePdsStatus = async (checked: boolean) => {
    if (!outlet?.outlet_id) return;
    setPdsActive(checked);
    setUpdatingPdsStatus(true);
    try {
      const res = await updateOutletPdsStatusInDb({
        outletId: outlet.outlet_id,
        pdsActive: checked,
      });
      if (res.success) {
        toast.success(
          checked ? "Layanan Siap Antar Aktif" : "Ambil di Tempat Saja",
          checked
            ? "Pangkalan Anda kini melayani pengantaran Bright Gas ke konsumen."
            : "Pangkalan Anda kini hanya melayani pembelian langsung di tempat."
        );
        await onRefresh();
      } else {
        setPdsActive(!checked);
        toast.error("Gagal Mengubah Status", res.error || "Terjadi kesalahan.");
      }
    } catch (err: any) {
      setPdsActive(!checked);
      toast.error("Gagal", err?.message || "Terjadi kesalahan koneksi.");
    } finally {
      setUpdatingPdsStatus(false);
    }
  };

  const handleSaveOutletStock = async () => {
    if (!outlet.outlet_id) return;
    setSavingStock(true);
    await saveInventoryBalancesToDb({
      ownerType: "Outlet",
      ownerId: outlet.outlet_id,
      items: stockDraft.map((i) => ({
        product_id: i.product_id,
        stock_ready: i.stock_ready,
        stock_empty: i.stock_empty,
        stock_quarantined: i.stock_quarantined,
        kapasitas_target: i.kapasitas_target,
        harga_jual: i.harga_jual ?? i.harga_het,
      })),
      isOpenNow,
      pdsActive,
    });
    await onRefresh();
    setSavingStock(false);
    setStockSaved(true);
    setTimeout(() => setStockSaved(false), 2500);
  };

  const handleAddExcelRow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!outlet.outlet_id) return;
    const qty = Math.max(1, Number(exQty) || 1);
    const unitPrice =
      Number(exHargaJual) > 0
        ? Math.round(Number(exHargaJual))
        : getProductSellingPrice(exProduk);
    const pid =
      exProduk === "Bright Gas 5.5 kg"
        ? 1
        : exProduk === "Bright Gas 12 kg"
        ? 2
        : exProduk === "Bright Gas Canister 220 gr"
        ? 3
        : 4;
    const hppSnapshot = (await captureOutletAgentHpp(outlet.outlet_id, [pid]))[pid];
    const newRow: OutletExcelRow = {
      id: `EX-${outlet.outlet_id}-${Date.now()}`,
      outlet_id: outlet.outlet_id,
      tanggal: exTanggal || new Date().toISOString().slice(0, 10),
      nama_pelanggan: exPembeli.trim() || "Pembeli Umum / Warga",
      product_id: pid,
      nama_produk: exProduk,
      jumlah: qty,
      harga_jual: unitPrice,
      total_harga: qty * unitPrice,
      keterangan: `${exMetode} · ${
        exKeterangan.trim() || `Catatan penjualan ${outlet.nama_outlet}`
      }`,
      ...hppSnapshot,
    };

    const nextRows = [newRow, ...excelRows];
    const saveResult = await saveOutletExcelNotes(outlet.outlet_id, nextRows);
    if (!saveResult.success) {
      toast.error("Gagal Menyimpan Penjualan", saveResult.error || "Catatan penjualan belum tersimpan.");
      return;
    }
    setExcelRows(nextRows);

    if (exSyncStock) {
      const updatedStock = stockDraft.map((row) =>
        row.product_id === pid
          ? {
              ...row,
              stock_ready: Math.max(0, (row.stock_ready || 0) - qty),
              stock_empty:
                pid === 3 ? row.stock_empty : (row.stock_empty || 0) + qty,
            }
          : row
      );
      setStockDraft(updatedStock);
      await saveInventoryBalancesToDb({
        ownerType: "Outlet",
        ownerId: outlet.outlet_id,
        items: updatedStock.map((i) => ({
          product_id: i.product_id,
          stock_ready: i.stock_ready,
          stock_empty: i.stock_empty,
          stock_quarantined: i.stock_quarantined,
          kapasitas_target: i.kapasitas_target,
          harga_jual: i.harga_jual ?? i.harga_het,
        })),
        isOpenNow,
        pdsActive,
      });
      await onRefresh();
    }

    setExPembeli("");
    setExQty(1);
    setExKeterangan("");
    setExcelFeedback(
      exSyncStock
        ? "✓ Baris catatan berhasil ditambahkan & stok fisik otomatis disesuaikan!"
        : "✓ Baris catatan berhasil disimpan ke buku Excel Outlet!"
    );
    setTimeout(() => setExcelFeedback(null), 3000);
  };

  const handleDeleteExcelRow = (rowId: string) => {
    if (!outlet.outlet_id) return;
    const nextRows = excelRows.filter((r) => r.id !== rowId);
    setExcelRows(nextRows);
    saveOutletExcelNotes(outlet.outlet_id, nextRows);
  };

  const handleSaveEditExcelRow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingExcelRow || !outlet.outlet_id) return;
    setSavingEditRow(true);
    const qty = Math.max(1, Number(editExQty) || 1);
    const unitPrice =
      Number(editExHargaJual) > 0
        ? Math.round(Number(editExHargaJual))
        : getProductSellingPrice(editExProduk as any);
    const newPid =
      editExProduk === "Bright Gas 5.5 kg"
        ? 1
        : editExProduk === "Bright Gas 12 kg"
        ? 2
        : editExProduk === "Bright Gas Canister 220 gr"
        ? 3
        : 4;

    const hppSnapshot = editingExcelRow.product_id === newPid
      ? {
          harga_hpp_agen: editingExcelRow.harga_hpp_agen,
          hpp_snapshot_source: editingExcelRow.hpp_snapshot_source,
        }
      : (await captureOutletAgentHpp(outlet.outlet_id, [newPid]))[newPid];
    const updatedRow: OutletExcelRow = {
      ...editingExcelRow,
      tanggal: editExTanggal || editingExcelRow.tanggal,
      nama_pelanggan: editExPembeli.trim() || editingExcelRow.nama_pelanggan,
      product_id: newPid,
      nama_produk: editExProduk,
      jumlah: qty,
      harga_jual: unitPrice,
      total_harga: qty * unitPrice,
      keterangan: `${editExMetode} · ${
        editExKeterangan.trim() || "Catatan penjualan diperbarui"
      }`,
      ...hppSnapshot,
    };

    if (exSyncStock) {
      const oldPid = editingExcelRow.product_id;
      const oldQty = editingExcelRow.jumlah;

      // Strict physical stock validation to prevent negative stock & phantom sales
      if (oldPid === newPid) {
        const delta = qty - oldQty;
        if (delta > 0) {
          const targetItem = stockDraft.find((r) => r.product_id === newPid);
          const available = targetItem?.stock_ready || 0;
          if (available < delta) {
            toast.error(
              "Stok Siap Jual Tidak Mencukupi!",
              `Sisa stok ${editExProduk} di pangkalan hanya ${available} tabung. Tidak mencukupi untuk penambahan penjualan ${delta} tabung.`
            );
            setSavingEditRow(false);
            return;
          }
        }
      } else {
        const targetItem = stockDraft.find((r) => r.product_id === newPid);
        const available = targetItem?.stock_ready || 0;
        if (available < qty) {
          toast.error(
            "Stok Siap Jual Tidak Mencukupi!",
            `Sisa stok varian baru ${editExProduk} di pangkalan hanya ${available} tabung. Tidak mencukupi untuk penjualan ${qty} tabung.`
          );
          setSavingEditRow(false);
          return;
        }
      }

      const updatedStock = stockDraft.map((row) => {
        if (oldPid === newPid) {
          if (row.product_id === newPid) {
            const delta = qty - oldQty;
            return {
              ...row,
              stock_ready: Math.max(0, (row.stock_ready || 0) - delta),
              stock_empty:
                newPid === 3
                  ? row.stock_empty
                  : Math.max(0, (row.stock_empty || 0) + delta),
            };
          }
          return row;
        } else {
          if (row.product_id === oldPid) {
            return {
              ...row,
              stock_ready: (row.stock_ready || 0) + oldQty,
              stock_empty:
                oldPid === 3
                  ? row.stock_empty
                  : Math.max(0, (row.stock_empty || 0) - oldQty),
            };
          }
          if (row.product_id === newPid) {
            return {
              ...row,
              stock_ready: Math.max(0, (row.stock_ready || 0) - qty),
              stock_empty:
                newPid === 3
                  ? row.stock_empty
                  : Math.max(0, (row.stock_empty || 0) + qty),
            };
          }
          return row;
        }
      });
      setStockDraft(updatedStock);
      await saveInventoryBalancesToDb({
        ownerType: "Outlet",
        ownerId: outlet.outlet_id,
        items: updatedStock.map((i) => ({
          product_id: i.product_id,
          stock_ready: i.stock_ready,
          stock_empty: i.stock_empty,
          stock_quarantined: i.stock_quarantined,
          kapasitas_target: i.kapasitas_target,
          harga_jual: i.harga_jual ?? i.harga_het,
        })),
        isOpenNow,
        pdsActive,
      });
      await onRefresh();
    }

    const nextRows = excelRows.map((r) =>
      r.id === editingExcelRow.id ? updatedRow : r
    );
    setExcelRows(nextRows);
    saveOutletExcelNotes(outlet.outlet_id, nextRows);
    toast.success(
      "Catatan Penjualan Berhasil Diperbarui",
      `Perubahan data transaksi ${updatedRow.nama_pelanggan} telah disimpan.`
    );
    setSavingEditRow(false);
    setEditingExcelRow(null);
  };

  // Run 2 Handlers: Download Template, Choose File, Preview & Import, Confirm Import, Reset File
  const handleDownloadTemplate = async () => {
    await downloadOutletSalesTemplate(outlet, templateVariantSelection, {
      1: getProductSellingPrice("Bright Gas 5.5 kg"),
      2: getProductSellingPrice("Bright Gas 12 kg"),
      3: getProductSellingPrice("Bright Gas Canister 220 gr"),
      4: getProductSellingPrice("Elpiji Non-Subsidi 50 kg"),
    });
    const label =
      templateVariantSelection === "ALL"
        ? "Semua Varian (4 Sheet: BG-55, BG-12, BG-220, LPG-50)"
        : `Varian ${templateVariantSelection}`;
    setExcelFeedback(
      `✓ Template resmi (${label}) berhasil diunduh! Silakan copy-paste catatan penjualan harian Anda mulai Baris ke-2.`
    );
    setTimeout(() => setExcelFeedback(null), 4000);
  };

  const handleChooseExcelFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setSelectedExcelFile(file);
    setPreviewData(null);
    setIgnoreRejectedSheets(false);
    setExcelFeedback(null);
  };

  const handleResetExcelFile = () => {
    setSelectedExcelFile(null);
    setPreviewData(null);
    setIgnoreRejectedSheets(false);
    setExcelFeedback(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handlePreviewAndImport = async () => {
    if (!selectedExcelFile || !outlet.outlet_id) return;
    setPreviewingExcel(true);
    setIgnoreRejectedSheets(false);
    setExcelFeedback(null);
    try {
      const result = await previewOutletExcelImport(
        selectedExcelFile,
        outlet.outlet_id,
        {
          1: getProductSellingPrice("Bright Gas 5.5 kg"),
          2: getProductSellingPrice("Bright Gas 12 kg"),
          3: getProductSellingPrice("Bright Gas Canister 220 gr"),
          4: getProductSellingPrice("Elpiji Non-Subsidi 50 kg"),
        }
      );
      setPreviewData(result);
      if (result.rows.length === 0) {
        setExcelFeedback(
          result.rejectedSheets.length > 0 && result.validSheets.length === 0
            ? `Sheet tidak dikenali (${result.rejectedSheets.join(
                ", "
              )}). Gunakan kode tab resmi: BG-55, BG-12, BG-220, atau LPG-50.`
            : "File template terbaca tetapi belum ada baris penjualan terisi di bawah Baris 1 (Header)."
        );
      }
    } catch (err) {
      console.error("Failed previewing Excel file:", err);
      setExcelFeedback(
        "Gagal memproses file Excel. Pastikan menggunakan file .xlsx yang valid."
      );
    } finally {
      setPreviewingExcel(false);
    }
  };

  const handleConfirmSavePreview = async () => {
    if (!previewData || !outlet.outlet_id || previewData.rows.length === 0) {
      return;
    }
    if (previewData.rejectedSheets.length > 0 && !ignoreRejectedSheets) {
      return;
    }

    const importedPids = new Set(previewData.importedProductIds);

    // Compute net delta per product_id so re-importing in Replace mode never double-deducts stock!
    const qtyDeltaByPid: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };
    previewData.rows.forEach((r) => {
      qtyDeltaByPid[r.product_id] =
        (qtyDeltaByPid[r.product_id] || 0) + (Number(r.jumlah) || 0);
    });

    // Always append: combine new imported rows with existing ones without deleting past records
    const importHppSnapshots = await captureOutletAgentHpp(
      outlet.outlet_id,
      previewData.rows.map((row) => row.product_id),
      "AGENT_AT_IMPORT"
    );
    const importedRows = previewData.rows.map((row) => ({
      ...row,
      ...(importHppSnapshots[row.product_id] || {}),
    }));
    const nextRows: OutletExcelRow[] = [...importedRows, ...excelRows];

    setExcelRows(nextRows);
    saveOutletExcelNotes(outlet.outlet_id, nextRows);

    if (syncStockOnImport) {
      const updatedStock = stockDraft.map((row) => {
        const delta = qtyDeltaByPid[row.product_id] || 0;
        if (delta === 0) return row;
        return {
          ...row,
          stock_ready: Math.max(0, (row.stock_ready || 0) - delta),
          stock_empty:
            row.product_id === 3
              ? row.stock_empty
              : Math.max(0, (row.stock_empty || 0) + delta),
        };
      });
      setStockDraft(updatedStock);
      await saveInventoryBalancesToDb({
        ownerType: "Outlet",
        ownerId: outlet.outlet_id,
        items: updatedStock.map((i) => ({
          product_id: i.product_id,
          stock_ready: i.stock_ready,
          stock_empty: i.stock_empty,
          stock_quarantined: i.stock_quarantined,
          kapasitas_target: i.kapasitas_target,
          harga_jual: i.harga_jual ?? i.harga_het,
        })),
        isOpenNow,
        pdsActive,
      });
      await onRefresh();
    }

    const importedCount = previewData.rows.length;
    const importedSheetsLabel = previewData.validSheets.join(", ");
    setPreviewData(null);
    setSelectedExcelFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    setExcelFeedback(
      `✓ Berhasil menambahkan ${importedCount} baris laporan penjualan dari sheet [${importedSheetsLabel}] (Mode Tambah / Append)${
        syncStockOnImport ? " & menyinkronkan stok fisik pangkalan!" : "!"
      }`
    );
    setTimeout(() => setExcelFeedback(null), 5000);
  };

  const handleSaveOutletProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!outlet.outlet_id) return;
    setSavingProfile(true);
    await saveOutletProfileInDb({
      outletId: outlet.outlet_id,
      namaOutlet: profName.trim(),
      namaPenanggungjawab: profPic.trim(),
      noHpOutlet: profPhone.trim(),
      jamBuka: profOpen,
      jamTutup: profClose,
      alamatLengkap: profAddress.trim(),
      kecamatan: profKec.trim(),
      kelurahan: profKel.trim(),
      kotaKabupaten: profKota,
      kodePos: profKodePos.trim(),
      latitude: parseFloat(profLat) || outlet.latitude || -6.8852,
      longitude: parseFloat(profLng) || outlet.longitude || 107.6135,
    });
    await onRefresh();
    setSavingProfile(false);
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 2500);
  };

  const totalExcelTabung = excelRows.reduce(
    (sum, r) => sum + (Number(r.jumlah) || 0),
    0
  );
  const totalExcelOmzet = excelRows.reduce(
    (sum, r) => sum + (Number(r.total_harga) || 0),
    0
  );

  // Web orders for closingDate — FILTER KETAT: Hanya pesanan berstatus "Selesai" (Valid & Terkonfirmasi)
  const dayWebOrders = React.useMemo(() => {
    return consumerOrders.filter((ord) => {
      const orderDate = ord.created_at ? ord.created_at.slice(0, 10) : "";
      return orderDate === closingDate && ord.status === "Selesai";
    });
  }, [consumerOrders, closingDate, excelRows]);

  // Pesanan Dibatalkan pada closingDate (Dikecualikan dari Omzet & Tutup Buku)
  const dayCancelledOrders = React.useMemo(() => {
    return consumerOrders.filter((ord) => {
      const orderDate = ord.created_at ? ord.created_at.slice(0, 10) : "";
      return orderDate === closingDate && ord.status === "Dibatalkan";
    });
  }, [consumerOrders, closingDate]);

  const webSalesSummary = React.useMemo(() => {
    const summary: Record<number, { qty: number; revenue: number; name: string }> = {
      1: { qty: 0, revenue: 0, name: "Bright Gas 5.5 kg" },
      2: { qty: 0, revenue: 0, name: "Bright Gas 12 kg" },
      3: { qty: 0, revenue: 0, name: "Bright Gas Canister 220 gr" },
      4: { qty: 0, revenue: 0, name: "Elpiji Non-Subsidi 50 kg" },
    };

    let totalDeliveryFee = 0;

    dayWebOrders.forEach((ord) => {
      const pid =
        ord.product_id ||
        (String(ord.nama_produk).includes("12")
          ? 2
          : String(ord.nama_produk).includes("50")
          ? 4
          : String(ord.nama_produk).toLowerCase().includes("canister") ||
            String(ord.nama_produk).includes("220")
          ? 3
          : 1);
      const qty = ord.jumlah || 1;
      const unitPrice = getProductSellingPrice(pid);
      const ongkir = Number(ord.ongkir) || 0;
      totalDeliveryFee += ongkir;

      if (summary[pid]) {
        summary[pid].qty += qty;
        // Omzet tabung murni (tidak dicampur biaya kurir/ongkir agar HET dan laba tabung sinkron)
        summary[pid].revenue += qty * unitPrice;
      }
    });

    const totalQty = Object.values(summary).reduce(
      (acc, curr) => acc + curr.qty,
      0
    );
    const totalRev = Object.values(summary).reduce(
      (acc, curr) => acc + curr.revenue,
      0
    );

    return {
      perProduct: summary,
      totalQty,
      totalRev,
      totalDeliveryFee,
      orderCount: dayWebOrders.length,
    };
  }, [dayWebOrders, getProductSellingPrice]);

  const physicalSummary = React.useMemo(() => {
    const products = [
      { pid: 1, name: "Bright Gas 5.5 kg" },
      { pid: 2, name: "Bright Gas 12 kg" },
      { pid: 3, name: "Bright Gas Canister 220 gr" },
      { pid: 4, name: "Elpiji Non-Subsidi 50 kg" },
    ];

    const savedPhysical = summarizeSavedPhysicalSales(excelRows, closingDate);
    let totalQty = 0;
    let totalRev = 0;

    const items = products.map((p) => {
      const savedQty = savedPhysical.perProduct[p.pid]?.qty || 0;
      const savedRevenue = savedPhysical.perProduct[p.pid]?.revenue || 0;
      const pendingQty = physicalSalesQty[p.pid] || 0;
      const price = getProductSellingPrice(p.name);
      const qty = savedQty + pendingQty;
      const subtotal = savedRevenue + pendingQty * price;
      totalQty += qty;
      totalRev += subtotal;
      return { ...p, qty, price, subtotal, pendingQty };
    });

    return { items, totalQty, totalRev };
  }, [excelRows, closingDate, physicalSalesQty, getProductSellingPrice]);

  const grandTotalQty = webSalesSummary.totalQty + physicalSummary.totalQty;
  const grandTotalRev = webSalesSummary.totalRev + physicalSummary.totalRev;

  const handleStepQty = (pid: number, delta: number) => {
    setPhysicalSalesQty((prev) => {
      const current = prev[pid] || 0;
      return { ...prev, [pid]: Math.max(0, current + delta) };
    });
  };

  const handleSetQty = (pid: number, val: number) => {
    setPhysicalSalesQty((prev) => ({
      ...prev,
      [pid]: Math.max(0, isNaN(val) ? 0 : val),
    }));
  };

  const handleSaveDailyClosing = async () => {
    if (!outlet?.outlet_id) return;
    if (physicalSummary.totalQty === 0 && webSalesSummary.totalQty === 0) {
      toast.warning("Belum Ada Penjualan", {
        description:
          "Jumlah penjualan toko fisik masih 0 dan tidak ada pesanan web pada tanggal ini.",
      });
      return;
    }

    setSavingClosing(true);
    try {
      const newRows: OutletExcelRow[] = [];

      // Capture the agent HPP for each new physical sale once, when closing is recorded.
      const physicalHppSnapshots = await captureOutletAgentHpp(
        outlet.outlet_id,
        physicalSummary.items.filter((item) => item.pendingQty > 0).map((item) => item.pid)
      );
      physicalSummary.items.forEach((item) => {
        if (item.pendingQty > 0) {
          newRows.push({
            id: `phys-${Date.now()}-${item.pid}`,
            outlet_id: outlet.outlet_id!,
            tanggal: closingDate,
            nama_pelanggan: physicalBuyerNote || "Pembeli Toko Fisik",
            product_id: item.pid,
            nama_produk: item.name,
            jumlah: item.pendingQty,
            harga_jual: item.price,
            total_harga: item.pendingQty * item.price,
            keterangan: "Toko Fisik (Walk-in)",
            ...physicalHppSnapshots[item.pid],
          });
        }
      });

      // Add web orders sales rows (harga_jual murni gas, ongkir dipisah ke keterangan)
      dayWebOrders.forEach((ord) => {
        const pid =
          ord.product_id ||
          (String(ord.nama_produk).includes("12")
            ? 2
            : String(ord.nama_produk).includes("50")
            ? 4
            : String(ord.nama_produk).toLowerCase().includes("canister") ||
              String(ord.nama_produk).includes("220")
            ? 3
            : 1);
        const unitPrice = (ord.harga_jual && Number(ord.harga_jual) > 0)
          ? Number(ord.harga_jual)
          : getProductSellingPrice(pid);
        const qty = ord.jumlah || 1;
        const ongkir = Number(ord.ongkir) || 0;
        newRows.push({
          id: `web-${ord.id}`,
          outlet_id: outlet.outlet_id!,
          tanggal: closingDate,
          nama_pelanggan: ord.nama_konsumen || "Konsumen Website",
          product_id: pid,
          nama_produk: ord.nama_produk,
          jumlah: qty,
          harga_jual: unitPrice,
          total_harga: qty * unitPrice,
          harga_hpp_agen: ord.harga_hpp_agen,
          hpp_snapshot_source: ord.hpp_snapshot_source,
          keterangan: `Website [Order #${ord.id}] (${
            ord.metode_pembayaran || "COD"
          })${ongkir > 0 ? ` + Ongkir Rp ${ongkir.toLocaleString("id-ID")}` : ""}`,
        });
      });

      const alreadySavedIds = new Set(excelRows.map((row) => row.id));
      const rowsToInsert = newRows.filter((row) => {
        if (alreadySavedIds.has(row.id)) return false;
        if (row.id.startsWith("web-")) {
          return !hasWebsiteOrderRow(excelRows, Number(row.id.slice(4)));
        }
        return true;
      });
      if (rowsToInsert.length === 0 && physicalSummary.items.every((item) => item.pendingQty === 0)) {
        toast.info("Penjualan Sudah Tersimpan", {
          description: "Tidak ada penjualan baru yang perlu ditambahkan untuk tanggal ini.",
        });
        return;
      }
      const updatedRows = [...rowsToInsert, ...excelRows];
      const saveResult = await saveOutletExcelNotes(outlet.outlet_id!, updatedRows);
      if (!saveResult.success) {
        throw new Error(saveResult.error || "Gagal menyimpan catatan penjualan harian.");
      }
      setExcelRows(updatedRows);

      // Deduct ready stock & increase empty stock if sync is enabled
      if (closingSyncStock && physicalSummary.totalQty > 0) {
        const nextInv = (outlet.inventory || []).map((inv) => {
          const sold = physicalSummary.items.find((item) => item.pid === inv.product_id)?.pendingQty || 0;
          return {
            product_id: inv.product_id,
            stock_ready: Math.max(0, (inv.stock_ready || 0) - sold),
            stock_empty: (inv.stock_empty || 0) + sold,
            stock_quarantined: inv.stock_quarantined || 0,
            kapasitas_target: inv.kapasitas_target || 50,
            harga_jual: inv.harga_jual || inv.harga_het,
          };
        });

        await saveInventoryBalancesToDb({
          ownerType: "Outlet",
          ownerId: outlet.outlet_id!,
          items: nextInv,
        });
      }

      toast.success("Tutup Buku Berhasil Disimpan", {
        description: `Penjualan harian tanggal ${closingDate} (${grandTotalQty} tabung, Rp ${grandTotalRev.toLocaleString(
          "id-ID"
        )}) berhasil dibukukan.`,
      });

      // Reset physical sales inputs
      setPhysicalSalesQty({ 1: 0, 2: 0, 3: 0, 4: 0 });
      await onRefresh();
    } catch (err: any) {
      toast.error("Gagal Menyimpan Tutup Buku", {
        description: err?.message,
      });
    } finally {
      setSavingClosing(false);
    }
  };

  return (
    <div className="w-full min-w-0 max-w-full space-y-6">
      {/* Outlet KPI Cards — Hanya muncul pada menu Stok & Status Toko */}
      {(currentNav === "stock" || currentNav === "overview" || currentNav === "dashboard") && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div
            onClick={() => {
              if (currentNav !== "stock") {
                navigateTo("stock");
              }
              setTimeout(() => {
                const el = document.getElementById("tabel-stok-outlet");
                if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
              }, 100);
            }}
            className="bg-white p-5 rounded-2xl border border-[#EAECF0] shadow-2xs space-y-1 cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm hover:border-slate-300 group"
          >
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase">
              <span>Gas Siap Jual</span>
              <RiGasStationLine className="size-4 text-[#0037B8]" />
            </div>
            <div className="text-2xl font-black text-[#0037B8]">
              {outlet.total_ready_stock || 0} Tabung
            </div>
            <div className="flex items-center justify-between pt-0.5">
              <p className="text-xs text-emerald-600 font-medium">
                Status: {outlet.stock_status || "Tersedia"}
              </p>
              <span className="text-[11px] font-semibold text-[#0037B8] group-hover:underline inline-flex items-center gap-0.5">
                Kelola Stok <span className="transition-transform duration-200 group-hover:translate-x-1">→</span>
              </span>
            </div>
          </div>

          <div
            onClick={() => navigateTo("stock-requests")}
            className="bg-white p-5 rounded-2xl border border-[#EAECF0] shadow-2xs space-y-1 cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm hover:border-slate-300 group"
          >
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase">
              <span>Tabung Kosong (Siap Tukar)</span>
              <RiRefreshLine className="size-4 text-slate-600" />
            </div>
            <div className="text-2xl font-black text-[#1D2939]">
              {outlet.total_empty_stock || 0} Tabung
            </div>
            <div className="flex items-center justify-between pt-0.5">
              <p className="text-xs text-slate-500">
                Tukar pasokan agen
              </p>
              <span className="text-[11px] font-semibold text-[#0037B8] group-hover:underline inline-flex items-center gap-0.5">
                Pesan Pasokan <span className="transition-transform duration-200 group-hover:translate-x-1">→</span>
              </span>
            </div>
          </div>

          <div
            onClick={() => navigateTo("excel-notes")}
            className="bg-white p-5 rounded-2xl border border-[#EAECF0] shadow-2xs space-y-1 cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm hover:border-slate-300 group"
          >
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase">
              <span>Catatan Penjualan Harian</span>
              <RiFileExcel2Line className="size-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-black text-emerald-700">
              {excelRows.length} Baris
            </div>
            <div className="flex items-center justify-between pt-0.5">
              <p className="text-xs text-slate-500">
                {totalExcelTabung} Tabung (Rp {totalExcelOmzet.toLocaleString("id-ID")})
              </p>
              <span className="text-[11px] font-semibold text-emerald-700 group-hover:underline inline-flex items-center gap-0.5">
                Buka Catatan <span className="transition-transform duration-200 group-hover:translate-x-1">→</span>
              </span>
            </div>
          </div>

          <div
            onClick={() => setAgentDetailOpen(true)}
            className="bg-white p-5 rounded-2xl border border-[#EAECF0] shadow-2xs space-y-1 cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm hover:border-slate-300 group"
          >
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase">
              <span>Agen Pembina Induk</span>
              <RiBuildingLine className="size-4 text-emerald-700" />
            </div>
            <div className="text-sm font-black text-[#1D2939] truncate pt-1">
              {outlet.nama_agen}
            </div>
            <div className="flex items-center justify-between pt-0.5">
              <p className="text-xs text-slate-500">
                Operasional: {parentAgent?.jam_operasional || "07:00 - 17:00 WIB"}
              </p>
              <span className="text-[11px] font-bold text-[#0037B8] group-hover:underline inline-flex items-center gap-0.5">
                Lihat Detail <span className="transition-transform duration-200 group-hover:translate-x-1">→</span>
              </span>
            </div>
          </div>
        </div>
      )}

      {/* MENU 1: STOK, HARGA JUAL & OPERASIONAL */}
      {currentNav === "stock" && (
        <div className="space-y-6">
          <div id="tabel-stok-outlet" className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xs p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EAECF0] pb-4">
            <div>
              <h3 className="font-bold text-base text-[#1D2939]">
                Pengaturan Stok Gas, Harga Jual & Jam Buka
              </h3>
              <p className="text-xs text-slate-500">
                Atur <strong>Harga Jual</strong> dan jumlah stok tabung per
                varian. Data yang disimpan langsung tampil di Peta Pencarian Warga & Laporan Agen.
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <label className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition cursor-pointer select-none shadow-2xs">
                <Switch
                  checked={isOpenNow}
                  onCheckedChange={handleToggleOpenStatus}
                  disabled={updatingOpenStatus}
                />
                <span className={`text-xs font-bold ${isOpenNow ? "text-emerald-700" : "text-slate-500"}`}>
                  {updatingOpenStatus
                    ? "Menyimpan..."
                    : isOpenNow
                    ? "Pangkalan Buka"
                    : "Pangkalan Tutup"}
                </span>
              </label>

              <Button
                type="button"
                variant="outline"
                onClick={() => setDeliveryModalOpen(true)}
                className={cn(
                  "text-xs font-bold rounded-xl h-9 px-3 gap-1.5 flex items-center shadow-2xs transition",
                  pdsActive
                    ? "border-[#0037B8] text-[#0037B8] bg-blue-50/60 hover:bg-blue-100/60"
                    : "border-slate-300 text-slate-600 hover:bg-slate-50"
                )}
              >
                <RiTruckLine className="size-4" />
                <span>Pengantaran (PDS):</span>
                <span
                  className={cn(
                    "px-1.5 py-0.5 rounded text-[10px] font-bold font-mono",
                    pdsActive ? "bg-blue-600 text-white" : "bg-slate-200 text-slate-600"
                  )}
                >
                  {pdsActive ? `${maxDistanceKm.toFixed(1)} km` : "Nonaktif"}
                </span>
              </Button>

              <Button
                type="button"
                variant="outline"
                onClick={() => setTradeInModalOpen(true)}
                className="border-purple-600 text-purple-700 hover:bg-purple-50 text-xs font-bold rounded-xl h-9 px-3 gap-1.5 flex items-center shadow-2xs"
              >
                <RiExchangeLine className="size-4" />
                <span>Atur Trade-In & Perdana</span>
              </Button>

              <Button
                type="button"
                disabled={savingStock}
                onClick={handleSaveOutletStock}
                className="bg-[#18181B] hover:bg-slate-800 text-white text-xs font-bold rounded-xl h-9 px-4 shadow-xs"
              >
                {savingStock ? "Menyimpan..." : "Simpan Stok & Harga Jual"}
              </Button>
            </div>
          </div>

          {stockSaved && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800">
              ✓ Stok gas, harga jual, dan status operasional pangkalan berhasil disimpan!
            </div>
          )}

          <Table>
            <TableHeader>
              <TableRow className="bg-[#F9FAFB]">
                <TableHead className="font-bold text-slate-500 text-xs uppercase">
                  Varian Produk LPG Non-Subsidi
                </TableHead>
                <TableHead className="font-bold text-slate-500 text-xs uppercase">
                  Harga Jual (Rp)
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
              {stockDraft.map((item, idx) => (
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
                          setStockDraft((prev) =>
                            prev.map((r, i) =>
                              i === idx ? { ...r, harga_jual: val } : r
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
                        setStockDraft((prev) =>
                          prev.map((r, i) =>
                            i === idx ? { ...r, stock_ready: val } : r
                          )
                        );
                      }}
                      className="w-24 h-8 text-xs font-bold text-[#0037B8] rounded-lg"
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      min={0}
                      value={item.stock_empty}
                      onChange={(e) => {
                        const val = Number(e.target.value) || 0;
                        setStockDraft((prev) =>
                          prev.map((r, i) =>
                            i === idx ? { ...r, stock_empty: val } : r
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
                        setStockDraft((prev) =>
                          prev.map((r, i) =>
                            i === idx ? { ...r, stock_quarantined: val } : r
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

          {/* Section: Pesanan Masuk (PDS & Inquiry WhatsApp Warga) */}
          <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xs overflow-hidden mt-6">
            <div className="p-5 border-b border-[#EAECF0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-base text-[#1D2939]">
                    Pesanan Masuk dari Pelanggan ({consumerOrders.length})
                  </h3>
                  <Badge className="bg-blue-50 text-[#0037B8] border-blue-200 text-[10px] font-bold">
                    PDS & Publik
                  </Badge>
                </div>
                <p className="text-xs text-slate-500">
                  Daftar pesanan WhatsApp dari warga sekitar pangkalan. Klik &ldquo;Selesaikan Pesanan&rdquo; untuk konfirmasi transaksi dan memotong stok gas secara otomatis.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={loadConsumerOrders}
                disabled={loadingOrders}
                className="text-xs font-bold rounded-xl h-8 gap-1.5 w-fit text-slate-700"
              >
                <RiRefreshLine className={`size-3.5 ${loadingOrders ? "animate-spin" : ""}`} />
                Muat Ulang
              </Button>
            </div>

            <div className="w-full min-w-0 max-w-full overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-[#F9FAFB]">
                    <TableHead className="font-bold text-slate-500 text-xs uppercase">
                      Waktu Pesanan
                    </TableHead>
                    <TableHead className="font-bold text-slate-500 text-xs uppercase">
                      Konsumen & Alamat Antar
                    </TableHead>
                    <TableHead className="font-bold text-slate-500 text-xs uppercase">
                      Produk & Total
                    </TableHead>
                    <TableHead className="font-bold text-slate-500 text-xs uppercase">
                      Pembayaran
                    </TableHead>
                    <TableHead className="font-bold text-slate-500 text-xs uppercase">
                      Status Pesanan
                    </TableHead>
                    <TableHead className="font-bold text-slate-500 text-xs uppercase text-right">
                      Aksi & Chat Pengantaran
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {consumerOrders.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-xs text-slate-400">
                        Belum ada pesanan baru dari warga sekitar.
                      </TableCell>
                    </TableRow>
                  ) : (
                    consumerOrders.map((ord) => {
                      const isPending = ord.status === "Inquiry";
                      const isFinished = ord.status === "Selesai";
                      const isCancelled = ord.status === "Dibatalkan";
                      const phoneClean = (ord.no_hp_konsumen || "").replace(/\D/g, "").replace(/^0/, "62");
                      const waChatUrl = phoneClean
                        ? `https://wa.me/${phoneClean}?text=${encodeURIComponent(
                            `Halo Kak ${ord.nama_konsumen || "Konsumen"}, kami dari ${outlet?.nama_outlet || "Pangkalan Bright Gas"} mengonfirmasi pesanan ${ord.nama_produk} sejumlah ${ord.jumlah} tabung. Pesanan sedang disiapkan untuk pengantaran ke: ${ord.alamat_antar || "alamat Anda"}. Mohon ditunggu ya kak!`
                          )}`
                        : null;

                      return (
                        <TableRow key={ord.id} className="text-xs">
                          <TableCell className="font-mono text-slate-600 whitespace-nowrap">
                            {new Date(ord.created_at).toLocaleString("id-ID", {
                              dateStyle: "short",
                              timeStyle: "short",
                            })}
                          </TableCell>
                          <TableCell>
                            <div className="font-bold text-[#1D2939]">
                              {ord.nama_konsumen || "Inquiry Publik"}
                            </div>
                            {ord.no_hp_konsumen && (
                              <div className="text-[11px] font-mono text-slate-500">
                                {ord.no_hp_konsumen}
                              </div>
                            )}
                            <div className="text-[11px] text-slate-600 line-clamp-1 max-w-[200px]">
                              {ord.alamat_antar || ord.cleanCatatan || "-"}
                            </div>
                          </TableCell>
                          <TableCell>
                            <span className="font-bold text-[#1D2939]">{ord.nama_produk}</span>
                            <span className="ml-1.5 font-bold font-mono text-[#0037B8]">
                              × {ord.jumlah} Tabung
                            </span>
                            {ord.keterangan_tukar ? (
                              <div className="mt-0.5">
                                <Badge variant="secondary" className="bg-blue-50 text-blue-700 border-blue-200 text-[10px] font-semibold">
                                  {ord.keterangan_tukar}
                                </Badge>
                              </div>
                            ) : null}
                            {ord.total_bayar ? (
                              <div className="text-[11px] font-mono font-bold text-emerald-700 mt-0.5">
                                Total: Rp {ord.total_bayar.toLocaleString("id-ID")}
                              </div>
                            ) : null}
                          </TableCell>
                          <TableCell>
                            {ord.metode_pembayaran === "TRANSFER" ? (
                              <div className="space-y-1">
                                <Badge className="bg-indigo-50 text-indigo-700 border-indigo-200 text-[10px] font-bold">
                                  Transfer Bank
                                </Badge>
                                {ord.bukti_transfer_url &&
                                  (ord.bukti_transfer_url.startsWith("data:image/jpeg;base64,") ||
                                    ord.bukti_transfer_url.startsWith("data:image/png;base64,") ||
                                    ord.bukti_transfer_url.startsWith("data:image/jpg;base64,") ||
                                    ord.bukti_transfer_url.startsWith("https://")) && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setImageLoadError(false);
                                      setSelectedProofOrder(ord);
                                    }}
                                    className="inline-flex items-center gap-1 text-[10px] text-[#0037B8] hover:text-[#00247D] font-bold hover:underline cursor-pointer pt-0.5"
                                  >
                                    <RiEyeLine className="size-3" />
                                    <span>Lihat Bukti Bayar</span>
                                  </button>
                                )}
                              </div>
                            ) : (
                              <Badge className="bg-amber-50 text-amber-700 border-amber-200 text-[10px] font-bold">
                                Bayar Tunai (COD)
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell>
                            {isFinished && (
                              <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] font-bold">
                                Selesai (Stok Berkurang Otomatis)
                              </Badge>
                            )}
                            {isPending && (
                              <Badge className="bg-blue-50 text-[#0037B8] border-blue-200 text-[10px] font-bold">
                                Pesanan Baru (Perlu Konfirmasi)
                              </Badge>
                            )}
                            {isCancelled && (
                              <Badge className="bg-slate-100 text-slate-500 border-slate-200 text-[10px] font-bold">
                                Dibatalkan
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1.5 flex-wrap">
                              {/* ITEM 6: FITUR CHAT LINK WHATSAPP MANUAL UTK OUTLET CONFIRM PROSES PENGANTARAN */}
                              {waChatUrl && (
                                <a
                                  href={waChatUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 h-7 px-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold rounded-lg transition"
                                  title="Chat WA Konsumen untuk Konfirmasi Pengantaran"
                                >
                                  <RiWhatsappLine className="size-3.5" />
                                  <span>Chat WA Antar</span>
                                </a>
                              )}
                              {isPending && (
                                <>
                                  <Button
                                    type="button"
                                    size="sm"
                                    disabled={reconcilingOrderId === ord.id}
                                    onClick={() => handleCompleteOrder(ord)}
                                    className="h-7 px-2.5 bg-[#0037B8] hover:bg-[#00247D] text-white text-[11px] font-bold rounded-lg gap-1"
                                  >
                                    <RiCheckLine className="size-3" />
                                    {reconcilingOrderId === ord.id ? "Memproses..." : "Selesaikan"}
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    disabled={reconcilingOrderId === ord.id}
                                    onClick={() => handleCancelOrder(ord)}
                                    className="h-7 px-2 text-[11px] font-bold rounded-lg text-slate-600 hover:bg-slate-50 border-slate-200"
                                  >
                                    Batal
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
          </div>
        </div>
      </div>
      )}

      {/* MENU 2: SMART DAILY CLOSING & REKAP PENJUALAN OUTLET */}
      {currentNav === "excel-notes" && (
        <div className="space-y-4">
          {/* 1. IDENTITY BANNER */}
          <div className="rounded-xl bg-[#EAF6ED] border border-[#CBE6D2] px-4 py-3.5 flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3">
              <div className="size-8 rounded-lg bg-white/80 border border-[#CBE6D2] flex items-center justify-center text-[#1F6F43] shrink-0">
                <RiStore2Line className="size-4.5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs sm:text-[13px] font-extrabold text-[#163A24] tracking-tight truncate">
                  {outlet.nama_outlet.toUpperCase()} ({outlet.id_registrasi})
                </div>
                <div className="text-[11px] sm:text-xs text-[#2E5A3E] truncate">
                  Penanggung Jawab: {outlet.nama_penanggungjawab} ({outlet.nama_agen} — Kec. {outlet.kecamatan})
                </div>
              </div>
            </div>
            <Badge className="bg-white/90 text-[#1F6F43] border-[#CBE6D2] text-[10px] font-bold">
              Smart Daily Closing
            </Badge>
          </div>

          {/* 2. DATE & WALKIN SETTINGS CARD */}
          <div className="bg-white rounded-xl border border-[#EAECF0] shadow-2xs p-4 sm:p-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-700 whitespace-nowrap">
                Tanggal Tutup Buku:
              </span>
              <input
                type="date"
                value={closingDate}
                onChange={(e) => setClosingDate(e.target.value)}
                className="h-9 px-3 rounded-lg border border-[#D0D5DD] bg-white text-xs font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-600"
              />
            </div>
            <div className="flex items-center gap-2 flex-1 sm:max-w-md">
              <span className="text-xs font-medium text-slate-500 whitespace-nowrap">
                Catatan Pembeli:
              </span>
              <Input
                value={physicalBuyerNote}
                onChange={(e) => setPhysicalBuyerNote(e.target.value)}
                placeholder="Warga sekitar / warung / pembeli langsung"
                className="h-9 text-xs"
              />
            </div>
          </div>

          {/* 3. CARD 1: AUTOMATED WEBSITE CONSUMER ORDERS (Website Channel) */}
          <div className="bg-white rounded-xl border border-blue-200 shadow-2xs p-5 space-y-3">
            <div className="flex items-center justify-between gap-2 border-b border-blue-100 pb-3 flex-wrap">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-blue-50 text-blue-700">
                  <RiGasStationLine className="size-4.5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-[#1D2939]">
                    1. Pesanan Konsumen Website Hari Berjalan
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Otomatis dihitung dari pesanan online warga yang masuk ke pangkalan Anda pada tanggal {closingDate}.
                  </p>
                </div>
              </div>
              <Badge className="bg-blue-50 text-blue-800 border-blue-200 text-[10px] font-bold">
                Tersinkronisasi Otomatis
              </Badge>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
              {[
                { pid: 1, name: "Bright Gas 5.5 kg", unit: "Tabung" },
                { pid: 2, name: "Bright Gas 12 kg", unit: "Tabung" },
                { pid: 3, name: "Bright Gas Can 220 gr", unit: "Pcs" },
                { pid: 4, name: "Elpiji 50 kg", unit: "Tabung" },
              ].map((p) => {
                const item = webSalesSummary.perProduct[p.pid];
                return (
                  <div key={p.pid} className="p-3 rounded-lg bg-blue-50/50 border border-blue-100 flex flex-col justify-between">
                    <span className="text-[11px] font-semibold text-slate-600 truncate">{p.name}</span>
                    <div className="mt-1 flex items-baseline gap-1">
                      <span className="text-lg font-black text-blue-900">{item?.qty || 0}</span>
                      <span className="text-[10px] font-medium text-slate-500">{p.unit}</span>
                    </div>
                    <span className="text-[10px] text-blue-700 font-mono mt-1">
                      Rp {(item?.revenue || 0).toLocaleString("id-ID")}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-1 text-xs text-slate-600 bg-slate-50 px-3.5 py-2 rounded-lg flex-wrap gap-2">
              <span>Total Pesanan Masuk: <strong>{webSalesSummary.orderCount} pesanan</strong> ({webSalesSummary.totalQty} total tabung/pcs)</span>
              <div className="flex items-center gap-3">
                {webSalesSummary.totalDeliveryFee > 0 && (
                  <span className="text-[11px] text-slate-500 font-medium">
                    Ongkir Kurir: <strong className="text-slate-700 font-mono">Rp {webSalesSummary.totalDeliveryFee.toLocaleString("id-ID")}</strong>
                  </span>
                )}
                <span className="font-bold text-blue-900 font-mono">Total Omzet Web: Rp {webSalesSummary.totalRev.toLocaleString("id-ID")}</span>
              </div>
            </div>
          </div>

          {/* 4. CARD 2: PHYSICAL STORE DIRECT SALES (Walk-in Stepper) */}
          <div className="bg-white rounded-xl border border-emerald-200 shadow-2xs p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-emerald-100 pb-3 flex-wrap">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700">
                  <RiStore2Line className="size-4.5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-[#1D2939]">
                    2. Penjualan Toko Fisik / Walk-in Customer
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Gunakan tombol stepper [ - ] dan [ + ] untuk mencatat tabung yang dibeli langsung oleh warga di pangkalan hari ini.
                  </p>
                </div>
              </div>
              <Badge className="bg-emerald-50 text-emerald-800 border-emerald-200 text-[10px] font-bold">
                Input Stepper Harian
              </Badge>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {[
                { pid: 1, name: "Bright Gas 5.5 kg" },
                { pid: 2, name: "Bright Gas 12 kg" },
                { pid: 3, name: "Bright Gas Canister 220 gr" },
                { pid: 4, name: "Elpiji Non-Subsidi 50 kg" },
              ].map((p) => {
                const price = getProductSellingPrice(p.name);
                const currentQty = physicalSalesQty[p.pid] || 0;
                const invRow = (outlet.inventory || []).find((i) => i.product_id === p.pid);
                const readyStock = invRow?.stock_ready || 0;
                const subtotal = currentQty * price;

                return (
                  <div
                    key={p.pid}
                    className="p-4 rounded-xl border border-[#EAECF0] bg-white hover:border-emerald-500 transition space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="font-bold text-xs text-[#1D2939]">{p.name}</h4>
                        <span className="text-[11px] font-mono font-bold text-emerald-700">
                          Rp {price.toLocaleString("id-ID")} / tabung
                        </span>
                      </div>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-medium">
                        Stok Siap: {readyStock}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-1">
                      {/* Stepper Controls */}
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleStepQty(p.pid, -1)}
                          disabled={currentQty <= 0}
                          className="size-8 rounded-lg border border-slate-300 bg-slate-100 hover:bg-slate-200 text-slate-800 font-black text-sm flex items-center justify-center transition disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                        >
                          -
                        </button>
                        <input
                          type="number"
                          min={0}
                          value={currentQty}
                          onChange={(e) => handleSetQty(p.pid, parseInt(e.target.value) || 0)}
                          className="w-16 h-8 text-center text-xs font-black rounded-lg border border-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-600"
                        />
                        <button
                          type="button"
                          onClick={() => handleStepQty(p.pid, 1)}
                          className="size-8 rounded-lg border border-emerald-600 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm flex items-center justify-center transition shadow-2xs cursor-pointer"
                        >
                          +
                        </button>
                      </div>

                      <div className="text-right">
                        <span className="block text-[10px] text-slate-400">Subtotal</span>
                        <span className="text-xs font-black font-mono text-[#1D2939]">
                          Rp {subtotal.toLocaleString("id-ID")}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 5. CARD 3: COMBINED DAILY CLOSING SUMMARY & ACTIONS */}
          <div className="bg-[#18181B] text-white rounded-xl shadow-xs p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <span className="text-[11px] uppercase font-bold text-slate-400 tracking-wider">
                  Total Akumulasi Harian ({closingDate})
                </span>
                <div className="text-2xl sm:text-3xl font-black text-white mt-0.5">
                  Rp {grandTotalRev.toLocaleString("id-ID")}
                </div>
                <p className="text-xs text-slate-300 mt-1">
                  Total {grandTotalQty} tabung terjual ({webSalesSummary.totalQty} via Website + {physicalSummary.totalQty} via Toko Fisik).
                </p>
              </div>

              <div className="flex flex-col gap-2 w-full sm:w-auto">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={closingSyncStock}
                    onChange={(e) => setClosingSyncStock(e.target.checked)}
                    className="rounded border-slate-600 bg-slate-800 text-emerald-500 focus:ring-0"
                  />
                  <span>Otomatis kurangi stok gas siap jual & catat tabung kosong kembali</span>
                </label>

                <Button
                  type="button"
                  disabled={savingClosing || (physicalSummary.totalQty === 0 && webSalesSummary.totalQty === 0)}
                  onClick={handleSaveDailyClosing}
                  className="w-full sm:w-auto h-10 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-md transition gap-2 disabled:opacity-40 cursor-pointer"
                >
                  <RiCheckLine className="size-4" />
                  {savingClosing ? "Menyimpan Tutup Buku..." : "Simpan Penjualan Harian & Tutup Buku"}
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs text-slate-300 pt-1">
              <div>
                <span className="text-slate-400 block text-[10px]">Penjualan Fisik:</span>
                <span className="font-bold">{physicalSummary.totalQty} Tabung</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">Omzet Fisik:</span>
                <span className="font-bold">Rp {physicalSummary.totalRev.toLocaleString("id-ID")}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">Pesanan Online:</span>
                <span className="font-bold">{webSalesSummary.orderCount} Pesanan</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">Omzet Online:</span>
                <span className="font-bold">Rp {webSalesSummary.totalRev.toLocaleString("id-ID")}</span>
              </div>
            </div>
          </div>


          {/* 7. SAVED SALES REPORT DATA TABLE & EXPORT */}
          <div className="bg-white rounded-xl border border-[#EAECF0] shadow-2xs p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EAECF0] pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-sm text-[#1D2939]">
                    Catatan Penjualan Tersimpan — {outlet.nama_outlet}
                  </h3>
                  <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] font-bold">
                    {excelRows.length} Baris Aktif
                  </Badge>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Rekap catatan penjualan harian pangkalan. Anda juga dapat mengunduh berkas rekap yang sudah terisi.
                </p>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowManualEntry(!showManualEntry)}
                  className="h-9 text-xs font-bold rounded-lg gap-1.5 border-[#EAECF0]"
                >
                  <RiAddLine className="size-4" />
                  {showManualEntry
                    ? "Tutup Input Manual"
                    : "Tambah Baris Manual"}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => exportOutletExcelNotes(outlet, excelRows)}
                  className="h-9 bg-[#18181B] hover:bg-slate-800 text-white text-xs font-bold rounded-lg gap-1.5"
                >
                  <RiDownload2Line className="size-4" />
                  Unduh Rekap Penjualan (.xlsx)
                </Button>
              </div>
            </div>

            {showManualEntry && (
              <form
                onSubmit={handleAddExcelRow}
                className="p-4 rounded-xl bg-slate-50/80 border border-[#EAECF0] space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#1D2939]">
                    + Tambah Baris Catatan Penjualan Manual
                  </span>
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={exSyncStock}
                      onChange={(e) => setExSyncStock(e.target.checked)}
                      className="rounded border-slate-300"
                    />
                    <span>Otomatis kurangi stok gas siap jual</span>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2.5">
                  <div className="space-y-1">
                    <Label className="text-[11px] font-bold text-slate-600">
                      Tanggal
                    </Label>
                    <DatePicker
                      value={exTanggal}
                      onChange={(val) => setExTanggal(val)}
                      className="h-9 text-xs bg-white rounded-lg"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px] font-bold text-slate-600">
                      Nama Pembeli / Pelanggan
                    </Label>
                    <Input
                      required
                      value={exPembeli}
                      onChange={(e) => setExPembeli(e.target.value)}
                      placeholder="Cth: Ibu Rina / Warung..."
                      className="h-9 text-xs bg-white rounded-lg"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px] font-bold text-slate-600">
                      Varian Produk
                    </Label>
                    <Select
                      value={exProduk}
                      onValueChange={(v: any) => v && setExProduk(v)}
                    >
                      <SelectTrigger className="h-9 text-xs bg-white rounded-lg">
                        <SelectValue>{exProduk}</SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Bright Gas 5.5 kg">
                          Bright Gas 5.5 kg
                        </SelectItem>
                        <SelectItem value="Bright Gas 12 kg">
                          Bright Gas 12 kg
                        </SelectItem>
                        <SelectItem value="Bright Gas Canister 220 gr">
                          Bright Gas Canister 220 gr
                        </SelectItem>
                        <SelectItem value="Elpiji Non-Subsidi 50 kg">
                          Elpiji Non-Subsidi 50 kg
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px] font-bold text-slate-600">
                      Jumlah Tabung
                    </Label>
                    <Input
                      type="number"
                      min={1}
                      value={exQty}
                      onChange={(e) =>
                        setExQty(Math.max(1, Number(e.target.value) || 1))
                      }
                      className="h-9 text-xs font-bold bg-white rounded-lg"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px] font-bold text-slate-600">
                      Harga Jual (Rp)
                    </Label>
                    <Input
                      type="number"
                      min={0}
                      step={500}
                      value={exHargaJual}
                      onChange={(e) =>
                        setExHargaJual(Math.max(0, Number(e.target.value) || 0))
                      }
                      className="h-9 text-xs font-mono font-bold bg-white rounded-lg"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px] font-bold text-slate-600">
                      Metode Bayar
                    </Label>
                    <Select
                      value={exMetode}
                      onValueChange={(v: any) => v && setExMetode(v)}
                    >
                      <SelectTrigger className="h-9 text-xs bg-white rounded-lg">
                        <SelectValue>{exMetode}</SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Tunai">Tunai</SelectItem>
                        <SelectItem value="Transfer / QRIS">
                          Transfer / QRIS
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px] font-bold text-slate-600">
                      Keterangan
                    </Label>
                    <div className="flex items-center gap-1.5">
                      <Input
                        value={exKeterangan}
                        onChange={(e) => setExKeterangan(e.target.value)}
                        placeholder="Ambil di pangkalan / PDS"
                        className="h-9 text-xs bg-white rounded-lg"
                      />
                      <Button
                        type="submit"
                        size="sm"
                        className="h-9 px-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shrink-0"
                      >
                        <RiAddLine className="size-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              </form>
            )}

            <div className="rounded-xl border border-[#EAECF0] overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-[#F9FAFB]">
                    <TableHead className="font-bold text-slate-500 text-xs uppercase w-10">
                      No
                    </TableHead>
                    <TableHead className="font-bold text-slate-500 text-xs uppercase">
                      Tanggal
                    </TableHead>
                    <TableHead className="font-bold text-slate-500 text-xs uppercase">
                      Nama Pembeli / Pelanggan
                    </TableHead>
                    <TableHead className="font-bold text-slate-500 text-xs uppercase">
                      Varian Produk
                    </TableHead>
                    <TableHead className="font-bold text-slate-500 text-xs uppercase">
                      Jumlah
                    </TableHead>
                    <TableHead className="font-bold text-slate-500 text-xs uppercase">
                      Harga Jual Satuan
                    </TableHead>
                    <TableHead className="font-bold text-slate-500 text-xs uppercase">
                      Total (Rp)
                    </TableHead>
                    <TableHead className="font-bold text-slate-500 text-xs uppercase">
                      Keterangan / Sumber
                    </TableHead>
                    <TableHead className="font-bold text-slate-500 text-xs uppercase text-right">
                      Aksi
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {excelRows.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={9}
                        className="text-center py-8 text-xs text-slate-400"
                      >
                        Belum ada catatan penjualan untuk pangkalan ini. Unduh
                        template di atas, masukkan catatan penjualan Anda, lalu
                        klik Pratinjau &amp; Simpan Catatan.
                      </TableCell>
                    </TableRow>
                  ) : (
                    excelRows.map((row, idx) => (
                      <TableRow key={row.id} className="text-xs">
                        <TableCell className="font-mono text-slate-400">
                          {idx + 1}
                        </TableCell>
                        <TableCell className="font-mono text-slate-600">
                          {row.tanggal}
                        </TableCell>
                        <TableCell className="font-bold text-[#1D2939]">
                          {row.nama_pelanggan}
                        </TableCell>
                        <TableCell className="text-slate-700">
                          {row.nama_produk}
                        </TableCell>
                        <TableCell className="font-mono font-bold text-[#0037B8]">
                          {row.jumlah} Tbg
                        </TableCell>
                        <TableCell className="font-mono text-slate-600">
                          Rp {row.harga_jual.toLocaleString("id-ID")}
                        </TableCell>
                        <TableCell className="font-mono font-bold text-emerald-700">
                          Rp {row.total_harga.toLocaleString("id-ID")}
                        </TableCell>
                        <TableCell className="text-slate-500 max-w-[220px] truncate">
                          {row.keterangan}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingExcelRow(row);
                                setEditExTanggal(row.tanggal);
                                setEditExPembeli(row.nama_pelanggan);
                                setEditExProduk(row.nama_produk);
                                setEditExQty(row.jumlah);
                                setEditExHargaJual(row.harga_jual);
                                const parts = (row.keterangan || "").split(" · ");
                                if (parts.length > 1) {
                                  setEditExMetode(parts[0] || "Tunai");
                                  setEditExKeterangan(parts.slice(1).join(" · "));
                                } else {
                                  setEditExMetode("Tunai");
                                  setEditExKeterangan(row.keterangan || "");
                                }
                              }}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-[#0037B8] hover:bg-blue-50 transition"
                              title="Ubah baris penjualan"
                            >
                              <RiEditLine className="size-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteExcelRow(row.id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
                              title="Hapus baris"
                            >
                              <RiDeleteBinLine className="size-4" />
                            </button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        </div>
      )}

      {/* MENU 3: PROFIL & TITIK PETA PANGKALAN */}
      {currentNav === "profile" && (
        <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xs p-5 sm:p-6 space-y-5">
          <div className="border-b border-[#EAECF0] pb-4">
            <h3 className="font-bold text-base text-[#1D2939]">
              Pengaturan Biodata, Jam Operasional & Titik Koordinat Pangkalan
            </h3>
            <p className="text-xs text-slate-500">
              Informasi ini ditampilkan langsung kepada masyarakat di Peta
              Publik Homepage Gas Delivery.
            </p>
          </div>

          {profileSaved && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800">
              ✓ Biodata dan titik koordinat pangkalan berhasil diperbarui!
            </div>
          )}

          <form
            onSubmit={handleSaveOutletProfile}
            className="grid grid-cols-1 sm:grid-cols-2 gap-4"
          >
            <div className="space-y-1">
              <Label className="text-xs font-bold text-slate-700">
                Nama Pangkalan / Outlet
              </Label>
              <Input
                required
                value={profName}
                onChange={(e) => setProfName(e.target.value)}
                className="h-9.5 text-xs rounded-xl"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-bold text-slate-700">
                Nama Penanggung Jawab (PIC)
              </Label>
              <Input
                required
                value={profPic}
                onChange={(e) => setProfPic(e.target.value)}
                className="h-9.5 text-xs rounded-xl"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-bold text-slate-700">
                Nomor WhatsApp Layanan Pesan Antar
              </Label>
              <PhoneInput
                defaultCountry="ID"
                value={profPhone}
                onChange={(val) => setProfPhone(val)}
                placeholder="812 3456 7890"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-700">
                  Jam Buka
                </Label>
                <Input
                  type="time"
                  value={profOpen}
                  onChange={(e) => setProfOpen(e.target.value)}
                  className="h-9.5 text-xs rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-700">
                  Jam Tutup
                </Label>
                <Input
                  type="time"
                  value={profClose}
                  onChange={(e) => setProfClose(e.target.value)}
                  className="h-9.5 text-xs rounded-xl"
                />
              </div>
            </div>
            <div className="sm:col-span-2">
              <SmartAddressPinPicker
                variant="outlet"
                address={profAddress}
                onAddressChange={setProfAddress}
                kecamatan={profKec}
                onKecamatanChange={setProfKec}
                kelurahan={profKel}
                onKelurahanChange={setProfKel}
                kotaKabupaten={profKota}
                onKotaKabupatenChange={setProfKota}
                kodePos={profKodePos}
                onKodePosChange={setProfKodePos}
                latitude={profLat}
                onLatitudeChange={setProfLat}
                longitude={profLng}
                onLongitudeChange={setProfLng}
              />
            </div>
            <div className="sm:col-span-2 pt-2">
              <Button
                type="submit"
                disabled={savingProfile}
                className="bg-[#18181B] hover:bg-slate-800 text-white text-xs font-bold rounded-xl h-10 px-6"
              >
                {savingProfile
                  ? "Menyimpan Profil..."
                  : "Simpan Biodata & Koordinat Pangkalan"}
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* MENU: PERMINTAAN STOK KE AGEN PEMBINA (Diagram 06, 28-32) */}
      {currentNav === "stock-requests" && (() => {
        const totalRequestedQty = Object.values(reqQuantities).reduce((acc, q) => acc + (Number(q) || 0), 0);
        const validRequestItems = Object.entries(reqQuantities)
          .map(([pid, q]) => ({ product_id: Number(pid), quantity: Number(q) || 0 }))
          .filter((it) => it.quantity > 0);

        const getAgentAvailableStock = (pid: number) => {
          const inv = (parentAgent?.inventory || []).find((i) => Number(i.product_id) === pid);
          return inv ? Number(inv.stock_ready || 0) : null;
        };

        const getOutletCurrentStock = (pid: number) => {
          const inv = (outlet.inventory || []).find((i) => Number(i.product_id) === pid);
          return inv ? Number(inv.stock_ready || 0) : 0;
        };

        const hasExceeded = validRequestItems.some((it) => {
          const avail = getAgentAvailableStock(it.product_id);
          return avail !== null && it.quantity > avail;
        });

        return (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xs p-5 sm:p-6 space-y-5">
            <div className="border-b border-[#EAECF0] pb-4">
              <h3 className="font-bold text-base text-[#1D2939]">
                Pesan Pasokan Gas ke Agen Pembina
              </h3>
              <p className="text-xs text-slate-500">
                Ajukan pesanan pasokan tabung Bright Gas ke Agen Pembina (<strong>{outlet.nama_agen}</strong>).
                Anda dapat mengisi jumlah tabung untuk setiap varian produk sesuai kebutuhan toko.
              </p>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!outlet.outlet_id) return;

                if (totalRequestedQty <= 0) {
                  toast.error(
                    "Jumlah Pesanan Kosong",
                    "Silakan isi jumlah tabung minimal 1 tabung pada salah satu varian produk."
                  );
                  return;
                }

                for (const it of validRequestItems) {
                  const avail = getAgentAvailableStock(it.product_id);
                  if (avail !== null && it.quantity > avail) {
                    toast.error(
                      "Jumlah Melebihi Stok Agen",
                      `Stok ${PRODUCT_LABEL_BY_ID[it.product_id] || "produk"} di agen hanya tersedia ${avail} tabung. Anda memesan ${it.quantity} tabung.`
                    );
                    return;
                  }
                }

                setSubmittingRestock(true);
                const res = await createRestockTicketInDb({
                  senderOutlet: outlet,
                  parentAgent,
                  items: validRequestItems,
                  priority: reqPriority,
                  notes: reqNotes.trim() || undefined,
                });
                if (res.success) {
                  toast.success(
                    "Pesanan Pasokan Berhasil Dikirim!",
                    `Pesanan sebanyak total ${totalRequestedQty} tabung (${validRequestItems.map((it) => `${it.quantity} ${PRODUCT_LABEL_BY_ID[it.product_id]}`).join(", ")}) berhasil dikirim ke Agen ${outlet.nama_agen}.`
                  );
                  setReqQuantities({ 1: 0, 2: 0, 3: 0, 4: 0 });
                  setReqNotes("");
                  await onRefresh();
                } else {
                  toast.error(
                    "Gagal Mengirim Pesanan",
                    res.error || "Terjadi kesalahan saat membuat tiket pesanan."
                  );
                }
                setSubmittingRestock(false);
              }}
              className="space-y-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-xs font-bold text-slate-800">
                      Jumlah Tabung Dipesan per Varian Produk
                    </Label>
                    <p className="text-[11px] text-slate-500">
                      Isi kuantitas pemesanan untuk masing-masing varian tabung gas yang dibutuhkan.
                    </p>
                  </div>
                  <span className="text-xs font-medium text-slate-500 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200">
                    Total Diminta: <strong className="text-[#0037B8] font-bold font-mono">{totalRequestedQty} Tabung</strong>
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {OUTLET_RESTOCK_VARIANTS.map((prod) => {
                    const agentAvail = getAgentAvailableStock(prod.id);
                    const currentStock = getOutletCurrentStock(prod.id);
                    const qty = reqQuantities[prod.id] || 0;
                    const isZeroStock = agentAvail !== null && agentAvail <= 0;
                    const isExceeded = agentAvail !== null && agentAvail > 0 && qty > agentAvail;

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
                              agentAvail === null
                                ? "bg-slate-100 text-slate-600"
                                : agentAvail > 0
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : "bg-amber-50 text-amber-700 border border-amber-200"
                            }`}
                          >
                            {agentAvail === null
                              ? "Stok -"
                              : agentAvail > 0
                              ? `Stok Agen: ${agentAvail} Tbg`
                              : "Stok Agen Habis"}
                          </span>
                        </div>

                        <div className="text-[10px] text-slate-500 mb-2 flex items-center justify-between">
                          <span>Stok Toko Saat Ini:</span>
                          <span className="font-bold text-slate-700 font-mono">{currentStock} Tbg</span>
                        </div>

                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <label className="text-[11px] font-semibold text-slate-600">
                              Jumlah Tabung
                            </label>
                            {isExceeded && (
                              <span className="text-[10px] font-bold text-red-600">
                                Maks {agentAvail}
                              </span>
                            )}
                          </div>
                          <Input
                            type="number"
                            min={0}
                            max={agentAvail !== null && agentAvail > 0 ? agentAvail : undefined}
                            disabled={isZeroStock}
                            value={isZeroStock ? 0 : qty || ""}
                            onChange={(e) => {
                              const val = Math.max(0, parseInt(e.target.value, 10) || 0);
                              setReqQuantities((prev) => ({
                                ...prev,
                                [prod.id]: val,
                              }));
                            }}
                            placeholder={isZeroStock ? "Stok habis" : "0"}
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

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
                <div className="space-y-1">
                  <Label className="text-xs font-bold text-slate-700">
                    Tingkat Prioritas Kebutuhan
                  </Label>
                  <Select
                    value={reqPriority}
                    onValueChange={(v) => setReqPriority(v as any)}
                  >
                    <SelectTrigger className="w-full h-9.5 text-xs rounded-xl bg-white">
                      <SelectValue>
                        {reqPriority === "Urgent_Safety" ? "Mendesak (Stok Kritis)" : "Normal (Reguler)"}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Normal">Normal (Reguler)</SelectItem>
                      <SelectItem value="Urgent_Safety">Mendesak (Stok Kritis)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1 sm:col-span-2">
                  <Label className="text-xs font-bold text-slate-700">
                    Catatan Kebutuhan / Keterangan untuk Agen
                  </Label>
                  <Input
                    value={reqNotes}
                    onChange={(e) => setReqNotes(e.target.value)}
                    placeholder="Contoh: Stok di pangkalan menipis menjelang akhir pekan, mohon prioritas pengiriman."
                    className="h-9.5 text-xs rounded-xl"
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                <div className="text-xs text-slate-500">
                  {totalRequestedQty > 0 ? (
                    <span>
                      Rincian Pesanan:{" "}
                      <strong className="text-slate-800">
                        {validRequestItems.map((it) => `${it.quantity} Tbg ${PRODUCT_LABEL_BY_ID[it.product_id]}`).join(" · ")}
                      </strong>
                    </span>
                  ) : (
                    <span>Tentukan minimal 1 varian tabung yang ingin dipesan ke agen.</span>
                  )}
                </div>
                <Button
                  type="submit"
                  disabled={submittingRestock || totalRequestedQty === 0 || hasExceeded}
                  className="bg-[#18181B] hover:bg-slate-800 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs font-bold rounded-xl h-10 px-5 gap-2 w-full sm:w-auto"
                >
                  <RiTruckLine className="size-4" />
                  {submittingRestock
                    ? "Mengirim Pesanan..."
                    : totalRequestedQty === 0
                    ? "Masukkan Jumlah Tabung Minimal 1 Varian"
                    : `Kirim Pesanan Pasokan (${totalRequestedQty} Tabung) ke Agen`}
                </Button>
              </div>
            </form>
          </div>

          {/* History of Restock Requests */}
          <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xs overflow-hidden">
            <div className="p-5 border-b border-[#EAECF0]">
              <h3 className="font-bold text-base text-[#1D2939]">
                Riwayat Pesanan Pasokan Gas ke Agen ({myRestockTickets.length} Pesanan)
              </h3>
            </div>
            <Table>
              <TableHeader>
                <TableRow className="bg-[#F9FAFB]">
                  <TableHead className="font-bold text-slate-500 text-xs uppercase">No Pesanan</TableHead>
                  <TableHead className="font-bold text-slate-500 text-xs uppercase">Tanggal Pengajuan</TableHead>
                  <TableHead className="font-bold text-slate-500 text-xs uppercase">Agen Tujuan</TableHead>
                  <TableHead className="font-bold text-slate-500 text-xs uppercase">Varian & Jumlah</TableHead>
                  <TableHead className="font-bold text-slate-500 text-xs uppercase">Prioritas</TableHead>
                  <TableHead className="font-bold text-slate-500 text-xs uppercase">Status Pesanan</TableHead>
                  <TableHead className="font-bold text-slate-500 text-xs uppercase">Tanggapan Agen</TableHead>
                  <TableHead className="font-bold text-slate-500 text-xs uppercase text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {myRestockTickets.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-xs text-slate-400">
                      Belum ada pesanan pasokan gas yang diajukan oleh pangkalan ini.
                    </TableCell>
                  </TableRow>
                ) : (
                  myRestockTickets.map((t) => (
                    <TableRow key={t.id} className="text-xs">
                      <TableCell className="font-mono text-slate-500">{t.nomor_tiket}</TableCell>
                      <TableCell className="text-slate-600">
                        {new Date(t.created_at).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </TableCell>
                      <TableCell className="font-bold text-[#1D2939]">{t.recipient_name || outlet.nama_agen}</TableCell>
                      <TableCell>
                        {(!t.items || t.items.length <= 1) ? (
                          <>
                            <span className="font-bold text-slate-800">{t.items?.[0]?.nama_produk || "Bright Gas"}</span>{" "}
                            <span className="font-mono font-bold text-[#0037B8]">({t.items?.[0]?.jumlah_diminta || 0} Tbg)</span>
                          </>
                        ) : (
                          <div>
                            <span className="font-bold text-slate-800">{t.items.length} Varian Produk</span>{" "}
                            <span className="font-mono font-bold text-[#0037B8]">
                              ({t.items.reduce((acc, it) => acc + (Number(it.jumlah_diminta) || 0), 0)} Tbg)
                            </span>
                            <div className="text-[10px] text-slate-500 font-medium line-clamp-1">
                              {t.items.map((it) => `${it.jumlah_diminta} ${it.nama_produk}`).join(", ")}
                            </div>
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        {t.priority === "Urgent_Safety" ? (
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
                            t.status === "Disetujui" || t.status === "Selesai"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : t.status === "Ditolak"
                              ? "bg-red-50 text-red-700 border-red-200"
                              : "bg-blue-50 text-[#0037B8] border-blue-200"
                          }`}
                        >
                          {t.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-slate-500 max-w-[180px] truncate">
                        {t.catatan_tanggapan || "Menunggu konfirmasi agen"}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => setSelectedOutletTicketDetail(t)}
                            className="h-7 px-2 text-slate-700 hover:bg-slate-50 text-[11px] font-bold rounded-md gap-1"
                          >
                            <RiInformationLine className="size-3.5" /> Detail
                          </Button>
                          {(t.status === "Disetujui" || t.status === "Dalam_Pengiriman") && (
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => setTicketToConfirmReceipt(t)}
                              className="h-7 px-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold rounded-md gap-1 shadow-2xs"
                            >
                              <RiCheckboxCircleLine className="size-3.5" /> Konfirmasi Terima Fisik
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      );
    })()}

      {/* DIALOG: DETAIL AGEN PEMBINA INDUK (Diagram 03, 18-20) */}
      <Dialog open={agentDetailOpen} onOpenChange={setAgentDetailOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] font-bold">
                Agen Pembina Resmi
              </Badge>
            </div>
            <DialogTitle className="text-base font-bold text-[#1D2939] pt-1">
              {parentAgent?.nama_agen || outlet.nama_agen}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Informasi lengkap agen distributor induk yang menaungi dan menyuplai pangkalan Anda.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2 text-xs">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-[#EAECF0] space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="text-[11px] text-slate-400 block">Manager / PIC Agen</span>
                  <span className="font-bold text-slate-800">
                    {parentAgent?.nama_manager || "Pengelola Agen"}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-400 block">Kontak Hotline WA</span>
                  <span className="font-bold text-emerald-600">
                    {parentAgent?.no_hp_manager || outlet.no_hp_agen || "0812-2001-1223"}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-200/60">
                <div>
                  <span className="text-[11px] text-slate-400 block">Jam Operasional Gudang</span>
                  <span className="font-bold text-slate-800">
                    {parentAgent?.jam_operasional || "07:00 - 17:00 WIB"}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-400 block">Kapasitas Gudang Induk</span>
                  <span className="font-bold text-[#0037B8]">
                    {(parentAgent?.kapasitas_gudang_tabung || 1500).toLocaleString("id-ID")} Tabung
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <span className="text-[11px] font-bold text-slate-600 block">Alamat Gudang Induk</span>
              <p className="text-slate-700 font-medium">
                {parentAgent?.alamat_lengkap ||
                  `Jl. Distribusi Agen Raya No. 45, Kec. ${outlet.kecamatan}, ${outlet.kota_kabupaten}`}
              </p>
            </div>

            <div className="space-y-1">
              <span className="text-[11px] font-bold text-slate-600 block">Titik Koordinat Gudang</span>
              <p className="font-mono text-slate-600 text-[11px]">
                Latitude: {parentAgent?.latitude ?? -6.9175}, Longitude:{" "}
                {parentAgent?.longitude ?? 107.6191}
              </p>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setAgentDetailOpen(false)}
              className="text-xs font-bold rounded-lg"
            >
              Tutup
            </Button>
            <a
              href={`https://wa.me/${(
                parentAgent?.no_hp_manager ||
                outlet.no_hp_agen ||
                "6281220011223"
              ).replace(/\D/g, "")}?text=${encodeURIComponent(
                `Halo Admin Agen ${outlet.nama_agen}, kami dari pangkalan ${outlet.nama_outlet} (${outlet.id_registrasi}) ingin menanyakan perihal pasokan stok Bright Gas.`
              )}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition"
            >
              <RiWhatsappLine className="size-4" /> Hubungi WhatsApp Agen
            </a>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* DIALOG: UBAH DATA PENJUALAN (Diagram 36) */}
      {editingExcelRow && (
        <Dialog open={!!editingExcelRow} onOpenChange={(open) => !open && setEditingExcelRow(null)}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-base font-bold text-[#1D2939]">
                Ubah Catatan Penjualan
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500">
                Perbarui data pembeli, varian produk, jumlah tabung, dan harga jual transaksi ini.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSaveEditExcelRow} className="space-y-3 py-2">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs font-bold text-slate-700">Tanggal Transaksi</Label>
                  <DatePicker
                    required
                    value={editExTanggal}
                    onChange={(val) => setEditExTanggal(val)}
                    className="h-9 text-xs rounded-xl"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-bold text-slate-700">Metode Pembayaran</Label>
                  <Select value={editExMetode} onValueChange={(v) => v && setEditExMetode(v)}>
                    <SelectTrigger className="h-9 text-xs rounded-xl bg-white">
                      <SelectValue>{editExMetode}</SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Tunai">Tunai</SelectItem>
                      <SelectItem value="Transfer / QRIS">Transfer / QRIS</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-700">Nama Pembeli / Pelanggan</Label>
                <Input
                  required
                  value={editExPembeli}
                  onChange={(e) => setEditExPembeli(e.target.value)}
                  className="h-9 text-xs rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs font-bold text-slate-700">Varian Produk</Label>
                  <Select
                    value={editExProduk}
                    onValueChange={(v) => {
                      if (v) {
                        setEditExProduk(v);
                        setEditExHargaJual(getProductSellingPrice(v as any));
                      }
                    }}
                  >
                    <SelectTrigger className="h-9 text-xs rounded-xl bg-white">
                      <SelectValue>{editExProduk}</SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Bright Gas 5.5 kg">Bright Gas 5.5 kg</SelectItem>
                      <SelectItem value="Bright Gas 12 kg">Bright Gas 12 kg</SelectItem>
                      <SelectItem value="Bright Gas Canister 220 gr">Bright Gas Canister 220 gr</SelectItem>
                      <SelectItem value="Elpiji Non-Subsidi 50 kg">Elpiji Non-Subsidi 50 kg</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-bold text-slate-700">Jumlah Tabung</Label>
                  <Input
                    type="number"
                    min={1}
                    value={editExQty}
                    onChange={(e) => setEditExQty(Math.max(1, Number(e.target.value) || 1))}
                    className="h-9 text-xs font-bold rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs font-bold text-slate-700">Harga Jual Satuan (Rp)</Label>
                  <Input
                    type="number"
                    min={0}
                    value={editExHargaJual}
                    onChange={(e) => setEditExHargaJual(Number(e.target.value) || 0)}
                    className="h-9 text-xs font-mono font-bold rounded-xl"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-bold text-slate-700">Total Harga</Label>
                  <div className="h-9 px-3 rounded-xl bg-slate-50 border border-[#EAECF0] flex items-center font-mono font-bold text-emerald-700 text-xs">
                    Rp {(editExQty * editExHargaJual).toLocaleString("id-ID")}
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-700">Keterangan Tambahan</Label>
                <Input
                  value={editExKeterangan}
                  onChange={(e) => setEditExKeterangan(e.target.value)}
                  placeholder="Ambil di tempat / layanan kurir"
                  className="h-9 text-xs rounded-xl"
                />
              </div>

              <DialogFooter className="gap-2 sm:gap-0 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setEditingExcelRow(null)}
                  className="text-xs font-bold rounded-lg"
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={savingEditRow}
                  className="bg-[#18181B] hover:bg-slate-800 text-white text-xs font-bold rounded-lg"
                >
                  {savingEditRow ? "Menyimpan..." : "Simpan Perubahan"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}

      {/* DIALOG: STATUS & DETAIL PERMINTAAN RESTOCK (Diagram 32) */}
      {selectedOutletTicketDetail && (
        <Dialog open={!!selectedOutletTicketDetail} onOpenChange={(open) => !open && setSelectedOutletTicketDetail(null)}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <div className="flex items-center justify-between">
                <Badge
                  className={`text-[10px] font-bold ${
                    selectedOutletTicketDetail.status === "Disetujui" || selectedOutletTicketDetail.status === "Selesai"
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : selectedOutletTicketDetail.status === "Ditolak"
                      ? "bg-red-50 text-red-700 border-red-200"
                      : "bg-blue-50 text-[#0037B8] border-blue-200"
                  }`}
                >
                  {selectedOutletTicketDetail.status}
                </Badge>
                <span className="font-mono text-xs text-slate-400">{selectedOutletTicketDetail.nomor_tiket}</span>
              </div>
              <DialogTitle className="text-base font-bold text-[#1D2939] pt-1">
                {selectedOutletTicketDetail.judul}
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500">
                Diajukan ke {selectedOutletTicketDetail.recipient_name || outlet.nama_agen} pada{" "}
                {new Date(selectedOutletTicketDetail.created_at).toLocaleString("id-ID", {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3 py-2 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-[#EAECF0] space-y-2">
                <span className="text-[11px] font-bold text-slate-600 block">Rincian Tabung:</span>
                <div className="space-y-1">
                  {(selectedOutletTicketDetail.items || []).map((it) => (
                    <div key={it.product_id} className="flex justify-between items-center p-2 rounded-lg bg-white border border-slate-200">
                      <span className="font-bold text-slate-800">{it.nama_produk}</span>
                      <span className="font-mono font-bold text-[#0037B8]">{it.jumlah_diminta} Tabung</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-[11px] font-bold text-slate-600 block">Catatan Pengajuan Anda</span>
                <p className="text-slate-700 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                  {selectedOutletTicketDetail.catatan_pengirim || "Tidak ada catatan pengirim."}
                </p>
              </div>

              <div className="space-y-1">
                <span className="text-[11px] font-bold text-slate-600 block">Tanggapan Resmi Agen</span>
                <p className="text-slate-700 bg-blue-50/50 p-2.5 rounded-xl border border-blue-100">
                  {selectedOutletTicketDetail.catatan_tanggapan || "Permintaan sedang menunggu peninjauan oleh agen pembina."}
                </p>
              </div>

              {selectedOutletTicketDetail.armada_pengangkut && (
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800">
                  <span className="font-medium">Armada Distribusi:</span>
                  <span className="font-bold">{selectedOutletTicketDetail.armada_pengangkut}</span>
                </div>
              )}
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSelectedOutletTicketDetail(null)}
                className="text-xs font-bold rounded-lg"
              >
                Tutup
              </Button>
              {(selectedOutletTicketDetail.status === "Disetujui" || selectedOutletTicketDetail.status === "Dalam_Pengiriman") && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    const t = selectedOutletTicketDetail;
                    setSelectedOutletTicketDetail(null);
                    setTicketToConfirmReceipt(t);
                  }}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg gap-1 shadow-2xs"
                >
                  <RiCheckboxCircleLine className="size-3.5" /> Konfirmasi Terima Fisik
                </Button>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* ALERT DIALOG: KONFIRMASI TERIMA FISIK TABUNG (Model B Handshake) */}
      <AlertDialog
        open={!!ticketToConfirmReceipt}
        onOpenChange={(open) => !open && setTicketToConfirmReceipt(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base font-bold text-[#1D2939]">
              Konfirmasi Penerimaan Fisik Tabung Gas
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-slate-600">
              Apakah Anda telah menerima secara fisik tabung gas dari Agen{" "}
              <strong>{ticketToConfirmReceipt?.recipient_name || outlet.nama_agen}</strong> untuk tiket{" "}
              <strong>{ticketToConfirmReceipt?.nomor_tiket}</strong>?
              <br />
              <br />
              Rincian pasokan:{" "}
              <strong>
                {ticketToConfirmReceipt?.items?.map((it) => `${it.jumlah_diminta} Tabung ${it.nama_produk}`).join(", ")}
              </strong>
              .
              <br />
              <br />
              Setelah Anda mengonfirmasi penerimaan fisik, saldo stok siap jual di pangkalan Anda akan otomatis bertambah di sistem dan tiket dinyatakan selesai.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="text-xs font-bold rounded-lg">Batal</AlertDialogCancel>
            <AlertDialogAction
              disabled={isConfirmingReceipt}
              onClick={async () => {
                if (!ticketToConfirmReceipt) return;
                setIsConfirmingReceipt(true);
                const res = await updateTicketStatusInDb({
                  ticketId: ticketToConfirmReceipt.id,
                  nextStatus: "Selesai",
                  catatanTanggapan: "Tabung fisik telah diterima lengkap oleh pangkalan. Saldo stok pangkalan resmi bertambah.",
                });
                if (res.success) {
                  toast.success(
                    "Penerimaan Fisik Dikonfirmasi!",
                    "Saldo tabung gas di pangkalan Anda telah bertambah dan siap dijual ke konsumen."
                  );
                  await onRefresh();
                } else {
                  toast.error("Gagal Konfirmasi Tiket", res.error);
                }
                setIsConfirmingReceipt(false);
                setTicketToConfirmReceipt(null);
              }}
              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg"
            >
              {isConfirmingReceipt ? "Memproses..." : "Ya, Tabung Diterima & Tambah Stok"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* DIALOG: PENGATURAN ONGKIR & JANGKAUAN PDS OUTLET */}
      <Dialog open={deliveryModalOpen} onOpenChange={setDeliveryModalOpen}>
        <DialogContent className="w-[calc(100vw-1.5rem)] sm:max-w-lg max-h-[88vh] flex flex-col p-0 overflow-hidden rounded-2xl bg-white border border-slate-200 shadow-2xl">
          <DialogHeader className="p-3.5 sm:p-5 border-b border-slate-100 shrink-0 pr-10 sm:pr-12 bg-white text-left">
            <div className="flex items-start sm:items-center gap-2.5">
              <div className="size-8 sm:size-9 rounded-full bg-blue-100 text-[#0037B8] flex items-center justify-center shrink-0 mt-0.5 sm:mt-0">
                <RiTruckLine className="size-4 sm:size-5" />
              </div>
              <div className="min-w-0 flex-1 pr-1">
                <DialogTitle className="text-sm sm:text-base font-bold text-[#1D2939] leading-snug">
                  Pengaturan Ongkos Kirim (PDS) & Jangkauan
                </DialogTitle>
                <DialogDescription className="text-[11px] sm:text-xs text-slate-500 mt-0.5 leading-tight line-clamp-2">
                  {outlet.nama_outlet} • Radius maks. 5.0 km & kas operasional outlet
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 space-y-3.5 pb-8 sm:pb-6">
            {/* KOTAK INFORMASI HAK PENDAPATAN ONGKIR */}
            <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200/80 text-xs text-slate-700 space-y-1">
              <p className="font-bold text-[#0037B8] flex items-center gap-1.5">
                <RiShieldCheckLine className="size-4 shrink-0" />
                <span>Pendapatan Penuh Milik Pangkalan</span>
              </p>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Biaya ongkir ini masuk 100% ke kas/kantong pribadi pangkalan Anda untuk operasional kurir antar.
                Sistem secara otomatis <strong>mengecualikan ongkir dari laporan penjualan (sales)</strong> ke Agen dan Pertamina.
              </p>
            </div>

            {/* STATUS LAYANAN PDS */}
            <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-slate-50/80 gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-slate-800">Status Layanan Siap Antar (PDS)</p>
                <p className="text-[11px] text-slate-500 leading-tight mt-0.5">
                  Aktifkan agar konsumen di sekitar pangkalan dapat memesan antar.
                </p>
              </div>
              <Switch
                checked={pdsActive}
                onCheckedChange={handleTogglePdsStatus}
                disabled={updatingPdsStatus}
                className="shrink-0"
              />
            </div>

            {/* RADIUS PENGANTARAN (MAKS 5 KM) */}
            <div className="space-y-2 p-3 rounded-xl border border-slate-200 bg-white">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="max_dist_range" className="text-xs font-bold text-slate-800">
                  Radius Jangkauan Antar
                </Label>
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-blue-100 text-[#0037B8] shrink-0 font-mono">
                  {maxDistanceKm.toFixed(1)} km <span className="text-[10px] font-normal text-blue-600">(Maks 5.0 km)</span>
                </span>
              </div>
              <div className="pt-1 px-0.5">
                <input
                  id="max_dist_range"
                  type="range"
                  min="0.5"
                  max="5.0"
                  step="0.5"
                  value={maxDistanceKm}
                  onChange={(e) => setMaxDistanceKm(Number(e.target.value))}
                  className="w-full h-2 accent-[#0037B8] cursor-pointer rounded-lg bg-slate-200"
                />
              </div>
              <div className="flex justify-between text-[10px] text-slate-400 font-mono px-0.5">
                <span>0.5 km</span>
                <span>2.5 km</span>
                <span>5.0 km</span>
              </div>
              <p className="text-[10px] text-slate-500 leading-relaxed">
                Konsumen dengan jarak melebihi {maxDistanceKm.toFixed(1)} km dari titik GPS pangkalan ini tidak dapat checkout pengantaran.
              </p>
            </div>

            {/* GRATIS ONGKIR TOGGLE */}
            <div
              className={cn(
                "flex items-center justify-between p-3 rounded-xl border gap-3 transition-colors",
                freeDelivery
                  ? "border-emerald-200 bg-emerald-50/70"
                  : "border-slate-200 bg-slate-50/80"
              )}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-xs font-bold text-slate-800">Gratis Ongkir ke Konsumen (Rp 0)</p>
                  {freeDelivery && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                      Aktif • Rp 0
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 leading-tight mt-0.5">
                  Aktifkan untuk membebaskan seluruh biaya ongkos kirim (tarif dasar & jarak menjadi Rp 0).
                </p>
              </div>
              <Switch
                checked={freeDelivery}
                onCheckedChange={handleToggleFreeDelivery}
                className="shrink-0"
              />
            </div>

            {/* TARIF ONGKIR */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <Label htmlFor="ongkir_55" className="text-xs font-semibold text-slate-700">
                    Ongkir Bright Gas 5,5 Kg
                  </Label>
                  <span className="text-[10px] text-slate-400 font-mono">Standar: Rp 5.000</span>
                </div>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">Rp</span>
                  <Input
                    id="ongkir_55"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step="any"
                    disabled={freeDelivery}
                    value={ongkir55Input}
                    onChange={(e) => setOngkir55Input(handleSanitizeFeeInput(e.target.value))}
                    className="h-9 pl-9 text-xs rounded-xl font-mono font-bold disabled:bg-slate-100 disabled:text-slate-400"
                    placeholder="0"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <Label htmlFor="ongkir_12" className="text-xs font-semibold text-slate-700">
                    Ongkir Bright Gas 12 Kg
                  </Label>
                  <span className="text-[10px] text-slate-400 font-mono">Standar: Rp 10.000</span>
                </div>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">Rp</span>
                  <Input
                    id="ongkir_12"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step="any"
                    disabled={freeDelivery}
                    value={ongkir12Input}
                    onChange={(e) => setOngkir12Input(handleSanitizeFeeInput(e.target.value))}
                    className="h-9 pl-9 text-xs rounded-xl font-mono font-bold disabled:bg-slate-100 disabled:text-slate-400"
                    placeholder="0"
                  />
                </div>
              </div>
            </div>

            {/* BIAYA TAMBAHAN PER KM */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <Label htmlFor="cost_per_km" className="text-xs font-semibold text-slate-700">
                  Biaya Tambahan Jarak Jauh per KM
                </Label>
                <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                  Opsional
                </span>
              </div>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">Rp</span>
                <Input
                  id="cost_per_km"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step="any"
                  disabled={freeDelivery}
                  value={costPerKmInput}
                  onChange={(e) => setCostPerKmInput(handleSanitizeFeeInput(e.target.value))}
                  className="h-9 pl-9 text-xs rounded-xl font-mono font-bold disabled:bg-slate-100 disabled:text-slate-400"
                  placeholder="0"
                />
              </div>
              <span className="text-[10px] text-slate-400 block leading-tight">
                {freeDelivery
                  ? "Gratis Ongkir sedang aktif — matikan tombol Gratis Ongkir di atas jika ingin mengisi tarif manual (termasuk di bawah Rp 5.000 / Rp 10.000)."
                  : "Dihitung untuk jarak di atas 1 km pertama. Isi 0 jika tarif ongkir pangkalan Anda flat."}
              </span>
            </div>

            {/* CATATAN PENGANTARAN */}
            <div className="space-y-1">
              <Label htmlFor="catatan_pds" className="text-xs font-semibold text-slate-700">
                Catatan Operasional Kurir Pengantar
              </Label>
              <Textarea
                id="catatan_pds"
                rows={2}
                value={catatanPengiriman}
                onChange={(e) => setCatatanPengiriman(e.target.value)}
                placeholder="Misal: Jam pengantaran 08.00 - 16.30 WIB, estimasi waktu antar 30-45 menit."
                className="text-xs rounded-xl resize-none"
              />
            </div>
          </div>

          <DialogFooter className="p-4 sm:p-5 border-t border-slate-200 bg-slate-50/90 shrink-0 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setDeliveryModalOpen(false)}
              className="w-full sm:w-auto text-xs font-semibold rounded-xl h-10 px-5 text-slate-600 border-slate-200 hover:bg-slate-100"
            >
              Batal
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={savingDeliverySettings}
              onClick={handleSaveDeliverySettings}
              className="w-full sm:w-auto bg-[#0037B8] hover:bg-[#00247D] text-white text-xs font-bold rounded-xl h-10 px-5 shadow-xs"
            >
              {savingDeliverySettings ? "Menyimpan..." : "Simpan Pengaturan Pengantaran"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* DIALOG: PENGATURAN TRADE-IN & TABUNG PERDANA OUTLET */}
      <Dialog open={tradeInModalOpen} onOpenChange={setTradeInModalOpen}>
        <DialogContent className="w-[calc(100vw-1.5rem)] sm:max-w-xl max-h-[88vh] flex flex-col p-0 overflow-hidden rounded-2xl bg-white border border-slate-200 shadow-2xl">
          <DialogHeader className="p-3.5 sm:p-5 border-b border-slate-100 shrink-0 pr-10 sm:pr-12 bg-white text-left">
            <div className="flex items-start sm:items-center gap-2.5">
              <div className="size-8 sm:size-9 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center shrink-0 mt-0.5 sm:mt-0">
                <RiExchangeLine className="size-4 sm:size-5" />
              </div>
              <div className="min-w-0 flex-1 pr-1">
                <DialogTitle className="text-sm sm:text-base font-bold text-[#1D2939] leading-snug">
                  Pengaturan Skema Penjualan (Trade-In & Perdana)
                </DialogTitle>
                <DialogDescription className="text-[11px] sm:text-xs text-slate-500 mt-0.5 leading-tight line-clamp-2">
                  {outlet.nama_outlet} • Biaya cangkang, selisih tukar & ketersediaan layanan
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {/* TAB PILIHAN PRODUK */}
          <div className="px-3.5 sm:px-5 pt-2 shrink-0 grid grid-cols-2 border-b border-slate-100 bg-slate-50/50">
            <button
              type="button"
              onClick={() => setTradeInActiveTab(1)}
              className={cn(
                "pb-2.5 text-xs font-bold border-b-2 transition flex items-center justify-center gap-1.5",
                tradeInActiveTab === 1
                  ? "border-purple-600 text-purple-700 bg-white/60"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              )}
            >
              <span>Bright Gas 5,5 Kg</span>
            </button>
            <button
              type="button"
              onClick={() => setTradeInActiveTab(2)}
              className={cn(
                "pb-2.5 text-xs font-bold border-b-2 transition flex items-center justify-center gap-1.5",
                tradeInActiveTab === 2
                  ? "border-purple-600 text-purple-700 bg-white/60"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              )}
            >
              <span>Bright Gas 12 Kg</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 space-y-4 pb-8 sm:pb-6">
            {/* KOTAK INFORMASI */}
            <div className="p-3 rounded-xl bg-purple-50/70 border border-purple-200/80 text-xs text-slate-700 space-y-1">
              <p className="font-bold text-purple-800 flex items-center gap-1.5">
                <RiShieldCheckLine className="size-4 shrink-0" />
                <span>Otonomi Penetapan Tarif & Layanan Pangkalan</span>
              </p>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Pangkalan berhak menyesuaikan biaya cangkang tabung baru, menetapkan selisih penukaran trade-in, serta mengaktifkan atau menonaktifkan opsi jika fisik tabung belum tersedia.
              </p>
            </div>

            {(() => {
              const currentGasPrice = getProductGasPrice(tradeInActiveTab);
              const tradeIn = getPricingItem(tradeInActiveTab, "TRADE_IN");
              const newCyl = getPricingItem(tradeInActiveTab, "NEW_CYLINDER");
              const is55 = tradeInActiveTab === 1;

              return (
                <div className="space-y-4">
                  {/* RINGKASAN HARGA REFILL ACUAN (OTOMATIS DARI TABEL STOK) */}
                  <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/80 flex items-center justify-between gap-3 flex-wrap">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-slate-800">
                          Harga Jual Isi Ulang (Refill)
                        </span>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-mono">
                          Tersinkron Otomatis
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Diambil langsung dari kolom Harga Jual pada tabel stok pangkalan Anda.
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-sm font-extrabold font-mono text-emerald-700">
                        Rp {currentGasPrice.toLocaleString("id-ID")}
                      </span>
                      <span className="block text-[10px] text-slate-400">per tabung isi</span>
                    </div>
                  </div>

                  {/* CARD 1: PROGRAM TRADE-IN (TUKAR TAMBAH) */}
                  <div
                    className={cn(
                      "p-4 rounded-xl border transition space-y-3.5",
                      tradeIn.is_active ? "border-purple-200 bg-white shadow-2xs" : "border-slate-200 bg-slate-50/60 opacity-80"
                    )}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <h4 className="text-xs font-bold text-slate-900">
                          1. Program Trade-In (Tukar Tambah)
                        </h4>
                        <p className="text-[11px] text-slate-500">
                          {is55
                            ? "Konsumen menukar 2 tabung kosong LPG 3 Kg subsidi"
                            : "Konsumen menukar 2 tabung 3 Kg atau 1 tabung 12 Kg biru lama"}
                        </p>
                      </div>
                      <label className="flex items-center gap-2 cursor-pointer select-none shrink-0">
                        <span className={cn("text-xs font-bold", tradeIn.is_active ? "text-purple-700" : "text-slate-400")}>
                          {tradeIn.is_active ? "Layanan Aktif" : "Nonaktif"}
                        </span>
                        <Switch
                          checked={tradeIn.is_active}
                          onCheckedChange={(checked) =>
                            handleUpdateTradeInItem(tradeInActiveTab, "TRADE_IN", { is_active: checked })
                          }
                        />
                      </label>
                    </div>

                    {tradeIn.is_active && (
                      <div className="space-y-3 pt-1 border-t border-slate-100">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <Label className="text-xs font-semibold text-slate-700">
                              Biaya Selisih Penukaran Tabung
                            </Label>
                            <div className="relative">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">Rp</span>
                              <Input
                                type="number"
                                min={0}
                                step={1000}
                                value={tradeIn.biaya_tabung}
                                onChange={(e) =>
                                  handleUpdateTradeInItem(tradeInActiveTab, "TRADE_IN", {
                                    biaya_tabung: Number(e.target.value) || 0,
                                  })
                                }
                                className="h-9 pl-9 text-xs rounded-xl font-mono font-bold"
                                placeholder={is55 ? "0 (Promo Resmi Gratis)" : "65000"}
                              />
                            </div>
                            <span className="text-[10px] text-slate-400">
                              {is55
                                ? "Isi 0 jika mengikuti promo resmi Pertamina (gratis biaya tukar tabung)."
                                : "Standar resmi Pertamina: Rp 65.000."}
                            </span>
                          </div>

                          <div className="space-y-1">
                            <Label className="text-xs font-semibold text-slate-700">
                              Total Tagihan Trade-In ke Konsumen
                            </Label>
                            <div className="h-9 px-3 rounded-xl border border-purple-200 bg-purple-50/50 flex items-center justify-between">
                              <span className="text-[11px] text-slate-500">Refill + Selisih</span>
                              <span className="text-xs font-bold font-mono text-purple-700">
                                Rp {(currentGasPrice + Number(tradeIn.biaya_tabung || 0)).toLocaleString("id-ID")}
                              </span>
                            </div>
                            <span className="text-[10px] text-slate-400">
                              Otomatis: Rp {currentGasPrice.toLocaleString("id-ID")} + Rp {Number(tradeIn.biaya_tabung || 0).toLocaleString("id-ID")}
                            </span>
                          </div>
                        </div>

                        <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/70 text-[11px] text-slate-600 flex items-start gap-2">
                          <RiShieldCheckLine className="size-4 text-purple-600 shrink-0 mt-0.5" />
                          <span>
                            <strong>Ketentuan Tukar Tabung:</strong> Konsumen wajib menyerahkan{" "}
                            {is55
                              ? "2 tabung kosong LPG 3 Kg subsidi dalam kondisi layak pakai."
                              : "2 tabung kosong 3 Kg atau 1 tabung kosong Elpiji 12 Kg lama."}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* CARD 2: BELI TABUNG BARU PERDANA */}
                  <div
                    className={cn(
                      "p-4 rounded-xl border transition space-y-3.5",
                      newCyl.is_active ? "border-blue-200 bg-white shadow-2xs" : "border-slate-200 bg-slate-50/60 opacity-80"
                    )}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <h4 className="text-xs font-bold text-slate-900">
                          2. Beli Tabung Baru Perdana (Tanpa Tukar)
                        </h4>
                        <p className="text-[11px] text-slate-500">
                          Paket tabung baja baru bagi konsumen yang belum memiliki tabung kosong
                        </p>
                      </div>
                      <label className="flex items-center gap-2 cursor-pointer select-none shrink-0">
                        <span className={cn("text-xs font-bold", newCyl.is_active ? "text-[#0037B8]" : "text-slate-400")}>
                          {newCyl.is_active ? "Sedia Tabung Baru" : "Stok Kosong"}
                        </span>
                        <Switch
                          checked={newCyl.is_active}
                          onCheckedChange={(checked) =>
                            handleUpdateTradeInItem(tradeInActiveTab, "NEW_CYLINDER", { is_active: checked })
                          }
                        />
                      </label>
                    </div>

                    {newCyl.is_active && (
                      <div className="space-y-3 pt-1 border-t border-slate-100">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <Label className="text-xs font-semibold text-slate-700">
                              Biaya Cangkang Baja Baru
                            </Label>
                            <div className="relative">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">Rp</span>
                              <Input
                                type="number"
                                min={0}
                                step={1000}
                                value={newCyl.biaya_tabung}
                                onChange={(e) =>
                                  handleUpdateTradeInItem(tradeInActiveTab, "NEW_CYLINDER", {
                                    biaya_tabung: Number(e.target.value) || 0,
                                  })
                                }
                                className="h-9 pl-9 text-xs rounded-xl font-mono font-bold"
                                placeholder={is55 ? "220000" : "340000"}
                              />
                            </div>
                            <span className="text-[10px] text-slate-400">
                              Harga resmi cangkang tabung baja Pertamina: {is55 ? "Rp 220.000" : "Rp 340.000"}
                            </span>
                          </div>

                          <div className="space-y-1">
                            <Label className="text-xs font-semibold text-slate-700">
                              Total Paket Perdana Lengkap
                            </Label>
                            <div className="h-9 px-3 rounded-xl border border-blue-200 bg-blue-50/50 flex items-center justify-between">
                              <span className="text-[11px] text-slate-500">Refill + Cangkang Baru</span>
                              <span className="text-xs font-bold font-mono text-[#0037B8]">
                                Rp {(currentGasPrice + Number(newCyl.biaya_tabung || 0)).toLocaleString("id-ID")}
                              </span>
                            </div>
                            <span className="text-[10px] text-slate-400">
                              Otomatis: Rp {currentGasPrice.toLocaleString("id-ID")} + Rp {Number(newCyl.biaya_tabung || 0).toLocaleString("id-ID")}
                            </span>
                          </div>
                        </div>

                        <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/70 text-[11px] text-slate-600 flex items-start gap-2">
                          <RiShieldCheckLine className="size-4 text-[#0037B8] shrink-0 mt-0.5" />
                          <span>
                            <strong>Paket Perdana Resmi:</strong> Pembeli mendapatkan 1 unit tabung baja {is55 ? "Bright Gas 5,5 Kg" : "Bright Gas 12 Kg"} baru beserta segel hologram resmi dan isi gas penuh.
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>

          <DialogFooter className="p-4 sm:p-5 border-t border-slate-200 bg-slate-50/90 shrink-0 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setTradeInModalOpen(false)}
              className="w-full sm:w-auto text-xs font-semibold rounded-xl h-10 px-5 text-slate-600 border-slate-200 hover:bg-slate-100"
            >
              Batal
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={savingTradeIn}
              onClick={handleSaveTradeInRules}
              className="w-full sm:w-auto bg-purple-700 hover:bg-purple-800 text-white text-xs font-bold rounded-xl h-10 px-5 shadow-xs"
            >
              {savingTradeIn ? "Menyimpan..." : "Simpan Skema Penjualan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MODAL POP-UP PRATINJAU BUKTI TRANSFER PEMBAYARAN KONSUMEN (REAL-TIME SUPABASE) */}
      <Dialog
        open={!!selectedProofOrder}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedProofOrder(null);
            setImageLoadError(false);
          }
        }}
      >
        <DialogContent className="w-[calc(100vw-1.5rem)] sm:max-w-xl max-h-[90vh] flex flex-col p-0 overflow-hidden rounded-2xl bg-white border border-slate-200 shadow-2xl">
          <DialogHeader className="p-4 sm:p-5 bg-slate-50/90 border-b border-slate-100 flex flex-row items-center justify-between shrink-0 text-left">
            <div>
              <div className="flex items-center gap-2">
                <Badge className="bg-indigo-100 text-indigo-700 border-indigo-200 text-[10px] font-bold">
                  Transfer Bank
                </Badge>
                <span className="text-[11px] font-mono text-slate-500">
                  ID Pesanan #{selectedProofOrder?.id}
                </span>
                {selectedProofOrder?.status === "Selesai" && (
                  <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 text-[10px] font-bold">
                    ✓ Selesai
                  </Badge>
                )}
              </div>
              <DialogTitle className="text-base sm:text-lg font-bold text-slate-900 mt-1 flex items-center gap-2">
                <RiImageLine className="size-5 text-[#0037B8]" />
                <span>Bukti Transfer Pembayaran</span>
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500 mt-0.5">
                Konsumen: <strong className="text-slate-800">{selectedProofOrder?.nama_konsumen || "Warga"}</strong>
                {selectedProofOrder?.no_hp_konsumen ? ` • ${selectedProofOrder.no_hp_konsumen}` : ""}
              </DialogDescription>
            </div>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5">
            {/* Rincian Pesanan Terkait Bukti Transfer */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/90 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div>
                <span className="text-slate-500 text-[11px] block">Produk Dipesan:</span>
                <span className="font-bold text-slate-800">
                  {selectedProofOrder?.nama_produk} (×{selectedProofOrder?.jumlah} Tabung)
                </span>
                {selectedProofOrder?.keterangan_tukar && (
                  <span className="text-[10px] text-blue-700 block mt-0.5">
                    {selectedProofOrder.keterangan_tukar}
                  </span>
                )}
              </div>
              <div>
                <span className="text-slate-500 text-[11px] block">Total Tagihan:</span>
                <span className="font-extrabold font-mono text-[#0037B8] text-base">
                  Rp {selectedProofOrder?.total_bayar?.toLocaleString("id-ID") || "-"}
                </span>
              </div>
              <div>
                <span className="text-slate-500 text-[11px] block">Metode Pengambilan:</span>
                <span className="font-medium text-slate-800">
                  {selectedProofOrder?.metode_pengiriman === "Ambil_Sendiri_Pangkalan" ||
                  selectedProofOrder?.catatan_lokasi?.includes("[PENGAMBILAN:AMBIL_SENDIRI]")
                    ? "🏪 Ambil Sendiri di Pangkalan"
                    : "🚚 Diantar Kurir PDS"}
                </span>
              </div>
              <div>
                <span className="text-slate-500 text-[11px] block">Waktu Pemesanan:</span>
                <span className="font-medium text-slate-700">
                  {selectedProofOrder?.created_at
                    ? new Date(selectedProofOrder.created_at).toLocaleString("id-ID", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })
                    : "-"}
                </span>
              </div>
            </div>

            {/* Container Gambar Bukti Transfer (In-App Preview) */}
            <div className="relative rounded-xl border border-slate-200 bg-slate-900/5 overflow-hidden flex items-center justify-center min-h-[260px] max-h-[50vh] p-2">
              {selectedProofOrder?.bukti_transfer_url && !imageLoadError ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={selectedProofOrder.bukti_transfer_url}
                  alt={`Bukti Transfer ${selectedProofOrder.nama_konsumen || "Konsumen"}`}
                  onError={() => setImageLoadError(true)}
                  className="max-h-[48vh] w-auto max-w-full object-contain mx-auto select-none rounded-lg shadow-xs"
                />
              ) : (
                <div className="text-center p-6 space-y-2">
                  <RiErrorWarningLine className="size-10 text-amber-500 mx-auto" />
                  <p className="text-xs font-bold text-slate-700">
                    Gambar Bukti Transfer Tidak Dapat Dimuat
                  </p>
                  <p className="text-[11px] text-slate-500 max-w-xs mx-auto leading-relaxed">
                    Data foto bukti transfer tidak ditemukan atau format gambar rusak. Silakan konfirmasi pembayaran secara langsung ke konsumen.
                  </p>
                </div>
              )}
            </div>

            {/* Aksi Tambahan: Unduh & Buka Layar Penuh via Blob URL */}
            {selectedProofOrder?.bukti_transfer_url && !imageLoadError && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1">
                <span className="text-[11px] text-slate-500 flex items-center gap-1.5">
                  <RiShieldCheckLine className="size-3.5 text-emerald-600 shrink-0" />
                  <span>Gambar Terverifikasi Aman</span>
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      handleDownloadProof(selectedProofOrder.bukti_transfer_url!, selectedProofOrder.id)
                    }
                    className="h-8 text-[11px] font-semibold gap-1.5 text-slate-700"
                  >
                    <RiDownload2Line className="size-3.5" />
                    <span>Unduh Gambar</span>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleOpenFullImage(selectedProofOrder.bukti_transfer_url!)}
                    className="h-8 text-[11px] font-semibold gap-1.5 text-[#0037B8] border-blue-200 hover:bg-blue-50"
                  >
                    <RiExternalLinkLine className="size-3.5" />
                    <span>Buka Ukuran Penuh</span>
                  </Button>
                </div>
              </div>
            )}
          </div>

          <DialogFooter className="p-4 sm:p-5 bg-slate-50/90 border-t border-slate-200 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2.5 shrink-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => setSelectedProofOrder(null)}
              className="text-xs h-10 rounded-xl w-full sm:w-auto px-5 text-slate-600 border-slate-200 hover:bg-slate-100"
            >
              Tutup
            </Button>
            {selectedProofOrder && selectedProofOrder.status === "Inquiry" && (
              <Button
                type="button"
                disabled={reconcilingOrderId === selectedProofOrder.id}
                onClick={async () => {
                  await handleCompleteOrder(selectedProofOrder);
                  setSelectedProofOrder(null);
                }}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs h-10 rounded-xl px-5 gap-1.5 shadow-xs w-full sm:w-auto"
              >
                <RiCheckLine className="size-3.5" />
                <span>
                  {reconcilingOrderId === selectedProofOrder.id
                    ? "Memproses..."
                    : "Verifikasi & Selesaikan Pesanan ✓"}
                </span>
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
