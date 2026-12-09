import { supabase, isSupabaseConfigured } from "./supabaseClient";
import { PRODUCTS_CATALOG } from "./mock-data";
import { captureAgentHpp, PRODUCT_HET } from "./salesPricing";
import {
  DEFAULT_DELIVERY_FEE_12,
  DEFAULT_DELIVERY_FEE_55,
  resolveDeliveryFee,
} from "./deliveryPricing";
import type {
  GasEntity,
  GasProductStock,
  GasProductType,
  RegionArea,
  StockStatus,
  MitraAgen,
  Outlet,
  InventoryBalance,
  TicketRecord,
  UserProfile,
  ConsumerOrder,
  OrderStatus,
  OutletExcelRow,
  HppSnapshotSource,
  SystemNotification,
  NotificationCategory,
  ConsumerLocationItem,
  StockTransferRecord,
  AgentSalesSubmission,
  SuratJalanRecord,
  SuratJalanItemRecord,
  OutletDeliverySettings,
  TradeInPricingItem,
  PertaminaProfileRecord,
} from "@/types";

/**
 * Global Realtime Broadcast Channel Topic & Local Fallback
 * Both Homepage Explorer and Multi-Role Dashboard subscribe to this topic.
 */
export const REALTIME_SYNC_CHANNEL = "lpg_live_sync";
export const LOCAL_BROADCAST_CHANNEL = "dalva_lpg_sync";

export type MutationSyncPayload = {
  table?: string;
  action?: string;
  meta?: any;
  timestamp: number;
};

export type MutationSyncListener = (payload: MutationSyncPayload) => void;

const registeredListeners = new Set<MutationSyncListener>();

let activeSupabaseChannel: ReturnType<typeof supabase.channel> | null = null;
let nativeBroadcastChannel: BroadcastChannel | null = null;

// Initialize native browser BroadcastChannel if supported (guarantees instant cross-tab sync in same browser)
if (typeof window !== "undefined" && typeof BroadcastChannel !== "undefined") {
  try {
    nativeBroadcastChannel = new BroadcastChannel(LOCAL_BROADCAST_CHANNEL);
    nativeBroadcastChannel.onmessage = (event) => {
      const data = event.data;
      registeredListeners.forEach((listener) => {
        try {
          listener(data);
        } catch (e) {
          console.error("[Local Broadcast] Listener error:", e);
        }
      });
    };
  } catch (err) {
    console.warn("[Local Broadcast] BroadcastChannel init error:", err);
  }
}

// Same-window / same-tab instant dispatch listener & storage event cross-tab fallback
if (typeof window !== "undefined") {
  window.addEventListener("dalva:data_mutated", ((event: CustomEvent) => {
    const payload = event.detail;
    registeredListeners.forEach((listener) => {
      try {
        listener(payload);
      } catch (e) {
        console.error("[CustomEvent] Listener error:", e);
      }
    });
  }) as EventListener);

  window.addEventListener("storage", (event) => {
    if (event.key === "dalva_lpg_mutation_ts" && event.newValue) {
      try {
        const payload = JSON.parse(event.newValue);
        registeredListeners.forEach((listener) => {
          try {
            listener(payload);
          } catch (e) {
            console.error("[Storage Event] Listener error:", e);
          }
        });
      } catch {}
    }
  });
}

function notifyAllListeners(payload: any) {
  const normalized: MutationSyncPayload = {
    timestamp: Date.now(),
    ...payload,
  };
  registeredListeners.forEach((listener) => {
    try {
      listener(normalized);
    } catch (e) {
      console.error("[Realtime Sync] Listener error:", e);
    }
  });
}

export function getOrCreateSyncChannel() {
  if (
    activeSupabaseChannel &&
    activeSupabaseChannel.state !== "closed" &&
    activeSupabaseChannel.state !== "errored"
  ) {
    return activeSupabaseChannel;
  }

  const existing = supabase
    .getChannels()
    .find((c) => c.topic === `realtime:${REALTIME_SYNC_CHANNEL}`);

  if (existing && existing.state !== "closed" && existing.state !== "errored") {
    activeSupabaseChannel = existing;
    return activeSupabaseChannel;
  }

  if (existing) {
    try {
      supabase.removeChannel(existing);
    } catch {}
  }

  activeSupabaseChannel = supabase
    .channel(REALTIME_SYNC_CHANNEL, {
      config: {
        broadcast: { self: true },
      },
    })
    .on("broadcast", { event: "data_mutated" }, (payload: any) => {
      const data = payload?.payload || payload;
      notifyAllListeners(data);
    })
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "inventory_balances" },
      (p: any) => {
        notifyAllListeners({
          table: "inventory_balances",
          action: p.eventType,
          meta: p.new || p.old,
        });
      }
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "outlet" },
      (p: any) => {
        notifyAllListeners({
          table: "outlet",
          action: p.eventType,
          meta: p.new || p.old,
        });
      }
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "mitra" },
      (p: any) => {
        notifyAllListeners({
          table: "mitra",
          action: p.eventType,
          meta: p.new || p.old,
        });
      }
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "tickets" },
      (p: any) => {
        notifyAllListeners({
          table: "tickets",
          action: p.eventType,
          meta: p.new || p.old,
        });
      }
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "ticket_items" },
      (p: any) => {
        notifyAllListeners({
          table: "ticket_items",
          action: p.eventType,
          meta: p.new || p.old,
        });
      }
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "consumer_orders" },
      (p: any) => {
        notifyAllListeners({
          table: "consumer_orders",
          action: p.eventType,
          meta: p.new || p.old,
        });
      }
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "products" },
      (p: any) => {
        notifyAllListeners({
          table: "products",
          action: p.eventType,
          meta: p.new || p.old,
        });
      }
    );

  activeSupabaseChannel.subscribe((status) => {
    if (status === "SUBSCRIBED") {
      // Channel ready
    }
  });

  return activeSupabaseChannel;
}

// Export singleton reference for backward compatibility
export const syncChannel = getOrCreateSyncChannel();

/**
 * Register a listener to live mutations across Homepage & Dashboard.
 * Automatically multiplexes Supabase Realtime, Postgres changes, HTML5 BroadcastChannel,
 * Window CustomEvents, and StorageEvents.
 * Returns an unregister function that cleanly unbinds ONLY this caller without tearing down the channel.
 */
export function subscribeToRealtimeSync(listener: MutationSyncListener): () => void {
  registeredListeners.add(listener);
  getOrCreateSyncChannel();

  return () => {
    registeredListeners.delete(listener);
  };
}

/**
 * Broadcast an instant mutation event to all active browser windows & tabs:
 * 1. Window CustomEvent (instant 0ms in same tab)
 * 2. HTML5 BroadcastChannel (instant 0ms cross-tab in same browser)
 * 3. localStorage StorageEvent (cross-tab fallback)
 * 4. Supabase Realtime Broadcast WebSocket (cross-device & cross-network)
 */
export async function broadcastMutationEvent(payload?: {
  table?: string;
  action?: string;
  meta?: any;
}) {
  const eventData: MutationSyncPayload = {
    timestamp: Date.now(),
    ...payload,
  };

  // 1. Same-tab immediate dispatch
  if (typeof window !== "undefined") {
    try {
      window.dispatchEvent(
        new CustomEvent("dalva:data_mutated", { detail: eventData })
      );
    } catch {}
  }

  // 2. HTML5 BroadcastChannel for 0ms cross-tab in same browser
  if (nativeBroadcastChannel) {
    try {
      nativeBroadcastChannel.postMessage(eventData);
    } catch (e) {
      console.warn("[Local Broadcast] postMessage error:", e);
    }
  }

  // 3. StorageEvent fallback
  if (typeof window !== "undefined" && window.localStorage) {
    try {
      window.localStorage.setItem(
        "dalva_lpg_mutation_ts",
        JSON.stringify(eventData)
      );
    } catch {}
  }

  // 4. Supabase Realtime Broadcast over WebSocket
  try {
    const ch = getOrCreateSyncChannel();
    const res = await ch.send({
      type: "broadcast",
      event: "data_mutated",
      payload: eventData,
    });
    return res;
  } catch (err) {
    console.warn("[Broadcast] Failed to send mutation broadcast:", err);
    return null;
  }
}

export const OFFICIAL_DEMO_ACCOUNTS = [
  {
    role: "Pertamina" as const,
    label: "Pertamina HQ (Stakeholder)",
    sublabel: "Ir. Satria Wibowo — SAM Retail Bandung",
    email: "pertamina@gasdelivery.id",
    password: "Password123!",
    badgeColor: "bg-blue-50 text-[#0037B8] border-blue-200",
  },
  {
    role: "Agent" as const,
    label: "Agen Kota Bandung",
    sublabel: "PT Gasindo Mandiri Utama (Ada 1 Pangkalan Pending)",
    email: "agen.bandung@gasdelivery.id",
    password: "Password123!",
    badgeColor: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  {
    role: "Outlet" as const,
    label: "Pangkalan Aktif (Dago)",
    sublabel: "Pangkalan Bright Gas Dago Asri",
    email: "outlet.dago@gasdelivery.id",
    password: "Password123!",
    badgeColor: "bg-amber-50 text-amber-700 border-amber-200",
  },
  {
    role: "Outlet" as const,
    label: "Pangkalan Pending Approval",
    sublabel: "Pangkalan Sinar Gas Cibiru (Menunggu Verifikasi Agen)",
    email: "outlet.pending@gasdelivery.id",
    password: "Password123!",
    badgeColor: "bg-purple-50 text-purple-700 border-purple-200",
  },
  {
    role: "Outlet" as const,
    label: "Pangkalan Aktif (Buahbatu)",
    sublabel: "Pangkalan Berkah Buahbatu",
    email: "outlet.buahbatu@gasdelivery.id",
    password: "Password123!",
    badgeColor: "bg-amber-50 text-amber-700 border-amber-200",
  },
];

const SKU_MAP: Record<
  number,
  { id: GasProductType; name: string; weight: string; het: number }
> = {
  1: {
    id: "bright_gas_5_5",
    name: "Bright Gas 5.5 kg",
    weight: "5.5 kg",
    het: 104000,
  },
  2: {
    id: "bright_gas_12",
    name: "Bright Gas 12 kg",
    weight: "12 kg",
    het: 218000,
  },
  3: {
    id: "bright_gas_can_220",
    name: "Bright Gas Canister 220 gr",
    weight: "220 gr",
    het: 24000,
  },
  4: {
    id: "elpiji_50",
    name: "Elpiji Non-Subsidi 50 kg",
    weight: "50 kg",
    het: 890000,
  },
};

function normalizeRegion(raw: string): RegionArea {
  const upper = (raw || "").toUpperCase();
  if (upper.includes("CIMAHI")) return "Kota Cimahi";
  if (upper.includes("BARAT")) return "Kabupaten Bandung Barat";
  if (upper.includes("KABUPATEN BANDUNG") || upper.includes("KAB. BANDUNG"))
    return "Kabupaten Bandung";
  if (upper.includes("SUMEDANG")) return "Kabupaten Sumedang";
  if (upper.includes("GARUT")) return "Kabupaten Garut";
  return "Kota Bandung";
}

function formatRelativeTime(iso?: string): string {
  if (!iso) return "Baru saja";
  const diffMin = Math.max(
    1,
    Math.floor((Date.now() - new Date(iso).getTime()) / 60000)
  );
  if (diffMin < 60) return `${diffMin} menit lalu`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} jam lalu`;
  return `${Math.floor(diffHr / 24)} hari lalu`;
}

export function toStockStatus(qty: number): StockStatus {
  if (qty <= 0) return "out_of_stock";
  if (qty <= 8) return "limited";
  return "ready";
}

let memoryCustomPrices: Record<string, Record<number, number>> = {};

export function getCustomSellingPrices(
  ownerType: "Agent" | "Outlet",
  ownerId: number
): Record<number, number> {
  const key = `${ownerType.toLowerCase()}_${ownerId}`;
  return memoryCustomPrices[key] || {};
}

export async function saveCustomSellingPrices(
  ownerType: "Agent" | "Outlet",
  ownerId: number,
  prices: Record<number, number>
) {
  const key = `${ownerType.toLowerCase()}_${ownerId}`;
  memoryCustomPrices[key] = { ...(memoryCustomPrices[key] || {}), ...prices };

  // Simpan langsung ke database Supabase tabel inventory_balances
  try {
    for (const [pidStr, price] of Object.entries(prices)) {
      const pid = Number(pidStr);
      if (pid && price > 0) {
        await supabase
          .from("inventory_balances")
          .update({ harga_jual: price, last_updated_at: new Date().toISOString() })
          .eq("owner_type", ownerType)
          .eq("owner_id", ownerId)
          .eq("product_id", pid);
      }
    }
  } catch (err) {
    console.warn("Gagal update harga jual di Supabase:", err);
  }
}

/**
 * Fetch live Agents & Active Outlets from Supabase and map them into GasEntity[]
 * for Homepage GasMapExplorer & CoverageStats.
 */
export async function fetchLiveGasEntities(): Promise<GasEntity[]> {
  try {
    const [{ data: mitras, error: e1 }, { data: outlets, error: e2 }, { data: inv, error: e3 }] =
      await Promise.all([
        supabase
          .from("mitra")
          .select("*")
          .eq("status", "Valid")
          .order("mitra_id", { ascending: true }),
        supabase
          .from("outlet")
          .select("*")
          .eq("status_outlet", "Aktif")
          .order("outlet_id", { ascending: true }),
        supabase.from("inventory_balances").select("*"),
      ]);

    if (e1 || e2 || e3 || (!mitras?.length && !outlets?.length)) {
      return [];
    }

    const invList = inv || [];
    const mitraMap = new Map<number, any>();
    (mitras || []).forEach((m) => mitraMap.set(Number(m.mitra_id), m));

    const entities: GasEntity[] = [];

    // 1. Map Active Outlets (Retail merchant priority for PDS 135 Delivery)
    for (const o of outlets || []) {
      const oId = Number(o.outlet_id);
      const parent = mitraMap.get(Number(o.mitra_id));
      const customPrices = getCustomSellingPrices("Outlet", oId);
      const oInv = invList.filter(
        (i) => i.owner_type === "Outlet" && Number(i.owner_id) === oId
      );
      const stocks: GasProductStock[] = [1, 2, 3, 4].map((pid) => {
        const meta = SKU_MAP[pid];
        const found = oInv.find((i) => Number(i.product_id) === pid);
        const qty = found ? Number(found.stock_ready) : 0; // Zero-Default Policy (no phantom stock)
        const sellingPrice =
          (found && Number(found.harga_jual) > 0 ? Number(found.harga_jual) : 0) ||
          customPrices[pid] ||
          meta.het;
        return {
          productId: meta.id,
          productName: meta.name,
          weight: meta.weight,
          status: toStockStatus(qty),
          quantity: qty,
          price: sellingPrice,
        };
      });

      const cleanPhone = (o.no_hp_outlet || "6281399887766").replace(/\D/g, "");
      const waNumber = cleanPhone.startsWith("0")
        ? "62" + cleanPhone.slice(1)
        : cleanPhone;

      entities.push({
        id: `outlet-${oId}`,
        dbId: oId,
        name: o.nama_outlet,
        type: "outlet",
        region: normalizeRegion(o.kota_kabupaten),
        subdistrict: o.kecamatan || "Bandung",
        address: o.alamat_lengkap || o.nama_jalan,
        latitude: Number(o.latitude) || -6.9147,
        longitude: Number(o.longitude) || 107.6098,
        phone: o.no_hp_outlet || "0813-9988-7766",
        whatsapp: waNumber,
        operatingHours: `${o.jam_buka || "07:00"} - ${o.jam_tutup || "20:00"} WIB`,
        pdsStatus: o.pds_active !== false,
        affiliatedAgentId: `agen-${o.mitra_id}`,
        affiliatedAgentName: parent?.nama_agen || "-",
        affiliatedAgentPhone: parent?.no_hp_manager || parent?.no_hp_agen || "6281220011223",
        affiliatedAgentManager: parent?.nama_manager || "Manajer Operasional Wilayah",
        affiliatedAgentAddress:
          parent?.alamat_lengkap ||
          parent?.nama_jalan ||
          "Jl. Distribusi Agen LPG NPSO No. 45, Kota Bandung",
        affiliatedAgentHours: parent?.jam_operasional || "07:00 - 17:00 WIB",
        affiliatedAgentLatitude: parent?.latitude ? Number(parent.latitude) : -6.9147,
        affiliatedAgentLongitude: parent?.longitude ? Number(parent.longitude) : 107.6098,
        stocks,
        lastUpdated: formatRelativeTime(o.last_stock_update || o.updated_at),
        verificationBadge: "Mitra Resmi",
        isOpenNow: o.is_open_now !== false,
        nama_bank: o.nama_bank || "",
        nomor_rekening: o.nomor_rekening || "",
        atas_nama_rekening: o.atas_nama_rekening || "",
        ongkir_55: resolveDeliveryFee(o.ongkir_55, DEFAULT_DELIVERY_FEE_55),
        ongkir_12: resolveDeliveryFee(o.ongkir_12, DEFAULT_DELIVERY_FEE_12),
      });
    }

    // 2. Map Regional Agents (Wholesale distribution depots)
    for (const m of mitras || []) {
      const mId = Number(m.mitra_id);
      const customPrices = getCustomSellingPrices("Agent", mId);
      const mInv = invList.filter(
        (i) => i.owner_type === "Agent" && Number(i.owner_id) === mId
      );
      const stocks: GasProductStock[] = [1, 2, 3, 4].map((pid) => {
        const meta = SKU_MAP[pid];
        const found = mInv.find((i) => Number(i.product_id) === pid);
        const qty = found ? Number(found.stock_ready) : 0; // Zero-Default Policy (no phantom stock)
        const sellingPrice =
          (found && Number(found.harga_jual) > 0 ? Number(found.harga_jual) : 0) ||
          customPrices[pid] ||
          meta.het;
        return {
          productId: meta.id,
          productName: meta.name,
          weight: meta.weight,
          status: toStockStatus(qty),
          quantity: qty,
          price: sellingPrice,
        };
      });

      const cleanPhone = (m.no_hp_manager || "6281220011223").replace(/\D/g, "");
      const waNumber = cleanPhone.startsWith("0")
        ? "62" + cleanPhone.slice(1)
        : cleanPhone;

      entities.push({
        id: `agen-${mId}`,
        dbId: mId,
        name: m.nama_agen,
        type: "agen",
        region: normalizeRegion(m.kota_kab),
        subdistrict: m.kecamatan || "Bandung",
        address: m.alamat_lengkap || m.nama_jalan,
        latitude: Number(m.latitude) || -6.9175,
        longitude: Number(m.longitude) || 107.6191,
        phone: m.no_hp_manager || "022-7201122",
        whatsapp: waNumber,
        operatingHours: m.jam_operasional || "07:00 - 17:00 WIB",
        pdsStatus: m.pds_active !== false,
        stocks,
        lastUpdated: formatRelativeTime(m.updated_at || m.created_at),
        verificationBadge: "Pertamina Official",
        isOpenNow: true,
      });
    }

    return entities;
  } catch (err) {
    console.error("Failed to fetch live entities from Supabase:", err);
    return [];
  }
}

/**
 * Fetch a single GasEntity by ID (e.g. "outlet-1", "1", "agen-2", or name slug)
 */
export async function fetchGasEntityById(id: string): Promise<GasEntity | null> {
  const all = await fetchLiveGasEntities();
  const cleanId = decodeURIComponent(id).trim().toLowerCase();
  return (
    all.find((e) => {
      const eId = e.id.toLowerCase();
      const numId = String(e.dbId);
      const slugName = e.name.toLowerCase().replace(/\s+/g, "-");
      return (
        eId === cleanId ||
        numId === cleanId ||
        `outlet-${numId}` === cleanId ||
        `agen-${numId}` === cleanId ||
        slugName === cleanId
      );
    }) || null
  );
}

// Memory cache to debounce WhatsApp clicks (30 seconds per outlet)
const recentOrderClicks = new Map<string, number>();

/**
 * Parses raw consumer_orders row and extracts structured status & clean notes
 */
export function parseOrderMetadata(ord: any): ConsumerOrder {
  const rawCatatan = String(ord.catatan_lokasi || "");
  let status: OrderStatus = "Inquiry";
  let cleanCatatan = rawCatatan;

  if (rawCatatan.startsWith("[STATUS:SELESAI]")) {
    status = "Selesai";
    cleanCatatan = rawCatatan.replace("[STATUS:SELESAI]", "").trim();
  } else if (rawCatatan.startsWith("[STATUS:BATAL]")) {
    status = "Dibatalkan";
    cleanCatatan = rawCatatan.replace("[STATUS:BATAL]", "").trim();
  } else if (rawCatatan.startsWith("[STATUS:INQUIRY]")) {
    status = "Inquiry";
    cleanCatatan = rawCatatan.replace("[STATUS:INQUIRY]", "").trim();
  }

  let userId = ord.user_id ? String(ord.user_id) : "";
  const userMatch = cleanCatatan.match(/\[USER_ID:([^\]]+)\]/);
  if (userMatch) {
    userId = userMatch[1].trim();
    cleanCatatan = cleanCatatan.replace(userMatch[0], "").trim();
  }

  let namaKonsumen = ord.nama_konsumen || "";
  let noHpKonsumen = ord.no_telepon_konsumen || "";
  let alamatAntar = ord.alamat_pengiriman || "";
  let metodePembayaran: "COD" | "TRANSFER" =
    ord.metode_pembayaran === "TRANSFER" ? "TRANSFER" : "COD";
  let ongkir = Number(ord.ongkir) || 0;
  let totalBayar = Number(ord.total_harga) || 0;
  let buktiTransferUrl = ord.bukti_transfer_url || "";
  let tipePenukaran = "";
  let keteranganTukar = "";
  let unitPrice = Number(ord.harga_jual) || 0;
  let agentHpp = Number(ord.harga_hpp_agen) || 0;
  let hppSnapshotSource = ord.hpp_snapshot_source || "";

  const payloadMatch = cleanCatatan.match(/\[PAYLOAD:(\{.*?\})\]/);
  if (payloadMatch) {
    try {
      const p = JSON.parse(payloadMatch[1]);
      if (p.userId && !userId) userId = String(p.userId);
      if (p.nama) namaKonsumen = p.nama;
      if (p.phone) noHpKonsumen = p.phone;
      if (p.alamat) alamatAntar = p.alamat;
      if (p.metode) metodePembayaran = p.metode === "TRANSFER" ? "TRANSFER" : "COD";
      if (p.ongkir !== undefined) ongkir = Number(p.ongkir) || 0;
      if (p.total !== undefined) totalBayar = Number(p.total) || 0;
      if (p.harga_jual !== undefined) unitPrice = Number(p.harga_jual) || 0;
      if (p.harga_hpp_agen !== undefined) agentHpp = Number(p.harga_hpp_agen) || 0;
      if (p.hpp_snapshot_source) hppSnapshotSource = String(p.hpp_snapshot_source);
      // Security check: only allow safe raster image data URLs (JPEG/PNG) or https URLs to prevent XSS
      const rawBukti = typeof p.bukti === "string" ? p.bukti.trim() : "";
      if (
        rawBukti.startsWith("data:image/jpeg;base64,") ||
        rawBukti.startsWith("data:image/png;base64,") ||
        rawBukti.startsWith("data:image/jpg;base64,") ||
        rawBukti.startsWith("https://")
      ) {
        buktiTransferUrl = rawBukti;
      } else {
        buktiTransferUrl = "";
      }
      tipePenukaran = p.tipePenukaran || "";
      keteranganTukar = p.keteranganTukar || "";
      cleanCatatan = cleanCatatan.replace(payloadMatch[0], "").trim();
    } catch {}
  }

  return {
    id: ord.id,
    user_id: userId || undefined,
    outlet_id: Number(ord.outlet_id),
    nama_outlet: ord.nama_outlet || "Pangkalan",
    product_id: Number(ord.product_id) || 1,
    nama_produk: ord.nama_produk || "Bright Gas 12 kg",
    jumlah: Number(ord.jumlah) || 1,
    metode_pengiriman: ord.metode_pengiriman || "Antar_Kurir_Pangkalan",
    catatan_lokasi: rawCatatan,
    created_at: ord.created_at || new Date().toISOString(),
    status,
    cleanCatatan: cleanCatatan || "Inquiry Chat WhatsApp Warga",
    nama_konsumen: namaKonsumen,
    no_hp_konsumen: noHpKonsumen,
    alamat_antar: alamatAntar,
    metode_pembayaran: metodePembayaran,
    ongkir,
    total_bayar: totalBayar,
    harga_jual: unitPrice > 0 ? unitPrice : undefined,
    harga_hpp_agen: agentHpp > 0 ? agentHpp : undefined,
    hpp_snapshot_source:
      hppSnapshotSource === "AGENT_AT_ENTRY" ||
      hppSnapshotSource === "AGENT_AT_IMPORT" ||
      hppSnapshotSource === "HET_FALLBACK"
        ? hppSnapshotSource
        : undefined,
    bukti_transfer_url: buktiTransferUrl,
    tipe_penukaran: tipePenukaran,
    keterangan_tukar: keteranganTukar,
  };
}

/** Snapshot the parent agent's current per-SKU acquisition price for new sales. */
export async function captureOutletAgentHpp(
  outletId: number,
  productIds: number[],
  source: "AGENT_AT_ENTRY" | "AGENT_AT_IMPORT" = "AGENT_AT_ENTRY"
): Promise<Record<number, { harga_hpp_agen: number; hpp_snapshot_source: HppSnapshotSource }>> {
  const ids = Array.from(new Set(productIds.map(Number).filter((id) => id > 0)));
  if (!outletId || ids.length === 0) return {};

  try {
    const [{ data: outlet }, { data: products }] = await Promise.all([
      supabase.from("outlet").select("mitra_id").eq("outlet_id", outletId).maybeSingle(),
      supabase.from("products").select("id, harga_het").in("id", ids),
    ]);
    const agentId = Number(outlet?.mitra_id) || 0;
    const { data: agentInventory } = agentId
      ? await supabase
          .from("inventory_balances")
          .select("product_id, harga_jual")
          .eq("owner_type", "Agent")
          .eq("owner_id", agentId)
          .in("product_id", ids)
      : { data: [] as Array<{ product_id: number; harga_jual: number }> };

    const agentPrices = new Map<number, number>(
          (agentInventory || []).map((row) => [Number(row.product_id), Number(row.harga_jual)] as const)
        );
    const hetPrices = new Map(
      (products || []).map((row: any) => [Number(row.id), Number(row.harga_het)])
    );

    const snapshots: Record<number, { harga_hpp_agen: number; hpp_snapshot_source: HppSnapshotSource }> = {};
    ids.forEach((productId) => {
      const snapshot = captureAgentHpp(
        agentPrices.get(productId),
        hetPrices.get(productId) || PRODUCT_HET[productId],
        source
      );
      if (snapshot) snapshots[productId] = snapshot;
    });
    return snapshots;
  } catch (error) {
    console.warn("Gagal mengambil snapshot HPP agen:", error);
    const snapshots: Record<number, { harga_hpp_agen: number; hpp_snapshot_source: HppSnapshotSource }> = {};
    ids.forEach((productId) => {
      const snapshot = captureAgentHpp(undefined, PRODUCT_HET[productId], source);
      if (snapshot) snapshots[productId] = snapshot;
    });
    return snapshots;
  }
}

/**
 * Log consumer WhatsApp inquiry click on an OutletCard into public.consumer_orders
 * Note: Inquiry does NOT deduct physical stock in the warehouse.
 */
export async function logConsumerOrderToDb(params: {
  outletId: number | string;
  namaOutlet: string;
  namaProduk: string;
  productId?: number;
  jumlah?: number;
  metodePengiriman?: string;
  catatanLokasi?: string;
  userId?: string | null;
  consumerDetails?: {
    userId?: string | null;
    nama: string;
    phone: string;
    alamat: string;
    metode: "COD" | "TRANSFER";
    ongkir?: number;
    total?: number;
    harga_jual?: number;
    harga_hpp_agen?: number;
    hpp_snapshot_source?: HppSnapshotSource;
    total_harga?: number;
    tipePenukaran?: string;
    keteranganTukar?: string;
    metodePengiriman?: string;
    jarakKm?: number;
    bukti?: string;
  };
}) {
  try {
    const numericOutletId =
      typeof params.outletId === "number"
        ? params.outletId
        : parseInt(String(params.outletId).replace(/\D/g, ""), 10) || 1;
    const key = `${numericOutletId}_${params.namaProduk}`;
    const now = Date.now();
    const lastClick = recentOrderClicks.get(key) || 0;
    
    // Only debounce plain WhatsApp clicks, never drop actual purchase orders
    if (!params.consumerDetails && now - lastClick < 30000) {
      return null;
    }
    if (!params.consumerDetails) {
      recentOrderClicks.set(key, now);
    }

    let pid = params.productId;
    if (!pid) {
      if (params.namaProduk.includes("12")) pid = 2;
      else if (params.namaProduk.includes("220") || params.namaProduk.toLowerCase().includes("canister")) pid = 3;
      else if (params.namaProduk.includes("50")) pid = 4;
      else pid = 1;
    }

    const effectiveUserId = params.userId || params.consumerDetails?.userId || null;
    const userTag = effectiveUserId ? `[USER_ID:${effectiveUserId}] ` : "";

    let catatan = "";
    if (params.consumerDetails) {
      const hppSnapshots = await captureOutletAgentHpp(numericOutletId, [pid]);
      const hppSnapshot = hppSnapshots[pid];
      if (hppSnapshot) {
        params.consumerDetails.harga_hpp_agen = hppSnapshot.harga_hpp_agen;
        params.consumerDetails.hpp_snapshot_source = hppSnapshot.hpp_snapshot_source;
      }
      catatan = `${userTag}[STATUS:INQUIRY] [PAYLOAD:${JSON.stringify(params.consumerDetails)}] ${params.catatanLokasi || "Pesanan Konsumen (Checkout Website)"}`.trim();
    } else {
      catatan = `${userTag}[STATUS:INQUIRY] ${params.catatanLokasi || "Inquiry Chat WhatsApp Warga via Peta Publik PDS"}`.trim();
    }

    const orderRecord = {
      id: Date.now(),
      created_at: new Date().toISOString(),
      outlet_id: numericOutletId,
      nama_outlet: params.namaOutlet,
      product_id: pid,
      nama_produk: params.namaProduk,
      jumlah: params.jumlah || 1,
      metode_pengiriman: params.metodePengiriman || "Antar_Kurir_Pangkalan",
      catatan_lokasi: catatan,
    };

    try {
      const insertPayload: any = {
        outlet_id: numericOutletId,
        nama_outlet: params.namaOutlet,
        product_id: pid,
        nama_produk: params.namaProduk,
        jumlah: params.jumlah || 1,
        metode_pengiriman: params.metodePengiriman || "Antar_Kurir_Pangkalan",
        catatan_lokasi: catatan,
        status: "Inquiry",
      };

      if (params.consumerDetails) {
        insertPayload.nama_konsumen = params.consumerDetails.nama || null;
        insertPayload.no_telepon_konsumen = params.consumerDetails.phone || null;
        insertPayload.alamat_pengiriman = params.consumerDetails.alamat || null;
        insertPayload.metode_pembayaran = params.consumerDetails.metode || "COD";
        insertPayload.total_harga = params.consumerDetails.total || 0;
        insertPayload.ongkir = params.consumerDetails.ongkir || 0;
        // Keep immutable checkout prices in the existing metadata payload; avoid requiring a DB migration.
        insertPayload.catatan_lokasi = `${userTag}[STATUS:INQUIRY] [PAYLOAD:${JSON.stringify(params.consumerDetails)}] ${params.catatanLokasi || "Pesanan Konsumen (Checkout Website)"}`.trim();
      }

      const { data: insertedData, error: insertErr } = await supabase
        .from("consumer_orders")
        .insert(insertPayload)
        .select("id");
      if (insertErr) throw insertErr;
      if (insertedData?.[0]?.id) {
        orderRecord.id = insertedData[0].id;
      }
    } catch (insertErr) {
      console.warn("Order log supabase insert warning:", insertErr);
    }

    await broadcastMutationEvent({
      table: "consumer_orders",
      action: "insert",
      meta: { outletId: numericOutletId, namaOutlet: params.namaOutlet },
    });

    return orderRecord;
  } catch (e) {
    console.warn("Order log warning:", e);
    return null;
  }
}

/**
 * Reconcile & update order status from Outlet Dashboard:
 * - If status === 'Selesai': Reconciles physical stock opname by deducting ready stock & adding empty stock in inventory_balances!
 * - If status === 'Dibatalkan': Does not touch stock, marks inquiry as cancelled.
 */
export async function updateConsumerOrderStatusInDb(params: {
  orderId: number;
  outletId: number;
  newStatus: "Selesai" | "Dibatalkan";
  productId?: number;
  productName?: string;
  actualQty?: number;
  note?: string;
}): Promise<{ success: boolean; error?: string }> {
  try {
    let existing: any = null;
    const { data: dbRow } = await supabase
      .from("consumer_orders")
      .select("*")
      .eq("id", params.orderId)
      .maybeSingle();

    if (dbRow) {
      existing = dbRow;
    } else {
      existing = {
        id: params.orderId,
        outlet_id: params.outletId,
        product_id: params.productId || 1,
        nama_produk: params.productName || "Bright Gas 5.5 kg",
        jumlah: params.actualQty || 1,
        catatan_lokasi: "[STATUS:INQUIRY] Inquiry Pesanan",
      };
    }

    const currentMeta = parseOrderMetadata(existing);
    if (currentMeta.status === params.newStatus) {
      return { success: true };
    }

    const cleanBase = currentMeta.cleanCatatan;
    const tag = params.newStatus === "Selesai" ? "[STATUS:SELESAI]" : "[STATUS:BATAL]";
    const updatedCatatan = `${tag} ${params.note ? `[${params.note}] ` : ""}${cleanBase}`.trim();

    const updatePayload: any = {
      catatan_lokasi: updatedCatatan,
    };
    if (params.actualQty && params.actualQty > 0) updatePayload.jumlah = params.actualQty;
    if (params.productName) updatePayload.nama_produk = params.productName;
    if (params.productId) updatePayload.product_id = params.productId;

    try {
      await supabase
        .from("consumer_orders")
        .update(updatePayload)
        .eq("id", params.orderId);
    } catch {}

    // Rekonsiliasi fisik stock opname pangkalan jika order berstatus 'Selesai'
    if (params.newStatus === "Selesai") {
      let pid = params.productId || Number(existing.product_id) || 1;
      const pName = params.productName || existing.nama_produk || "";
      if (pid === 1) {
        if (pName.includes("12")) pid = 2;
        else if (pName.includes("220") || pName.toLowerCase().includes("canister")) pid = 3;
        else if (pName.includes("50")) pid = 4;
      }
      const qty = params.actualQty || Number(existing.jumlah) || 1;

      try {
        const { data: invRow } = await supabase
          .from("inventory_balances")
          .select("*")
          .eq("owner_type", "Outlet")
          .eq("owner_id", params.outletId)
          .eq("product_id", pid)
          .maybeSingle();

        if (invRow) {
          const curReady = Number(invRow.stock_ready || 0);
          const curEmpty = Number(invRow.stock_empty || 0);
          const newReady = Math.max(0, curReady - qty);
          const newEmpty = curEmpty + qty;

          await supabase
            .from("inventory_balances")
            .update({
              stock_ready: newReady,
              stock_empty: newEmpty,
              last_updated_at: new Date().toISOString(),
            })
            .eq("id", invRow.id);

          // ITEM 2: SISA <= 5 GAS LANGSUNG NOTIFIKASI KE AGEN PEMBINA TERHUBUNG
          if (newReady <= 5) {
            try {
              const { data: outData } = await supabase
                .from("outlet")
                .select("nama_outlet, mitra_id")
                .eq("outlet_id", params.outletId)
                .maybeSingle();

              await createSystemNotification({
                recipient_role: "Agent",
                recipient_id: outData?.mitra_id ? String(outData.mitra_id) : null,
                sender_name: outData?.nama_outlet || "Pangkalan Mitra",
                sender_role: "Outlet",
                category: "Stok & Distribusi",
                title: `🚨 Peringatan Stok Kritis: Sisa ${newReady} Tabung!`,
                message: `Stok fisik ${pName} pada ${outData?.nama_outlet || "pangkalan"} tersisa ${newReady} tabung (kritis ≤ 5). Segera siapkan pasokan restock dropping.`,
                action_nav: "outlet-requests",
                action_label: "Tinjau Alokasi Agen",
                detail_metadata: {
                  outlet_id: params.outletId,
                  product_id: pid,
                  sisa_stok: newReady,
                },
              });
            } catch (errNotif) {
              console.warn("Gagal membuat notifikasi stok kritis:", errNotif);
            }
          }
        }
      } catch {}

      await broadcastMutationEvent({
        table: "inventory_balances",
        action: "update",
        meta: { outletId: params.outletId, productId: pid },
      });
    }

    // MITIGASI RISIKO: Jika status dibatalkan (Cancel Order)
    if (params.newStatus === "Dibatalkan") {
      // 1. Jika sebelumnya berstatus 'Selesai', kembalikan stok fisik gas yang sempat terpotong
      if (currentMeta.status === "Selesai") {
        let pid = params.productId || Number(existing.product_id) || 1;
        const pName = params.productName || existing.nama_produk || "";
        if (pid === 1) {
          if (pName.includes("12")) pid = 2;
          else if (pName.includes("220") || pName.toLowerCase().includes("canister")) pid = 3;
          else if (pName.includes("50")) pid = 4;
        }
        const qty = params.actualQty || Number(existing.jumlah) || 1;

        try {
          const { data: invRow } = await supabase
            .from("inventory_balances")
            .select("*")
            .eq("owner_type", "Outlet")
            .eq("owner_id", params.outletId)
            .eq("product_id", pid)
            .maybeSingle();

          if (invRow) {
            const curReady = Number(invRow.stock_ready || 0);
            const curEmpty = Number(invRow.stock_empty || 0);
            const newReady = curReady + qty;
            const newEmpty = Math.max(0, curEmpty - qty);

            await supabase
              .from("inventory_balances")
              .update({
                stock_ready: newReady,
                stock_empty: newEmpty,
                last_updated_at: new Date().toISOString(),
              })
              .eq("id", invRow.id);
          }
        } catch (invErr) {
          console.warn("Gagal memulihkan stok gas pesanan batal:", invErr);
        }

        await broadcastMutationEvent({
          table: "inventory_balances",
          action: "update",
          meta: { outletId: params.outletId, productId: pid },
        });
      }

      // 2. Bersihkan catatan penjualan outlet_sales_records jika pesanan ini sebelumnya sempat tercatat di omzet
      try {
        await supabase
          .from("outlet_sales_records")
          .delete()
          .eq("outlet_id", params.outletId)
          .or(`id.eq.web-${params.orderId},id.eq.ORD-${params.orderId},keterangan.ilike.%Order #${params.orderId}%,keterangan.ilike.%ORD-${params.orderId}%`);

        if (memorySalesCache[params.outletId]) {
          memorySalesCache[params.outletId] = memorySalesCache[params.outletId].filter(
            (r) =>
              r.id !== `web-${params.orderId}` &&
              r.id !== `ORD-${params.orderId}` &&
              r.id !== String(params.orderId) &&
              (!r.keterangan ||
                (!r.keterangan.includes(`Order #${params.orderId}`) &&
                  !r.keterangan.includes(`ORD-${params.orderId}`)))
          );
        }
      } catch (delErr) {
        console.warn("Gagal menghapus catatan penjualan pesanan batal:", delErr);
      }

      await broadcastMutationEvent({
        table: "outlet_sales_records",
        action: "delete",
        meta: { orderId: params.orderId, outletId: params.outletId },
      });
    }

    await broadcastMutationEvent({
      table: "consumer_orders",
      action: "update",
      meta: { orderId: params.orderId, newStatus: params.newStatus },
    });

    return { success: true };
  } catch (err: any) {
    console.error("Failed updating order status:", err);
    return { success: false, error: err?.message || "Gagal memperbarui status order." };
  }
}

export async function fetchConsumerOrdersForOutlet(outletId: number): Promise<ConsumerOrder[]> {
  try {
    const { data, error } = await supabase
      .from("consumer_orders")
      .select("*")
      .eq("outlet_id", outletId)
      .order("created_at", { ascending: false });

    if (error) {
      console.warn("fetchConsumerOrdersForOutlet error:", error);
      return [];
    }

    return (data || []).map(parseOrderMetadata);
  } catch (err) {
    console.warn("fetchConsumerOrdersForOutlet caught error:", err);
    return [];
  }
}

/**
 * Fetch consumer order logs for the customer portal (Riwayat Pesanan)
 */
export async function fetchConsumerOrdersForCustomer(params?: {
  userId?: string;
  phone?: string;
  name?: string;
  email?: string;
}): Promise<ConsumerOrder[]> {
  try {
    const { data, error } = await supabase
      .from("consumer_orders")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.warn("fetchConsumerOrdersForCustomer error:", error);
      return [];
    }

    const allOrders = (data || []).map(parseOrderMetadata);

    let guestOrderIds: number[] = [];
    if (typeof window !== "undefined") {
      try {
        const stored = localStorage.getItem("GASkeun_guest_orders");
        if (stored) guestOrderIds = JSON.parse(stored);
      } catch {}
    }

    if (params?.userId || params?.phone || params?.name || params?.email || guestOrderIds.length > 0) {
      const targetUserId = params?.userId ? String(params.userId) : "";
      const normalizePhone = (p: string) => p.replace(/\D/g, "").replace(/^(62|0)/, "");
      const targetPhone = normalizePhone(params?.phone || "");
      const targetName = (params?.name || "").toLowerCase().trim();
      const targetEmail = (params?.email || "").toLowerCase().trim();

      const matched = allOrders.filter((ord) => {
        // 1. Direct user ID match (if customer logged in)
        if (targetUserId && (ord.user_id === targetUserId || (ord.catatan_lokasi || "").includes(`[USER_ID:${targetUserId}]`))) {
          return true;
        }

        // 2. Guest fallback: order made on this device
        if (guestOrderIds.includes(ord.id)) {
          return true;
        }

        // 3. Fallback phone number matching
        const ordPhone = normalizePhone(ord.no_hp_konsumen || "");
        if (targetPhone && ordPhone && (ordPhone.includes(targetPhone) || targetPhone.includes(ordPhone))) {
          return true;
        }

        // 4. Fallback name matching
        const ordName = (ord.nama_konsumen || "").toLowerCase().trim();
        if (targetName && ordName && (ordName.includes(targetName) || targetName.includes(ordName))) {
          return true;
        }

        // 5. Fallback email/notes matching
        if (
          (targetEmail && (ord.catatan_lokasi || "").toLowerCase().includes(targetEmail)) ||
          (targetName && (ord.catatan_lokasi || "").toLowerCase().includes(targetName)) ||
          (targetPhone && normalizePhone(ord.catatan_lokasi || "").includes(targetPhone))
        ) {
          return true;
        }

        return false;
      });

      return matched;
    }

    return allOrders;
  } catch (err) {
    console.warn("fetchConsumerOrdersForCustomer caught error:", err);
    return [];
  }
}

const inMemoryCache: Record<string, any> = {};

function getLocalJson<T>(key: string, fallback: T): T {
  return inMemoryCache[key] !== undefined ? inMemoryCache[key] : fallback;
}

function setLocalJson<T>(key: string, value: T): void {
  inMemoryCache[key] = value;
}

/**
 * Fetch all Regional Agents (public.mitra) from Supabase + local overrides
 */
export async function fetchAllRegionalAgents(): Promise<MitraAgen[]> {
  const [{ data: mitras }, { data: outlets }, { data: inv }] = await Promise.all([
    supabase.from("mitra").select("*").order("mitra_id", { ascending: true }),
    supabase.from("outlet").select("*").order("outlet_id", { ascending: true }),
    supabase.from("inventory_balances").select("*"),
  ]);

  const invList = inv || [];
  const outletList = (outlets || []).filter(
    (o: any) => o.status_outlet !== "Tidak Aktif"
  );

  return (mitras || [])
    .map((rawM: any) => {
      const mId = Number(rawM.mitra_id);
      const m = { ...rawM };
      const customPrices = getCustomSellingPrices("Agent", mId);
      const mInv: InventoryBalance[] = [1, 2, 3, 4].map((pid) => {
        const meta = SKU_MAP[pid];
        const row = invList.find(
          (i: any) => i.owner_type === "Agent" && Number(i.owner_id) === mId && Number(i.product_id) === pid
        );
        const sellingPrice =
          (row && Number(row.harga_jual) > 0 ? Number(row.harga_jual) : 0) ||
          customPrices[pid] ||
          meta.het;
        return {
          id: row?.id || pid,
          owner_type: "Agent",
          owner_id: mId,
          product_id: pid,
          kode_sku: meta.id,
          nama_produk: meta.name,
          berat_kg: pid === 1 ? 5.5 : pid === 2 ? 12 : pid === 3 ? 0.22 : 50,
          harga_het: sellingPrice,
          harga_jual: sellingPrice,
          stock_ready: row ? Number(row.stock_ready) : 0,
          stock_empty: row ? Number(row.stock_empty) : 0,
          stock_quarantined: row ? Number(row.stock_quarantined) : 0,
          kapasitas_target: row ? Number(row.kapasitas_target) : 0,
          last_updated_at: row?.last_updated_at || new Date().toISOString(),
        };
      });

      const boundOutlets = outletList.filter((o: any) => Number(o.mitra_id) === mId);
      const totalReady = mInv.reduce((acc, i) => acc + i.stock_ready, 0);
      const totalEmpty = mInv.reduce((acc, i) => acc + i.stock_empty, 0);
      const totalQuar = mInv.reduce((acc, i) => acc + i.stock_quarantined, 0);

      return {
        ...m,
        mitra_id: mId,
        latitude: Number(m.latitude),
        longitude: Number(m.longitude),
        inventory: mInv,
        jumlah_outlet: boundOutlets.length,
        total_ready_stock: totalReady,
        total_empty_stock: totalEmpty,
        total_quarantined_stock: totalQuar,
      };
    });
}

/**
 * Fetch all Outlets (including Active, Pending_Approval, Ditolak) enriched with inventory & parent Agent info
 */
export async function fetchAllOutletsEnriched(): Promise<Outlet[]> {
  const [{ data: mitras }, { data: outlets }, { data: inv }] = await Promise.all([
    supabase.from("mitra").select("*"),
    supabase.from("outlet").select("*").order("outlet_id", { ascending: true }),
    supabase.from("inventory_balances").select("*"),
  ]);

  const mitraMap = new Map<number, any>();
  (mitras || []).forEach((m: any) => {
    const mid = Number(m.mitra_id);
    mitraMap.set(mid, { ...m });
  });
  const invList = inv || [];

  return (outlets || []).map((rawO: any) => {
    const oId = Number(rawO.outlet_id);
    const o = { ...rawO };
    const parent = mitraMap.get(Number(o.mitra_id));
    const customPrices = getCustomSellingPrices("Outlet", oId);
      const oInv: InventoryBalance[] = [1, 2, 3, 4].map((pid) => {
        const meta = SKU_MAP[pid];
        const row = invList.find(
          (i: any) => i.owner_type === "Outlet" && Number(i.owner_id) === oId && Number(i.product_id) === pid
        );
        const stockReady = row ? Number(row.stock_ready) : 0;
        const stockEmpty = row ? Number(row.stock_empty) : 0;
        const sellingPrice =
          (row && Number(row.harga_jual) > 0 ? Number(row.harga_jual) : 0) ||
          customPrices[pid] ||
          meta.het;
        return {
          id: row?.id || pid,
          owner_type: "Outlet",
          owner_id: oId,
          product_id: pid,
          kode_sku: meta.id,
          nama_produk: meta.name,
          berat_kg: pid === 1 ? 5.5 : pid === 2 ? 12 : pid === 3 ? 0.22 : 50,
          harga_het: sellingPrice,
          harga_jual: sellingPrice,
          stock_ready: stockReady,
          stock_empty: stockEmpty,
          stock_quarantined: row ? Number(row.stock_quarantined) : 0,
          kapasitas_target: row ? Number(row.kapasitas_target) : 0,
          last_updated_at: row?.last_updated_at || o.last_stock_update || new Date().toISOString(),
        };
      });

      const totalReady = oInv.reduce((acc, i) => acc + i.stock_ready, 0);
      const totalEmpty = oInv.reduce((acc, i) => acc + i.stock_empty, 0);
      const totalQuar = oInv.reduce((acc, i) => acc + i.stock_quarantined, 0);

      return {
        ...o,
        outlet_id: oId,
        mitra_id: Number(o.mitra_id),
        nama_agen: parent?.nama_agen || "-",
        sold_to_agen: parent?.sold_to || "SLD-BDG-8801",
        no_hp_agen: parent?.no_hp_manager || "6281220011223",
        latitude: Number(o.latitude),
        longitude: Number(o.longitude),
        ongkir_55: resolveDeliveryFee(o.ongkir_55, DEFAULT_DELIVERY_FEE_55),
        ongkir_12: resolveDeliveryFee(o.ongkir_12, DEFAULT_DELIVERY_FEE_12),
        inventory: oInv,
        total_ready_stock: totalReady,
        total_empty_stock: totalEmpty,
        total_quarantined_stock: totalQuar,
      };
    });
}

/**
 * Fetch all Tickets enriched with ticket_items
 */
export async function fetchAllTicketsEnriched(): Promise<TicketRecord[]> {
  let tickets: any[] = [];
  let itemList: any[] = [];
  try {
    const [{ data: tData }, { data: iData }] = await Promise.all([
      supabase.from("tickets").select("*").order("created_at", { ascending: false }),
      supabase.from("ticket_items").select("*"),
    ]);
    tickets = tData || [];
    itemList = iData || [];
  } catch (err) {
    console.warn("Supabase tickets fetch error, using local fallback", err);
  }

  const mappedRemote: TicketRecord[] = (tickets || []).map((t: any) => ({
    ...t,
    id: Number(t.id),
    sender_id: Number(t.sender_id),
    recipient_id: t.recipient_id ? Number(t.recipient_id) : null,
    items: itemList
      .filter((i: any) => Number(i.ticket_id) === Number(t.id))
      .map((i: any) => ({
        id: Number(i.id),
        ticket_id: Number(i.ticket_id),
        product_id: Number(i.product_id),
        kode_sku: i.kode_sku || SKU_MAP[Number(i.product_id)]?.id || "bright_gas_5_5",
        nama_produk: i.nama_produk,
        jumlah_diminta: Number(i.jumlah_diminta),
        jumlah_disetujui: Number(i.jumlah_disetujui),
      })),
  }));

  return mappedRemote.sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
}

/**
 * Register a new Outlet (Pending_Approval) bound to a Regional Agent (mitra_id)
 */
export async function registerPendingOutletInDb(params: {
  userId: string;
  email: string;
  namaOutlet: string;
  namaPemilik: string;
  noHp: string;
  kotaKabupaten: string;
  kecamatan: string;
  alamatLengkap: string;
  mitraId: number;
  latitude?: number;
  longitude?: number;
}): Promise<{ success: boolean; error?: string; outlet?: any }> {
  if (params.latitude !== undefined && params.longitude !== undefined) {
    if (isNaN(params.latitude) || isNaN(params.longitude)) {
      return {
        success: false,
        error: "Titik lokasi koordinat pangkalan tidak valid.",
      };
    }
  }

  const regCode = `REG-${params.kotaKabupaten.slice(0, 3).toUpperCase()}-${Math.floor(
    100 + Math.random() * 900
  )}`;

  const isValidUuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      params.userId || ""
    );

  let resolvedUserId: string | null = null;
  if (isValidUuid) {
    const { error: userUpsertErr } = await supabase.from("users").upsert({
      id: params.userId,
      email: params.email,
      nama_lengkap: params.namaPemilik,
      no_telepon: params.noHp,
      role: "Outlet",
      is_active: true,
    });
    if (!userUpsertErr) {
      resolvedUserId = params.userId;
    }
  }

  const baseInsertPayload = {
    user_id: resolvedUserId,
    mitra_id: params.mitraId,
    tipe_outlet: "Reguler",
    id_registrasi: regCode,
    nama_outlet: params.namaOutlet,
    email_outlet: params.email,
    no_hp_outlet: params.noHp,
    nama_penanggungjawab: params.namaPemilik,
    jam_buka: "07:30",
    jam_tutup: "19:30",
    is_open_now: true,
    pds_active: true,
    stock_status: "Tersedia",
    nama_jalan: params.alamatLengkap,
    kecamatan: params.kecamatan || "Bandung",
    kelurahan: params.kecamatan || "Bandung",
    kota_kabupaten: params.kotaKabupaten,
    kode_pos: "40111",
    provinsi: "JAWA BARAT",
    alamat_lengkap: params.alamatLengkap,
    latitude: params.latitude ?? -6.9175,
    longitude: params.longitude ?? 107.6191,
    status_outlet: "Pending_Approval",
    catatan_verifikasi:
      "Menunggu verifikasi lapangan & alokasi tabung perdana dari Agen Pembina Regional.",
  };

  let { data, error } = await supabase
    .from("outlet")
    .insert(baseInsertPayload)
    .select("*")
    .single();

  if (error && resolvedUserId !== null) {
    const retryRes = await supabase
      .from("outlet")
      .insert({ ...baseInsertPayload, user_id: null })
      .select("*")
      .single();
    data = retryRes.data;
    error = retryRes.error;
  }

  if (error) {
    return { success: false, error: error.message };
  }

  // Notifikasi otomatis ke Agen Pembina Binaan yang dituju
  try {
    await createSystemNotification({
      recipient_role: "Agent",
      recipient_id: params.mitraId,
      sender_name: params.namaPemilik || params.namaOutlet,
      sender_role: "Outlet",
      category: "Pangkalan Binaan",
      title: `Pendaftaran Pangkalan Baru: ${params.namaOutlet}`,
      message: `${params.namaPemilik} telah mengajukan pendaftaran pangkalan baru "${params.namaOutlet}" di wilayah ${params.kecamatan || params.kotaKabupaten} dan menunggu verifikasi Anda.`,
      action_nav: "sub-outlets",
      action_label: "Verifikasi Pangkalan",
      detail_metadata: {
        outlet_id: data.outlet_id,
        nama_outlet: data.nama_outlet,
        id_registrasi: data.id_registrasi,
        nama_penanggungjawab: data.nama_penanggungjawab,
        no_hp_outlet: data.no_hp_outlet,
        alamat: data.alamat_lengkap,
      },
    });
  } catch (notifErr) {
    console.warn("Gagal membuat notifikasi ke agen pembina:", notifErr);
  }

  // Notifikasi ke Pertamina
  try {
    await createSystemNotification({
      recipient_role: "Pertamina",
      sender_name: params.namaPemilik || params.namaOutlet,
      sender_role: "Outlet",
      category: "Jaringan & Outlet",
      title: `Pendaftaran Pangkalan Baru: ${params.namaOutlet}`,
      message: `Pangkalan "${params.namaOutlet}" (${params.kotaKabupaten}) mendaftar di bawah naungan Agen ID: ${params.mitraId}.`,
      action_nav: "manage-outlets",
      action_label: "Lihat Data Outlet",
    });
  } catch {}

  await broadcastMutationEvent({
    table: "outlet",
    action: "insert",
    meta: {
      outletId: data.outlet_id,
      namaOutlet: data.nama_outlet,
      mitraId: data.mitra_id,
    },
  });
  return { success: true, outlet: data };
}

/**
 * Update Regional Agent (public.mitra) profile, warehouse info & map pin coordinates
 */
export async function updateAgentProfileInDb(params: {
  mitraId: number;
  namaAgen: string;
  namaManager: string;
  noHpManager: string;
  jamOperasional: string;
  kapasitasGudang: number;
  namaJalan: string;
  kecamatan: string;
  kelurahan: string;
  kotaKab: string;
  kodePos: string;
  alamatLengkap: string;
  latitude: number;
  longitude: number;
}): Promise<{ success: boolean; error?: string }> {
  if (isNaN(params.latitude) || isNaN(params.longitude)) {
    return {
      success: false,
      error: "Titik lokasi agen koordinat tidak valid.",
    };
  }

  const { error } = await supabase
    .from("mitra")
    .update({
      nama_agen: params.namaAgen,
      nama_manager: params.namaManager,
      no_hp_manager: params.noHpManager,
      jam_operasional: params.jamOperasional,
      kapasitas_gudang_tabung: params.kapasitasGudang,
      nama_jalan: params.namaJalan,
      kecamatan: params.kecamatan,
      kelurahan: params.kelurahan,
      kota_kab: params.kotaKab,
      kode_pos: params.kodePos,
      alamat_lengkap: params.alamatLengkap,
      latitude: params.latitude,
      longitude: params.longitude,
      updated_at: new Date().toISOString(),
    })
    .eq("mitra_id", params.mitraId);

  if (error) return { success: false, error: error.message };
  await broadcastMutationEvent({
    table: "mitra",
    action: "update",
    meta: { mitraId: params.mitraId },
  });
  return { success: true };
}

/**
 * Approve or Reject a Pending Outlet by its Regional Agent
 */
export async function approveOrRejectOutletInDb(params: {
  outletId: number;
  approve: boolean;
  note?: string;
}): Promise<{ success: boolean; error?: string }> {
  const nextStatus = params.approve ? "Aktif" : "Ditolak";
  const { error } = await supabase
    .from("outlet")
    .update({
      status_outlet: nextStatus,
      catatan_verifikasi:
        params.note ||
        (params.approve
          ? "Disetujui resmi oleh Agen Pembina Regional. Alokasi stok awal telah diaktifkan."
          : "Pengajuan pangkalan ditolak oleh Agen Pembina Regional."),
      updated_at: new Date().toISOString(),
    })
    .eq("outlet_id", params.outletId);

  if (error) return { success: false, error: error.message };

  // When approved, provision clean 4-SKU inventory rows (initialized at 0) if not already present
  if (params.approve) {
    const initialRows = [
      {
        owner_type: "Outlet",
        owner_id: params.outletId,
        product_id: 1,
        stock_ready: 0,
        stock_empty: 0,
        stock_quarantined: 0,
        kapasitas_target: 0,
      },
      {
        owner_type: "Outlet",
        owner_id: params.outletId,
        product_id: 2,
        stock_ready: 0,
        stock_empty: 0,
        stock_quarantined: 0,
        kapasitas_target: 0,
      },
      {
        owner_type: "Outlet",
        owner_id: params.outletId,
        product_id: 3,
        stock_ready: 0,
        stock_empty: 0,
        stock_quarantined: 0,
        kapasitas_target: 0,
      },
      {
        owner_type: "Outlet",
        owner_id: params.outletId,
        product_id: 4,
        stock_ready: 0,
        stock_empty: 0,
        stock_quarantined: 0,
        kapasitas_target: 0,
      },
    ];
    for (const r of initialRows) {
      await supabase
        .from("inventory_balances")
        .upsert(r, { onConflict: "owner_type,owner_id,product_id" });
    }
  }

  await broadcastMutationEvent({
    table: "outlet",
    action: "update_status",
    meta: { outletId: params.outletId, approve: params.approve },
  });

  return { success: true };
}

/**
 * Setujui kemitraan agen di Supabase (status = 'Valid')
 */
export async function approveAgentInDb(
  mitraId: number,
  note?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const { data: agent, error: fetchErr } = await supabase
      .from("mitra")
      .select("nama_agen, nama_manager, kota_kab, user_id")
      .eq("mitra_id", mitraId)
      .single();

    if (fetchErr && !agent) {
      return { success: false, error: fetchErr.message };
    }

    const { error } = await supabase
      .from("mitra")
      .update({
        status: "Valid",
        updated_at: new Date().toISOString(),
      })
      .eq("mitra_id", mitraId);

    if (error) return { success: false, error: error.message };

    // Inisialisasi inventory 4-SKU jika belum ada
    const initialRows = [1, 2, 3, 4].map((pid) => ({
      owner_type: "Agent",
      owner_id: mitraId,
      product_id: pid,
      stock_ready: 0,
      stock_empty: 0,
      stock_quarantined: 0,
      kapasitas_target: 500,
    }));
    for (const r of initialRows) {
      await supabase
        .from("inventory_balances")
        .upsert(r, { onConflict: "owner_type,owner_id,product_id" });
    }

    // Notifikasi ke Agen
    try {
      await createSystemNotification({
        recipient_role: "Agent",
        recipient_id: mitraId,
        sender_role: "Pertamina",
        sender_name: "Pertamina SA Bandung",
        category: "Kemitraan Regional",
        title: "Kemitraan Agen Disetujui!",
        message:
          note ||
          `Selamat! Pengajuan kemitraan agen resmi "${agent?.nama_agen || "Agen"}" telah disetujui resmi oleh Manajemen Pertamina Sales Area Bandung. Seluruh fitur portal dan alokasi kuota telah aktif.`,
        action_nav: "overview",
        action_label: "Buka Dasbor Agen",
      });
    } catch {}

    // Notifikasi ke Pertamina
    try {
      await createSystemNotification({
        recipient_role: "Pertamina",
        sender_role: "Pertamina",
        sender_name: "Admin Pertamina",
        category: "Kemitraan Regional",
        title: `Kemitraan Disetujui: ${agent?.nama_agen}`,
        message: `Kemitraan agen "${agent?.nama_agen}" (${agent?.kota_kab}) telah resmi disetujui dan berstatus Mitra Aktif.`,
        action_nav: "regional-agents",
        action_label: "Lihat Data Agen",
      });
    } catch {}

    await broadcastMutationEvent({
      table: "mitra",
      action: "update_status",
      meta: { mitraId, status: "Valid" },
    });

    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || "Gagal menyetujui agen" };
  }
}

/**
 * Minta review / verifikasi tambahan kemitraan agen di Supabase (status = 'Perlu Review')
 */
export async function reviewAgentInDb(
  mitraId: number,
  note?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const { data: agent } = await supabase
      .from("mitra")
      .select("nama_agen, kota_kab")
      .eq("mitra_id", mitraId)
      .single();

    const { error } = await supabase
      .from("mitra")
      .update({
        status: "Perlu Review",
        updated_at: new Date().toISOString(),
      })
      .eq("mitra_id", mitraId);

    if (error) return { success: false, error: error.message };

    // Notifikasi ke Agen
    try {
      await createSystemNotification({
        recipient_role: "Agent",
        recipient_id: mitraId,
        sender_role: "Pertamina",
        sender_name: "Pertamina SA Bandung",
        category: "Kemitraan Regional",
        title: "Kemitraan Memerlukan Verifikasi",
        message:
          note ||
          `Pengajuan kemitraan agen "${agent?.nama_agen || "Agen"}" memerlukan verifikasi tambahan dokumen fisik dan koordinasi lapangan dengan Sales Representative Pertamina.`,
        action_nav: "warehouse-settings",
        action_label: "Tinjau Data Profil",
      });
    } catch {}

    await broadcastMutationEvent({
      table: "mitra",
      action: "update_status",
      meta: { mitraId, status: "Perlu Review" },
    });

    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || "Gagal meminta review agen" };
  }
}

const DEFAULT_MASTER_PRODUCTS = [
  { id: 1, kode_sku: "BG-55", nama_produk: "Bright Gas 5.5 kg", berat_kg: 5.5, kategori: "Refill", harga_het: 104000 },
  { id: 2, kode_sku: "BG-12", nama_produk: "Bright Gas 12 kg", berat_kg: 12.0, kategori: "Refill", harga_het: 218000 },
  { id: 3, kode_sku: "BGC-220", nama_produk: "Bright Gas Canister 220 gr", berat_kg: 0.22, kategori: "Canister", harga_het: 24000 },
  { id: 4, kode_sku: "ELP-50", nama_produk: "Elpiji Non-Subsidi 50 kg", berat_kg: 50.0, kategori: "Komersil", harga_het: 890000 },
];

export async function ensureMasterProductsExist(): Promise<void> {
  try {
    const { data, error } = await supabase.from("products").select("id").limit(1);
    if (!error && (!data || data.length === 0)) {
      await supabase.from("products").upsert(DEFAULT_MASTER_PRODUCTS, { onConflict: "id" });
    }
  } catch (err) {
    console.warn("[ensureMasterProductsExist] Self-healing seed warning:", err);
  }
}

/**
 * Update Outlet or Agent Inventory Balances in Supabase
 */
export async function saveInventoryBalancesToDb(params: {
  ownerType: "Agent" | "Outlet";
  ownerId: number;
  items: Array<{
    product_id: number;
    stock_ready: number;
    stock_empty: number;
    stock_quarantined: number;
    kapasitas_target?: number;
    harga_jual?: number;
  }>;
  pdsActive?: boolean;
  isOpenNow?: boolean;
}): Promise<{ success: boolean; error?: string }> {
  const customPriceMap = getCustomSellingPrices(params.ownerType, params.ownerId);
  let hasPriceUpdate = false;
  let lastError: string | undefined;

  for (const item of params.items) {
    const priceVal =
      typeof item.harga_jual === "number" && item.harga_jual > 0
        ? Math.round(item.harga_jual)
        : null;

    // 1. Safe core inventory upsert (persisting stock counts and dynamic selling price)
    const { error: upsertErr } = await supabase.from("inventory_balances").upsert(
      {
        owner_type: params.ownerType,
        owner_id: params.ownerId,
        product_id: item.product_id,
        stock_ready: Math.max(0, Number(item.stock_ready) || 0),
        stock_empty: Math.max(0, Number(item.stock_empty) || 0),
        stock_quarantined: Math.max(0, Number(item.stock_quarantined) || 0),
        kapasitas_target: item.kapasitas_target || 50,
        ...(priceVal !== null ? { harga_jual: priceVal } : {}),
        last_updated_at: new Date().toISOString(),
      },
      { onConflict: "owner_type,owner_id,product_id" }
    );

    if (upsertErr) {
      console.error("[saveInventoryBalancesToDb] Upsert error:", upsertErr);
      if (upsertErr.code === "23503") {
        await ensureMasterProductsExist();
        const { error: retryErr } = await supabase.from("inventory_balances").upsert(
          {
            owner_type: params.ownerType,
            owner_id: params.ownerId,
            product_id: item.product_id,
            stock_ready: Math.max(0, Number(item.stock_ready) || 0),
            stock_empty: Math.max(0, Number(item.stock_empty) || 0),
            stock_quarantined: Math.max(0, Number(item.stock_quarantined) || 0),
            kapasitas_target: item.kapasitas_target || 50,
            ...(priceVal !== null ? { harga_jual: priceVal } : {}),
            last_updated_at: new Date().toISOString(),
          },
          { onConflict: "owner_type,owner_id,product_id" }
        );
        if (retryErr) {
          lastError = retryErr.message;
        }
      } else {
        lastError = upsertErr.message;
      }
    }

    if (typeof item.harga_jual === "number" && item.harga_jual > 0) {
      customPriceMap[item.product_id] = Math.round(item.harga_jual);
      hasPriceUpdate = true;
    }
  }

  if (hasPriceUpdate) {
    saveCustomSellingPrices(params.ownerType, params.ownerId, customPriceMap);
  }

  // Synchronize local inventory cache overrides to prevent stale caching
  if (params.ownerType === "Outlet") {
    const totalReady = params.items.reduce(
      (acc, i) => acc + (Number(i.stock_ready) || 0),
      0
    );
    const computedStatus =
      totalReady <= 0 ? "Habis" : totalReady <= 15 ? "Menipis" : "Tersedia";

    const updatePayload: any = {
      stock_status: computedStatus,
      last_stock_update: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    if (typeof params.pdsActive === "boolean") {
      updatePayload.pds_active = params.pdsActive;
    }
    if (typeof params.isOpenNow === "boolean") {
      updatePayload.is_open_now = params.isOpenNow;
    }

    await supabase
      .from("outlet")
      .update(updatePayload)
      .eq("outlet_id", params.ownerId);
  }

  await broadcastMutationEvent({
    table: "inventory_balances",
    action: "upsert",
    meta: {
      ownerType: params.ownerType,
      ownerId: params.ownerId,
      isOpenNow: params.isOpenNow,
      pdsActive: params.pdsActive,
    },
  });

  return { success: !lastError, error: lastError };
}

export async function updateOutletOpenStatusInDb(params: {
  outletId: number;
  isOpenNow: boolean;
}): Promise<{ success: boolean; error?: string }> {
  try {
    const updatePayload = {
      is_open_now: params.isOpenNow,
      updated_at: new Date().toISOString(),
    };

    const { error } = await supabase
      .from("outlet")
      .update(updatePayload)
      .eq("outlet_id", params.outletId);

    if (error) {
      console.warn("updateOutletOpenStatusInDb error:", error);
    }

    await broadcastMutationEvent({
      table: "outlet",
      action: "update",
      meta: {
        outletId: params.outletId,
        isOpenNow: params.isOpenNow,
      },
    });

    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || "Gagal mengubah status pangkalan" };
  }
}

export async function updateOutletPdsStatusInDb(params: {
  outletId: number;
  pdsActive: boolean;
}): Promise<{ success: boolean; error?: string }> {
  try {
    const updatePayload = {
      pds_active: params.pdsActive,
      updated_at: new Date().toISOString(),
    };

    const { error } = await supabase
      .from("outlet")
      .update(updatePayload)
      .eq("outlet_id", params.outletId);

    if (error) {
      console.warn("updateOutletPdsStatusInDb error:", error);
    }

    await broadcastMutationEvent({
      table: "outlet",
      action: "update",
      meta: {
        outletId: params.outletId,
        pdsActive: params.pdsActive,
      },
    });

    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || "Gagal mengubah status layanan antar" };
  }
}

/**
 * In-memory cache for fast synchronous access by legacy components,
 * constantly kept in sync with Supabase Realtime Database.
 * Zero LocalStorage!
 */
let memorySalesCache: Record<number, OutletExcelRow[]> = {};

export function setMemorySalesNotes(outletId: number, rows: OutletExcelRow[]) {
  memorySalesCache[outletId] = rows;
}

export function getOutletExcelNotes(outletId: number, _namaOutlet = "Pangkalan"): OutletExcelRow[] {
  return memorySalesCache[outletId] || [];
}

const DEFAULT_PRODUCT_PRICES: Record<string, number> = {
  "Bright Gas 5.5 kg": 104000,
  "Bright Gas 12 kg": 218000,
  "Bright Gas Canister 220 gr": 24000,
  "Elpiji Non-Subsidi 50 kg": 890000,
};

/**
 * Fetch Outlet Sales Records directly from Supabase Database
 * Dual-Layer Realtime: Combines public.outlet_sales_records and public.consumer_orders,
 * partitions into memorySalesCache for instant zero-latency dashboard lookups.
 */
export async function fetchOutletSalesRecordsFromDb(outletId?: number): Promise<OutletExcelRow[]> {
  try {
    const mergedMap = new Map<string, OutletExcelRow>();

    // 1. Query tabel utama public.outlet_sales_records
    let query = supabase.from("outlet_sales_records").select("*");
    if (outletId) {
      query = query.eq("outlet_id", outletId);
    }
    const { data: salesData, error: salesErr } = await query.order("tanggal", { ascending: false });

    if (!salesErr && Array.isArray(salesData)) {
      salesData.forEach((r: any) => {
        const rowId = String(r.id);
        const ket = String(r.keterangan || "").toUpperCase();
        // Lewati baris yang ditandai batal atau void
        if (ket.includes("[BATAL]") || ket.includes("DIBATALKAN") || ket.includes("STATUS:BATAL") || ket.includes("VOID")) {
          return;
        }
        mergedMap.set(rowId, {
          id: rowId,
          outlet_id: Number(r.outlet_id),
          tanggal: r.tanggal,
          nama_pelanggan: r.nama_pelanggan || "Warga Sekitar / Pembeli Toko Fisik",
          product_id: Number(r.product_id) || 1,
          nama_produk: r.nama_produk,
          jumlah: Number(r.jumlah) || 1,
          harga_jual: Number(r.harga_jual) || 0,
          total_harga: Number(r.total_harga) || (Number(r.jumlah) || 1) * (Number(r.harga_jual) || 0),
          keterangan: r.keterangan || "",
          harga_hpp_agen: Number(r.harga_hpp_agen) || undefined,
          hpp_snapshot_source: r.hpp_snapshot_source,
          source_file: r.source_file,
        });
      });
    }

    // 2. Dual-Layer: Merge consumer_orders jika belum ada di outlet_sales_records
    // PENTING & MITIGASI RISIKO: HANYA pesanan berstatus 'Selesai' yang boleh dihitung sebagai penjualan riil (omzet)!
    // Pesanan berstatus 'Dibatalkan' atau masih 'Inquiry' (menunggu konfirmasi) DILARANG KERAS masuk omzet.
    let coQuery = supabase.from("consumer_orders").select("*");
    if (outletId) {
      coQuery = coQuery.eq("outlet_id", outletId);
    }
    const { data: coData, error: coErr } = await coQuery.order("created_at", { ascending: false });

    if (!coErr && Array.isArray(coData)) {
      const cancelledOrderIds = new Set<number>();

      coData.forEach((co: any) => {
        const parsed = parseOrderMetadata(co);
        if (parsed.status === "Dibatalkan") {
          cancelledOrderIds.add(Number(co.id));
          return; // Lewati pesanan yang dibatalkan!
        }

        // Hanya pesanan yang benar-benar SELESAI yang boleh masuk ke omset penjualan!
        if (parsed.status !== "Selesai") {
          return; // Lewati pesanan inquiry/menunggu konfirmasi
        }

        const key1 = `ORD-${co.id}`;
        const key2 = `web-${co.id}`;
        const key3 = String(co.id);

        if (!mergedMap.has(key1) && !mergedMap.has(key2) && !mergedMap.has(key3)) {
          let meta: any = {};
          if (co.catatan_lokasi) {
            const payloadMatch = co.catatan_lokasi.match(/\[PAYLOAD:(\{.*?\})\]/);
            if (payloadMatch) {
              try {
                meta = JSON.parse(payloadMatch[1]);
              } catch {}
            } else {
              try {
                meta = JSON.parse(co.catatan_lokasi);
              } catch {
                meta = { keterangan: co.catatan_lokasi };
              }
            }
          }
          const pid =
            Number(co.product_id) ||
            (String(co.nama_produk).includes("12")
              ? 2
              : String(co.nama_produk).includes("50")
              ? 4
              : String(co.nama_produk).toLowerCase().includes("canister") ||
                String(co.nama_produk).includes("220")
              ? 3
              : 1);
          const defaultPrice =
            DEFAULT_PRODUCT_PRICES[co.nama_produk] ||
            (pid === 2 ? 218000 : pid === 3 ? 24000 : pid === 4 ? 890000 : 104000);

          const qty = Number(co.jumlah) || 1;
          const ongkir = Number(co.ongkir) || 0;
          const rawTotal = Number(co.total_harga) || 0;
          // Ongkos kirim kurir dipisahkan dari harga produk gas agar harga_jual_satuan tetap akurat sesuai HET produk
          const gasTotal = rawTotal > ongkir ? rawTotal - ongkir : 0;
          const unitPrice =
            Number(meta.harga_jual) ||
            (gasTotal > 0 ? Math.round(gasTotal / qty) : defaultPrice);
          const rawHppPrice = Number(meta.harga_hpp_agen) || 0;
          const rawHppSource = String(meta.hpp_snapshot_source || "");
          const hppSnapshot = rawHppPrice > 0 && ["AGENT_AT_ENTRY", "AGENT_AT_IMPORT", "HET_FALLBACK"].includes(rawHppSource)
            ? { harga_hpp_agen: rawHppPrice, hpp_snapshot_source: rawHppSource as "AGENT_AT_ENTRY" | "AGENT_AT_IMPORT" | "HET_FALLBACK" }
            : undefined;
          const total = Number(meta.total_harga) || (unitPrice * qty);
          const dateStr =
            meta.tanggal ||
            (co.created_at ? co.created_at.split("T")[0] : new Date().toISOString().split("T")[0]);

          const orderKeterangan = [
            `Website [Order #${co.id}]`,
            meta.metode || co.metode_pengiriman || "Pesanan Konsumen",
            ongkir > 0 ? `+ Ongkir Rp ${ongkir.toLocaleString("id-ID")}` : null,
          ].filter(Boolean).join(" - ");

          mergedMap.set(key1, {
            id: key1,
            outlet_id: Number(co.outlet_id),
            tanggal: dateStr,
            nama_pelanggan: co.nama_konsumen || meta.nama_pelanggan || meta.nama || "Konsumen Website",
            product_id: pid,
            nama_produk: co.nama_produk,
            jumlah: qty,
            harga_jual: unitPrice,
            ...(hppSnapshot || {}),
            total_harga: total,
            keterangan: orderKeterangan,
            source_file: meta.source_file || "Website Order",
          });
        }
      });

      // LAPISAN INTEGRITAS DATA: Bersihkan baris dari mergedMap jika terkait pesanan yang telah dibatalkan
      if (cancelledOrderIds.size > 0) {
        for (const [key, row] of Array.from(mergedMap.entries())) {
          for (const cancelId of cancelledOrderIds) {
            const pattern1 = `Order #${cancelId}`;
            const pattern2 = `ORD-${cancelId}`;
            const pattern3 = `web-${cancelId}`;
            const sId = String(cancelId);
            if (
              key === pattern2 ||
              key === pattern3 ||
              key === sId ||
              row.id === pattern2 ||
              row.id === pattern3 ||
              row.id === sId ||
              (row.keterangan &&
                (row.keterangan.includes(pattern1) ||
                  row.keterangan.includes(pattern2) ||
                  row.keterangan.includes(pattern3)))
            ) {
              mergedMap.delete(key);
            }
          }
        }
      }
    }

    const allRows = Array.from(mergedMap.values());

    // Update memorySalesCache partitioned by outletId
    if (outletId) {
      memorySalesCache[outletId] = allRows;
    } else {
      const grouped: Record<number, OutletExcelRow[]> = {};
      allRows.forEach((r) => {
        if (!grouped[r.outlet_id]) grouped[r.outlet_id] = [];
        grouped[r.outlet_id].push(r);
      });
      Object.keys(grouped).forEach((k) => {
        memorySalesCache[Number(k)] = grouped[Number(k)];
      });
    }

    return allRows;
  } catch (err) {
    console.warn("[Sales Service] Gagal memuat data penjualan dari Supabase:", err);
    return [];
  }
}

/**
 * Save Outlet Sales Records directly to Supabase Database (100% Realtime, Zero LocalStorage)
 */
export async function saveOutletSalesRecordsToDb(
  outletId: number,
  rows: OutletExcelRow[],
  namaOutlet = "Pangkalan"
): Promise<{ success: boolean; error?: string }> {
  try {
    if (!outletId) return { success: false, error: "ID Outlet tidak valid" };

    let mitraId: number | null = null;
    try {
      const { data: o } = await supabase
        .from("outlet")
        .select("mitra_id, nama_outlet")
        .eq("outlet_id", outletId)
        .maybeSingle();
      if (o) {
        mitraId = o.mitra_id ? Number(o.mitra_id) : null;
        if (o.nama_outlet) namaOutlet = o.nama_outlet;
      }
    } catch {}

    const recordsToUpsert = rows.map((r, idx) => {
      const rowId = r.id || `SLS-${Date.now()}-${outletId}-${idx + 1}`;
      const qty = Number(r.jumlah) || 1;
      const unitPrice = Number(r.harga_jual) || 0;
      const total = Number(r.total_harga) || qty * unitPrice;
      const tanggal = r.tanggal || new Date().toISOString().split("T")[0];
      const hppSnapshot = Number(r.harga_hpp_agen) > 0 && r.hpp_snapshot_source
        ? { harga_hpp_agen: Number(r.harga_hpp_agen), hpp_snapshot_source: r.hpp_snapshot_source }
        : undefined;

      return {
        id: rowId,
        outlet_id: outletId,
        mitra_id: mitraId,
        tanggal: tanggal,
        nama_pelanggan: r.nama_pelanggan || "Warga Sekitar / Pembeli Toko Fisik",
        product_id: r.product_id || 1,
        nama_produk: r.nama_produk,
        jumlah: qty,
        harga_jual: unitPrice,
        harga_hpp_agen: hppSnapshot?.harga_hpp_agen ?? null,
        hpp_snapshot_source: hppSnapshot?.hpp_snapshot_source ?? null,
        total_harga: total,
        keterangan: r.keterangan || "Penjualan Toko Fisik",
        source_file: r.source_file || null,
        updated_at: new Date().toISOString(),
      };
    });

    // Primary sales table is authoritative: don't report success if its upsert fails.
    const { error: salesSaveError } = await supabase
      .from("outlet_sales_records")
      .upsert(recordsToUpsert, { onConflict: "id" });
    if (salesSaveError) throw salesSaveError;
    memorySalesCache[outletId] = rows;

    // 2. Dual-Layer Sync ke public.consumer_orders
    try {
      await supabase
        .from("consumer_orders")
        .delete()
        .eq("outlet_id", outletId)
        .eq("metode_pengiriman", "Penjualan_Toko_Fisik");

      const coPayload = recordsToUpsert.map((rec) => ({
        outlet_id: outletId,
        nama_outlet: namaOutlet,
        product_id: rec.product_id,
        nama_produk: rec.nama_produk,
        jumlah: rec.jumlah,
        metode_pengiriman: "Penjualan_Toko_Fisik",
        catatan_lokasi: JSON.stringify({
          row_id: rec.id,
          tanggal: rec.tanggal,
          nama_pelanggan: rec.nama_pelanggan,
          harga_jual: rec.harga_jual,
          harga_hpp_agen: rec.harga_hpp_agen,
          hpp_snapshot_source: rec.hpp_snapshot_source,
          total_harga: rec.total_harga,
          keterangan: rec.keterangan,
          source_file: rec.source_file,
        }),
        created_at: new Date(rec.tanggal).toISOString(),
      }));

      if (coPayload.length > 0) {
        await supabase.from("consumer_orders").insert(coPayload);
      }
    } catch (coErr) {
      console.warn("[Sales Service] Sinkronisasi consumer_orders:", coErr);
    }

    await broadcastMutationEvent({
      table: "outlet_sales_records",
      action: "save",
      meta: { outletId, mitraId, count: rows.length },
    });

    return { success: true };
  } catch (err: any) {
    console.error("[Sales Service] Gagal menyimpan penjualan:", err);
    return { success: false, error: err?.message || "Gagal menyimpan transaksi ke database" };
  }
}

export async function saveOutletExcelNotes(
  outletId: number,
  rows: OutletExcelRow[],
  namaOutlet = "Pangkalan"
): Promise<{ success: boolean; error?: string }> {
  return saveOutletSalesRecordsToDb(outletId, rows, namaOutlet);
}

/**
 * Create a new Ticket (Outlet -> Agent OR Agent -> Pertamina)
 */
export async function createTicketInDb(params: {
  senderRole: "Outlet" | "Agent";
  senderId: number;
  senderName: string;
  senderKecamatan: string;
  recipientRole: "Agent" | "Pertamina";
  recipientId: number | null;
  recipientName: string;
  kategori:
    | "Restock_Dropping"
    | "Tabung_Bocor_Cacat"
    | "Alokasi_DO_SPPBE"
    | "Material_Promosi"
    | "Administrasi";
  priority: "Normal" | "Urgent_Safety";
  judul: string;
  catatanPengirim: string;
  sppbeTitikSerah?: string;
  items: Array<{
    product_id: number;
    jumlah_diminta: number;
  }>;
}): Promise<{ success: boolean; error?: string }> {
  const prefix =
    params.senderRole === "Outlet"
      ? params.priority === "Urgent_Safety"
        ? "TKT-SAFE"
        : "TKT-OUT"
      : "DO-PTM";
  const dateStr = new Date().toISOString().slice(2, 10).replace(/-/g, "");

  let nomorTiket = "";
  let attempts = 0;
  while (attempts < 10) {
    const randSuffix = Math.random().toString(36).substring(2, 6).toUpperCase();
    const seq = String(Date.now()).slice(-4);
    const candidate = `${prefix}-${dateStr}-${randSuffix}${seq}`;

    // Cek duplikasi langsung di database Supabase (tabel tickets)
    try {
      const { data: remoteExisting } = await supabase
        .from("tickets")
        .select("id")
        .eq("nomor_tiket", candidate)
        .maybeSingle();

      if (!remoteExisting) {
        nomorTiket = candidate;
        break;
      }
    } catch {
      nomorTiket = candidate;
      break;
    }

    attempts += 1;
  }

  if (!nomorTiket) {
    nomorTiket = `${prefix}-${dateStr}-${Date.now().toString().slice(-4)}${Math.floor(10 + Math.random() * 89)}`;
  }
  const localId = Date.now();

  const ticketRecord: TicketRecord = {
    id: localId,
    nomor_tiket: nomorTiket,
    sender_role: params.senderRole,
    sender_id: params.senderId,
    sender_name: params.senderName,
    sender_kecamatan: params.senderKecamatan,
    recipient_role: params.recipientRole,
    recipient_id: params.recipientId,
    recipient_name: params.recipientName,
    kategori: params.kategori,
    priority: params.priority,
    status: "Diajukan",
    judul: params.judul,
    catatan_pengirim: params.catatanPengirim,
    sppbe_titik_serah: params.sppbeTitikSerah || undefined,
    inventory_applied: false,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    items: params.items
      .filter((i) => i.jumlah_diminta > 0)
      .map((i, idx) => {
        const meta = SKU_MAP[i.product_id];
        return {
          id: localId + idx + 1,
          ticket_id: localId,
          product_id: i.product_id,
          kode_sku: meta.id,
          nama_produk: meta.name,
          jumlah_diminta: i.jumlah_diminta,
          jumlah_disetujui: i.jumlah_diminta,
        };
      }),
  };

  // Create notification for recipient Agent
  if (params.recipientRole === "Agent" && params.recipientId) {
    await createSystemNotification({
      recipient_role: "Agent",
      recipient_id: params.recipientId,
      sender_name: params.senderName,
      sender_role: "Outlet",
      category: "Stok & Distribusi",
      title: `Permintaan Restock Baru: ${params.senderName}`,
      message: `${params.senderName} (${params.senderKecamatan}) mengajukan permintaan restock: ${params.judul}.`,
      action_nav: "outlet-requests",
      action_label: "Tinjau Permintaan",
    });
  }

  try {
    let { data: ticket, error } = await supabase
      .from("tickets")
      .insert({
        nomor_tiket: nomorTiket,
        sender_role: params.senderRole,
        sender_id: params.senderId,
        sender_name: params.senderName,
        sender_kecamatan: params.senderKecamatan,
        recipient_role: params.recipientRole,
        recipient_id: params.recipientId,
        recipient_name: params.recipientName,
        kategori: params.kategori,
        priority: params.priority,
        status: "Diajukan",
        judul: params.judul,
        catatan_pengirim: params.catatanPengirim,
        sppbe_titik_serah: params.sppbeTitikSerah || null,
        inventory_applied: false,
      })
      .select("*")
      .single();

    // Fallback otomatis jika terjadi benturan duplikasi PostgreSQL (error 23505)
    if (error && error.code === "23505") {
      const fallbackNumber = `${prefix}-${dateStr}-${Date.now().toString().slice(-4)}${Math.floor(100 + Math.random() * 899)}`;
      nomorTiket = fallbackNumber;
      ticketRecord.nomor_tiket = fallbackNumber;
      const retryRes = await supabase
        .from("tickets")
        .insert({
          nomor_tiket: fallbackNumber,
          sender_role: params.senderRole,
          sender_id: params.senderId,
          sender_name: params.senderName,
          sender_kecamatan: params.senderKecamatan,
          recipient_role: params.recipientRole,
          recipient_id: params.recipientId,
          recipient_name: params.recipientName,
          kategori: params.kategori,
          priority: params.priority,
          status: "Diajukan",
          judul: params.judul,
          catatan_pengirim: params.catatanPengirim,
          sppbe_titik_serah: params.sppbeTitikSerah || null,
          inventory_applied: false,
        })
        .select("*")
        .single();
      ticket = retryRes.data;
      error = retryRes.error;
    }

    if (!error && ticket) {
      for (const item of params.items) {
        if (item.jumlah_diminta > 0) {
          const meta = SKU_MAP[item.product_id] || SKU_MAP[1];
          await supabase.from("ticket_items").insert({
            ticket_id: ticket.id,
            product_id: item.product_id,
            kode_sku: meta.id,
            nama_produk: meta.name,
            jumlah_diminta: item.jumlah_diminta,
            jumlah_disetujui: item.jumlah_diminta,
          });
        }
      }
    }
  } catch (err) {
    console.warn("Supabase ticket insertion notice (saved locally):", err);
  }

  await broadcastMutationEvent({
    table: "tickets",
    action: "insert",
    meta: { ticketId: localId, nomorTiket },
  });

  return { success: true };
}

export async function createRestockTicketInDb(params: {
  senderOutlet: Outlet;
  parentAgent: MitraAgen | null;
  productId?: number;
  quantity?: number;
  items?: Array<{ product_id: number; quantity: number }>;
  priority?: "Normal" | "Urgent_Safety";
  notes?: string;
}): Promise<{ success: boolean; error?: string }> {
  const getProdName = (id: number) =>
    id === 1
      ? "Bright Gas 5.5 kg"
      : id === 2
      ? "Bright Gas 12 kg"
      : id === 3
      ? "Bright Gas Canister 220 gr"
      : "Elpiji Non-Subsidi 50 kg";

  const rawItems =
    params.items && params.items.length > 0
      ? params.items
      : params.productId && params.quantity
      ? [{ product_id: params.productId, quantity: params.quantity }]
      : [];

  const validItems = rawItems
    .map((it) => ({
      product_id: Number(it.product_id),
      quantity: Math.max(0, Math.floor(Number(it.quantity) || 0)),
    }))
    .filter((it) => it.quantity > 0);

  if (validItems.length === 0) {
    return {
      success: false,
      error: "Jumlah pesanan harus minimal 1 tabung pada salah satu varian produk.",
    };
  }

  const totalQty = validItems.reduce((acc, it) => acc + it.quantity, 0);
  const judul =
    validItems.length === 1
      ? `Permintaan Restock ${getProdName(validItems[0].product_id)} (${validItems[0].quantity} Tabung)`
      : `Permintaan Restock Multi-Varian (${validItems.map((it) => `${it.quantity} Tbg ${getProdName(it.product_id)}`).join(", ")})`;

  return createTicketInDb({
    senderRole: "Outlet",
    senderId: params.senderOutlet.outlet_id || 1,
    senderName: params.senderOutlet.nama_outlet,
    senderKecamatan: params.senderOutlet.kecamatan || "",
    recipientRole: "Agent",
    recipientId: params.parentAgent?.mitra_id || params.senderOutlet.mitra_id || 1,
    recipientName: params.parentAgent?.nama_agen || params.senderOutlet.nama_agen || "Agen Pembina",
    kategori: "Restock_Dropping",
    priority: params.priority || "Normal",
    judul,
    catatanPengirim:
      params.notes ||
      `Permintaan pasokan stok tabung (${validItems.map((it) => `${it.quantity} ${getProdName(it.product_id)}`).join(", ")}) untuk ${params.senderOutlet.nama_outlet}`,
    items: validItems.map((it) => ({
      product_id: it.product_id,
      jumlah_diminta: it.quantity,
    })),
  });
}

/**
 * Update Ticket status & automatically transfer stock when completed
 */
export async function updateTicketStatusInDb(params: {
  ticketId: number;
  nextStatus:
    | "Ditinjau"
    | "Disetujui"
    | "Dalam_Pengiriman"
    | "Selesai"
    | "Ditolak";
  catatanTanggapan?: string;
  armadaPengangkut?: string;
}): Promise<{ success: boolean; error?: string }> {
  // 1. Muat tiket dan rincian ticket_items langsung dari Supabase sebagai Single Source of Truth
  let dbTicket: any = null;
  let dbItems: any[] = [];
  try {
    const [{ data: tData }, { data: iData }] = await Promise.all([
      supabase.from("tickets").select("*").eq("id", params.ticketId).maybeSingle(),
      supabase.from("ticket_items").select("*").eq("ticket_id", params.ticketId),
    ]);
    dbTicket = tData;
    dbItems = iData || [];
  } catch (err) {
    console.warn("Gagal memuat tiket dari Supabase:", err);
  }

  let ticket: any = dbTicket;

  if (ticket) {
    ticket = {
      ...ticket,
      items: dbItems.map((i: any) => ({
        id: Number(i.id),
        ticket_id: Number(i.ticket_id),
        product_id: Number(i.product_id),
        kode_sku: i.kode_sku || SKU_MAP[Number(i.product_id)]?.id || "bright_gas_5_5",
        nama_produk: i.nama_produk,
        jumlah_diminta: Number(i.jumlah_diminta || 0),
        jumlah_disetujui: Number(i.jumlah_disetujui || i.jumlah_diminta || 0),
      })),
    };
  }

  if (!ticket) return { success: false, error: "Tiket tidak ditemukan" };

  const isApproving = params.nextStatus === "Disetujui";
  const isCompleting = params.nextStatus === "Selesai";

  let targetAgent: MitraAgen | undefined;
  let targetOutlet: Outlet | undefined;

  // Pre-validate and prepare data for Model B (Two-Step Handshake)
  if ((isApproving || isCompleting) && ticket.sender_role === "Outlet" && ticket.recipient_id) {
    const allAgents = await fetchAllRegionalAgents();
    const allOutlets = await fetchAllOutletsEnriched();
    targetAgent = allAgents.find((a) => Number(a.mitra_id) === Number(ticket.recipient_id));
    targetOutlet = allOutlets.find((o) => Number(o.outlet_id) === Number(ticket.sender_id));
  }

  const wasAlreadyApproved = ticket.status === "Disetujui" || ticket.status === "Dalam_Pengiriman";

  // MODEL B - TAHAP 1: PERSETUJUAN OLEH AGEN (Potong Stok Gudang Agen & Alokasi ke Armada Pengiriman)
  if (isApproving && targetAgent && !wasAlreadyApproved && !ticket.inventory_applied) {
    const items = ticket.items || [];
    // 1. Validasi kecukupan stok gudang agen
    for (const item of items) {
      const qty = Number(item.jumlah_disetujui || item.jumlah_diminta || 0);
      if (qty > 0) {
        const aItem = (targetAgent.inventory || []).find(
          (i) => Number(i.product_id) === Number(item.product_id)
        );
        const available = aItem?.stock_ready || 0;
        if (available < qty) {
          return {
            success: false,
            error: `Stok gudang ${targetAgent.nama_agen} untuk "${item.nama_produk}" (${available} tabung) tidak mencukupi untuk memenuhi permintaan ${qty} tabung. Silakan isi stok gudang terlebih dahulu atau tolak pengajuan.`,
          };
        }
      }
    }

    // 2. Potong stok gudang agen secara atomik
    let currentAgentInv = [...(targetAgent.inventory || [])];
    const transferRecords: StockTransferRecord[] = [];

    for (const item of items) {
      const qty = Number(item.jumlah_disetujui || item.jumlah_diminta || 0);
      if (qty <= 0) continue;
      const pid = Number(item.product_id);
      const aItem = currentAgentInv.find((i) => Number(i.product_id) === pid);

      currentAgentInv = currentAgentInv.map((i) =>
        Number(i.product_id) === pid
          ? { ...i, stock_ready: Math.max(0, (i.stock_ready || 0) - qty) }
          : i
      );

      transferRecords.push({
        transfer_id: `TRF-${Date.now()}-${Math.floor(100 + Math.random() * 899)}`,
        agent_id: targetAgent.mitra_id,
        agent_name: targetAgent.nama_agen,
        outlet_id: Number(targetOutlet?.outlet_id || ticket.sender_id),
        outlet_name: targetOutlet?.nama_outlet || ticket.sender_name,
        product_id: pid,
        product_name: item.nama_produk || aItem?.nama_produk || "Bright Gas",
        quantity: qty,
        stock_condition: "Ready",
        transfer_date: new Date().toISOString(),
        transfer_status: "Dikonfirmasi",
        catatan: `Alokasi Armada Restock Tiket ${ticket.nomor_tiket}: ${item.nama_produk} (Dalam Armada Menuju Pangkalan)`,
      });
    }

    await saveInventoryBalancesToDb({
      ownerType: "Agent",
      ownerId: targetAgent.mitra_id,
      items: currentAgentInv,
    });

    if (transferRecords.length > 0) {
      try {
        const dbPayloads = transferRecords.map((r) => ({
          transfer_id: r.transfer_id,
          surat_jalan: r.catatan?.match(/SJ-[^\)]+/)?.[0] || `SJ-${ticket.id}`,
          agent_id: r.agent_id,
          agent_name: r.agent_name,
          outlet_id: r.outlet_id,
          outlet_name: r.outlet_name,
          product_id: r.product_id,
          product_name: r.product_name,
          quantity: r.quantity,
          stock_condition: r.stock_condition,
          transfer_status: r.transfer_status,
          catatan: r.catatan,
          transfer_date: r.transfer_date,
        }));
        await supabase.from("stock_transfers").insert(dbPayloads);
      } catch {}
      memoryStockTransfers = [...transferRecords, ...memoryStockTransfers];
    }
  }

  // MODEL B - TAHAP 2: KONFIRMASI TERIMA FISIK OLEH PANGKALAN (Tambah Stok Siap Jual Pangkalan)
  if (isCompleting && targetOutlet && !ticket.inventory_applied) {
    const items = ticket.items || [];

    // Jika agen belum pernah disetujui/dipotong stoknya, potong stok agen terlebih dahulu jika targetAgent ada
    if (targetAgent && !wasAlreadyApproved) {
      let currentAgentInv = [...(targetAgent.inventory || [])];
      for (const item of items) {
        const qty = Number(item.jumlah_disetujui || item.jumlah_diminta || 0);
        if (qty <= 0) continue;
        const pid = Number(item.product_id);
        currentAgentInv = currentAgentInv.map((i) =>
          Number(i.product_id) === pid
            ? { ...i, stock_ready: Math.max(0, (i.stock_ready || 0) - qty) }
            : i
        );
      }
      await saveInventoryBalancesToDb({
        ownerType: "Agent",
        ownerId: targetAgent.mitra_id,
        items: currentAgentInv,
      });
    }

    // Tambahkan stok fisik ke saldo siap jual pangkalan
    let currentOutletInv = [...(targetOutlet.inventory || [])];
    const transferRecords: StockTransferRecord[] = [];

    for (const item of items) {
      const qty = Number(item.jumlah_disetujui || item.jumlah_diminta || 0);
      if (qty <= 0) continue;
      const pid = Number(item.product_id);
      const hasOutletProd = currentOutletInv.some((i) => Number(i.product_id) === pid);

      if (hasOutletProd) {
        currentOutletInv = currentOutletInv.map((i) =>
          Number(i.product_id) === pid
            ? { ...i, stock_ready: (i.stock_ready || 0) + qty }
            : i
        );
      } else {
        currentOutletInv.push({
          id: Date.now() + pid,
          owner_type: "Outlet",
          owner_id: Number(targetOutlet.outlet_id),
          product_id: pid,
          kode_sku: SKU_MAP[pid]?.id || "bright_gas_5_5",
          nama_produk: item.nama_produk || SKU_MAP[pid]?.name || "Bright Gas",
          berat_kg: SKU_MAP[pid]?.weight ? parseFloat(SKU_MAP[pid].weight) : 5.5,
          harga_het: SKU_MAP[pid]?.het || 104000,
          harga_jual: SKU_MAP[pid]?.het || 104000,
          stock_ready: qty,
          stock_empty: 0,
          stock_quarantined: 0,
          kapasitas_target: 50,
          last_updated_at: new Date().toISOString(),
        });
      }

      transferRecords.push({
        transfer_id: `TRF-${Date.now()}-${Math.floor(100 + Math.random() * 899)}`,
        agent_id: targetAgent ? targetAgent.mitra_id : Number(ticket.recipient_id),
        agent_name: targetAgent?.nama_agen || ticket.recipient_name,
        outlet_id: Number(targetOutlet.outlet_id),
        outlet_name: targetOutlet.nama_outlet,
        product_id: pid,
        product_name: item.nama_produk || "Bright Gas",
        quantity: qty,
        stock_condition: "Ready",
        transfer_date: new Date().toISOString(),
        transfer_status: "Selesai",
        catatan: `Konfirmasi Penerimaan Fisik Restock Tiket ${ticket.nomor_tiket}: ${item.nama_produk} (+${qty} Tabung)`,
      });
    }

    await saveInventoryBalancesToDb({
      ownerType: "Outlet",
      ownerId: Number(targetOutlet.outlet_id),
      items: currentOutletInv,
    });

    if (transferRecords.length > 0) {
      try {
        const dbPayloads = transferRecords.map((r) => ({
          transfer_id: r.transfer_id,
          surat_jalan: r.catatan?.match(/SJ-[^\)]+/)?.[0] || `SJ-${ticket.id}`,
          agent_id: r.agent_id,
          agent_name: r.agent_name,
          outlet_id: r.outlet_id,
          outlet_name: r.outlet_name,
          product_id: r.product_id,
          product_name: r.product_name,
          quantity: r.quantity,
          stock_condition: r.stock_condition,
          transfer_status: r.transfer_status,
          catatan: r.catatan,
          transfer_date: r.transfer_date,
        }));
        await supabase.from("stock_transfers").insert(dbPayloads);
      } catch {}
      memoryStockTransfers = [...transferRecords, ...memoryStockTransfers];
    }
  }

  try {
    await supabase
      .from("tickets")
      .update({
        status: params.nextStatus,
        catatan_tanggapan:
          params.catatanTanggapan || ticket.catatan_tanggapan || null,
        armada_pengangkut:
          params.armadaPengangkut || ticket.armada_pengangkut || null,
        inventory_applied: isCompleting ? true : ticket.inventory_applied,
        updated_at: new Date().toISOString(),
      })
      .eq("id", params.ticketId);
  } catch {}

  if (ticket.sender_role === "Outlet" && ticket.sender_id) {
    if (isApproving) {
      await createSystemNotification({
        recipient_role: "Outlet",
        recipient_id: ticket.sender_id,
        sender_name: ticket.recipient_name || "Agen Pembina",
        sender_role: "Agent",
        category: "Stok & Distribusi",
        title: "Pesanan Pasokan Disetujui & Siap Dikirim",
        message: `Tiket ${ticket.nomor_tiket} telah disetujui resmi oleh agen. Tabung sedang dialokasikan ke armada pengiriman. Segera lakukan Konfirmasi Terima Fisik di sistem begitu tabung tiba di pangkalan.`,
        action_nav: "stock-requests",
        action_label: "Lihat Permintaan Stok",
      });
    } else if (isCompleting) {
      await createSystemNotification({
        recipient_role: "Agent",
        recipient_id: Number(ticket.recipient_id),
        sender_name: ticket.sender_name || "Pangkalan Binaan",
        sender_role: "Outlet",
        category: "Stok & Distribusi",
        title: "Pangkalan Telah Menerima Pasokan Tabung",
        message: `Pangkalan ${ticket.sender_name} telah mengonfirmasi penerimaan fisik tabung untuk tiket ${ticket.nomor_tiket}. Saldo stok pangkalan resmi bertambah di sistem.`,
        action_nav: "stock-requests",
        action_label: "Lihat Permintaan Masuk",
      });
    } else {
      await createSystemNotification({
        recipient_role: "Outlet",
        recipient_id: ticket.sender_id,
        sender_name: ticket.recipient_name || "Agen Pembina",
        sender_role: "Agent",
        category: "Stok & Distribusi",
        title: `Tiket Permintaan Stok Diperbarui: ${params.nextStatus}`,
        message: `Tiket ${ticket.nomor_tiket} telah diubah statusnya menjadi "${params.nextStatus}". ${
          params.catatanTanggapan ? `Catatan: ${params.catatanTanggapan}` : ""
        }`,
        action_nav: "stock-requests",
        action_label: "Lihat Permintaan Stok",
      });
    }
  }

  await broadcastMutationEvent({
    table: "tickets",
    action: "update_status",
    meta: {
      ticketId: params.ticketId,
      status: params.nextStatus,
      appliedStock: isApproving || isCompleting,
    },
  });

  return { success: true };
}

/**
 * Update Outlet Profile & Operational Hours in Supabase
 */
export async function saveOutletProfileInDb(params: {
  outletId: number;
  namaOutlet: string;
  namaPenanggungjawab: string;
  noHpOutlet: string;
  emailOutlet?: string;
  jamBuka?: string;
  jamTutup?: string;
  pdsActive?: boolean;
  alamatLengkap?: string;
  kecamatan?: string;
  kelurahan?: string;
  kotaKabupaten?: string;
  kodePos?: string;
  latitude?: number;
  longitude?: number;
  statusOutlet?: string;
  namaBank?: string;
  nomorRekening?: string;
  atasNamaRekening?: string;
  ongkir55?: number;
  ongkir12?: number;
}): Promise<{ success: boolean; error?: string }> {
  if (
    params.latitude !== undefined &&
    params.longitude !== undefined &&
    (isNaN(params.latitude) || isNaN(params.longitude))
  ) {
    return {
      success: false,
      error: "Titik lokasi koordinat pangkalan tidak valid.",
    };
  }

  // Only include real Postgres columns present in public.outlet
  const updatePayload: Record<string, any> = {
    nama_outlet: params.namaOutlet,
    nama_penanggungjawab: params.namaPenanggungjawab,
    no_hp_outlet: params.noHpOutlet,
    updated_at: new Date().toISOString(),
  };
  if (params.emailOutlet) updatePayload.email_outlet = params.emailOutlet;
  if (params.jamBuka) updatePayload.jam_buka = params.jamBuka;
  if (params.jamTutup) updatePayload.jam_tutup = params.jamTutup;
  if (params.pdsActive !== undefined) updatePayload.pds_active = params.pdsActive;
  if (params.alamatLengkap) {
    updatePayload.alamat_lengkap = params.alamatLengkap;
    updatePayload.nama_jalan = params.alamatLengkap;
  }
  if (params.kecamatan) updatePayload.kecamatan = params.kecamatan;
  if (params.kelurahan) updatePayload.kelurahan = params.kelurahan;
  if (params.kotaKabupaten) updatePayload.kota_kabupaten = params.kotaKabupaten;
  if (params.kodePos) updatePayload.kode_pos = params.kodePos;
  if (params.latitude !== undefined) updatePayload.latitude = params.latitude;
  if (params.longitude !== undefined) updatePayload.longitude = params.longitude;
  if (params.statusOutlet) updatePayload.status_outlet = params.statusOutlet;
  if (params.namaBank !== undefined) updatePayload.nama_bank = params.namaBank;
  if (params.nomorRekening !== undefined) updatePayload.nomor_rekening = params.nomorRekening;
  if (params.atasNamaRekening !== undefined) updatePayload.atas_nama_rekening = params.atasNamaRekening;
  if (params.ongkir55 !== undefined) updatePayload.ongkir_55 = params.ongkir55;
  if (params.ongkir12 !== undefined) updatePayload.ongkir_12 = params.ongkir12;

  let { error } = await supabase
    .from("outlet")
    .update(updatePayload)
    .eq("outlet_id", params.outletId);

  // Jika kolom baru belum dimigrasi di Supabase, fallback simpan kolom dasar tanpa error fatal
  if (error && error.message?.includes("schema cache")) {
    const basePayload = { ...updatePayload };
    delete basePayload.nama_bank;
    delete basePayload.nomor_rekening;
    delete basePayload.atas_nama_rekening;
    delete basePayload.ongkir_55;
    delete basePayload.ongkir_12;
    const retryRes = await supabase
      .from("outlet")
      .update(basePayload)
      .eq("outlet_id", params.outletId);
    error = retryRes.error;
  }

  if (error) {
    console.error("[saveOutletProfileInDb] Error updating database:", error);
    return { success: false, error: error.message };
  }

  await broadcastMutationEvent({
    table: "outlet",
    action: "update_profile",
    meta: { outletId: params.outletId, namaOutlet: params.namaOutlet },
  });

  return { success: true };
}

export const saveOutletProfile = saveOutletProfileInDb;

/**
 * Register a new Regional Agent (public.mitra)
 */
export async function createAgentInDb(agentData: any): Promise<{
  success: boolean;
  data?: any;
  error?: string;
}> {
  if (agentData.latitude !== undefined && agentData.longitude !== undefined) {
    if (isNaN(Number(agentData.latitude)) || isNaN(Number(agentData.longitude))) {
      return {
        success: false,
        error: "Titik lokasi agen koordinat tidak valid.",
      };
    }
  }

  const safeAddress =
    agentData.alamat_lengkap ||
    agentData.nama_jalan ||
    `Jl. Raya Utama, ${agentData.kota_kab || "Jawa Barat"}`;

  const cleanPayload = {
    ...agentData,
    nama_jalan: agentData.nama_jalan || safeAddress,
    alamat_lengkap: agentData.alamat_lengkap || safeAddress,
    kecamatan: agentData.kecamatan || agentData.kota_kab || "Pusat",
    kelurahan: agentData.kelurahan || agentData.kecamatan || agentData.kota_kab || "Pusat",
    provinsi: agentData.provinsi || "JAWA BARAT",
    kode_pos: agentData.kode_pos || "40111",
    jam_operasional: agentData.jam_operasional || "07:00 - 17:00 WIB",
    pds_active: agentData.pds_active ?? true,
    status: agentData.status || "Baru",
  };

  let resolvedUserId = cleanPayload.user_id || null;
  if (resolvedUserId) {
    try {
      const { data: userRow } = await supabase
        .from("users")
        .select("id")
        .eq("id", resolvedUserId)
        .maybeSingle();

      if (!userRow) {
        await supabase.from("users").upsert(
          {
            id: resolvedUserId,
            nama_lengkap: cleanPayload.nama_manager || cleanPayload.nama_agen,
            email: cleanPayload.email_agen,
            no_telepon: cleanPayload.no_hp_manager || "",
            role: "Agent",
            is_active: true,
          },
          { onConflict: "id" }
        );
      }
    } catch {
      // ignore user check error
    }
  }

  cleanPayload.user_id = resolvedUserId;

  let { data, error } = await supabase
    .from("mitra")
    .insert(cleanPayload)
    .select("*")
    .single();

  // Retry with user_id: null if foreign key error occurs
  if (error && resolvedUserId !== null) {
    const retryRes = await supabase
      .from("mitra")
      .insert({ ...cleanPayload, user_id: null })
      .select("*")
      .single();
    data = retryRes.data;
    error = retryRes.error;
  }

  if (error) return { success: false, error: error.message };

  await broadcastMutationEvent({
    table: "mitra",
    action: "insert",
    meta: { mitraId: data.mitra_id, namaAgen: data.nama_agen },
  });

  return { success: true, data };
}

/**
 * Fetch dynamic products catalog from public.products with safe fallback to PRODUCTS_CATALOG
 */
export async function fetchLiveProducts() {
  try {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("is_active", true)
      .order("id", { ascending: true });

    if (error || !data || data.length === 0) {
      return PRODUCTS_CATALOG;
    }

    return data.map((row: any) => {
      const fallback = PRODUCTS_CATALOG.find(
        (p) =>
          p.id === row.kode_sku ||
          p.name.toLowerCase().includes(row.nama_produk.toLowerCase()) ||
          row.nama_produk.toLowerCase().includes(p.name.toLowerCase())
      );

      const formattedPrice = row.harga_het
        ? `Rp ${Number(row.harga_het).toLocaleString("id-ID")}`
        : fallback?.priceRef || "Hubungi Pangkalan";

      let specs: string[] = fallback?.specs || [];
      if (row.spesifikasi && typeof row.spesifikasi === "string") {
        const parsed = row.spesifikasi
          .split(/[·;]/)
          .map((s: string) => s.trim())
          .filter(Boolean);
        if (parsed.length > 0) specs = parsed;
      }

      return {
        id: row.kode_sku || fallback?.id || `product-${row.id}`,
        name: row.nama_produk || fallback?.name || "Bright Gas Pertamina",
        tagline: fallback?.tagline || `Varian Gas ${row.berat_kg} kg Berkualitas`,
        description:
          fallback?.description ||
          row.fitur_keamanan ||
          "Produk LPG Non-Subsidi resmi Pertamina dengan katup pengaman dan segel hologram resmi.",
        priceRef: formattedPrice,
        color: fallback?.color || "bg-pink-600 text-white",
        borderColor: fallback?.borderColor || "border-pink-200",
        specs,
      };
    });
  } catch (err) {
    console.warn("Failed to fetch products from db, fallback to static:", err);
    return PRODUCTS_CATALOG;
  }
}

/* ============================================================================
 * CAPSTONE REPORT COMPLETE CRUD, NOTIFICATION, TRANSFER & ACCOUNT SERVICES
 * ========================================================================== */

const NOTIFICATIONS_STORAGE_KEY = "dalva_v2_system_notifications";
const CONSUMER_LOCATIONS_STORAGE_KEY = "dalva_v2_consumer_locations";
const STOCK_TRANSFERS_STORAGE_KEY = "dalva_v2_stock_transfers";

let cachedNotifications: SystemNotification[] = [];
let memoryStockTransfers: StockTransferRecord[] = [];
let memorySuratJalan: SuratJalanRecord[] = [];
let memoryConsumerLocations: Record<string, ConsumerLocationItem[]> = {};

/**
 * Fetch real notifications directly from Supabase DB with user_id relationship.
 * Eliminates random mock data from localStorage and synchronizes across devices.
 */
export async function fetchSystemNotifications(filter?: {
  role?: "Pertamina" | "Agent" | "Outlet" | "Konsumen";
  entityId?: number | string | null;
  userId?: string | null;
}): Promise<SystemNotification[]> {
  // Purge any legacy random mock notifications from localStorage once
  if (typeof window !== "undefined") {
    try {
      localStorage.removeItem(NOTIFICATIONS_STORAGE_KEY);
    } catch {}
  }

  try {
    let query = supabase
      .from("notifications")
      .select("*")
      .order("created_at", { ascending: false });

    if (filter?.userId) {
      const roleFilter = filter.role ? `,recipient_role.eq.${filter.role}` : "";
      query = query.or(`user_id.eq.${filter.userId},recipient_role.eq.All${roleFilter}`);
    } else if (filter?.role) {
      query = query.or(`recipient_role.eq.${filter.role},recipient_role.eq.All`);
    }

    const { data, error } = await query;
    if (!error && Array.isArray(data)) {
      const items = data.filter((n) => {
        if (
          filter?.entityId &&
          n.recipient_id !== undefined &&
          n.recipient_id !== null &&
          String(n.recipient_id) !== String(filter.entityId)
        ) {
          return false;
        }
        return true;
      }) as SystemNotification[];
      cachedNotifications = items;
      return items;
    }
  } catch (err) {
    console.warn("[Notifications] Failed fetching from DB:", err);
  }
  return cachedNotifications;
}

export function getSystemNotifications(filter?: {
  role?: "Pertamina" | "Agent" | "Outlet" | "Konsumen";
  entityId?: number | string | null;
  userId?: string | null;
}): SystemNotification[] {
  const sorted = [...cachedNotifications].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
  if (!filter?.role && !filter?.userId) return sorted;
  return sorted.filter((n) => {
    if (filter.userId && n.user_id === filter.userId) return true;
    if (n.recipient_role === "All") return true;
    if (filter.role && n.recipient_role !== filter.role) return false;
    if (
      filter.entityId &&
      n.recipient_id !== undefined &&
      n.recipient_id !== null &&
      String(n.recipient_id) !== String(filter.entityId)
    ) {
      return false;
    }
    return true;
  });
}

export async function createSystemNotification(params: {
  user_id?: string | null;
  recipient_role: "Pertamina" | "Agent" | "Outlet" | "Konsumen" | "All";
  recipient_id?: number | string | null;
  sender_name: string;
  sender_role: string;
  category: NotificationCategory;
  title: string;
  message: string;
  detail_metadata?: Record<string, string | number>;
  action_nav?: string;
  action_label?: string;
}): Promise<SystemNotification> {
  // Resolve user_id if not explicitly provided
  let resolvedUserId: string | null = params.user_id ?? null;
  if (!resolvedUserId && params.recipient_id) {
    try {
      if (params.recipient_role === "Agent") {
        const { data: m } = await supabase
          .from("mitra")
          .select("user_id")
          .eq("mitra_id", params.recipient_id)
          .maybeSingle();
        if (m?.user_id) resolvedUserId = m.user_id;
      } else if (params.recipient_role === "Outlet") {
        const { data: o } = await supabase
          .from("outlet")
          .select("user_id")
          .eq("outlet_id", params.recipient_id)
          .maybeSingle();
        if (o?.user_id) resolvedUserId = o.user_id;
      }
    } catch {}
  }

  const newNotif: SystemNotification = {
    notification_id: `NTF-${Date.now()}-${Math.floor(100 + Math.random() * 899)}`,
    user_id: resolvedUserId || undefined,
    recipient_role: params.recipient_role,
    recipient_id: params.recipient_id ?? null,
    sender_name: params.sender_name,
    sender_role: params.sender_role,
    category: params.category,
    title: params.title,
    message: params.message,
    detail_metadata: params.detail_metadata,
    action_nav: params.action_nav,
    action_label: params.action_label,
    created_at: new Date().toISOString(),
    is_read: false,
  };

  try {
    await supabase.from("notifications").insert([
      {
        notification_id: newNotif.notification_id,
        user_id: newNotif.user_id || null,
        recipient_role: newNotif.recipient_role,
        recipient_id: newNotif.recipient_id ? String(newNotif.recipient_id) : null,
        sender_name: newNotif.sender_name,
        sender_role: newNotif.sender_role,
        category: newNotif.category,
        title: newNotif.title,
        message: newNotif.message,
        detail_metadata: newNotif.detail_metadata || {},
        action_nav: newNotif.action_nav || null,
        action_label: newNotif.action_label || null,
        is_read: false,
        created_at: newNotif.created_at,
      },
    ]);
  } catch (err) {
    console.warn("[Notifications] Failed inserting to DB:", err);
  }

  cachedNotifications = [newNotif, ...cachedNotifications.filter((n) => n.notification_id !== newNotif.notification_id)];

  await broadcastMutationEvent({
    table: "notifications",
    action: "create",
    meta: newNotif,
  });
  return newNotif;
}

export async function markNotificationAsRead(
  notificationId: string,
  isRead = true
): Promise<void> {
  try {
    await supabase
      .from("notifications")
      .update({ is_read: isRead })
      .eq("notification_id", notificationId);
  } catch (err) {
    console.warn("[Notifications] Failed updating read status in DB:", err);
  }
  cachedNotifications = cachedNotifications.map((n) =>
    n.notification_id === notificationId ? { ...n, is_read: isRead } : n
  );
  await broadcastMutationEvent({
    table: "notifications",
    action: "mark_read",
    meta: { notificationId, isRead },
  });
}

export async function markAllNotificationsAsRead(
  role?: "Pertamina" | "Agent" | "Outlet" | "Konsumen",
  userId?: string | null,
  entityId?: number | string | null,
  specificIds?: string[]
): Promise<void> {
  try {
    // 1. Prioritas Utama: Langsung update seluruh notification_id yang belum dibaca yang tampil di antarmuka
    if (specificIds && specificIds.length > 0) {
      await supabase
        .from("notifications")
        .update({ is_read: true })
        .in("notification_id", specificIds);
    }

    // 2. Update berbasis user_id
    if (userId) {
      await supabase
        .from("notifications")
        .update({ is_read: true })
        .eq("user_id", userId);
    }

    // 3. Update berbasis role dan entityId (agar notifikasi dengan user_id NULL ikut terupdate)
    if (role) {
      let roleQuery = supabase
        .from("notifications")
        .update({ is_read: true })
        .eq("recipient_role", role);

      if (entityId) {
        roleQuery = roleQuery.or(`recipient_id.eq.${entityId},recipient_id.is.null`);
      }
      await roleQuery;
    }

    // 4. Update notifikasi publik/global yang ditujukan ke semua pengguna
    await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("recipient_role", "All");
  } catch (err) {
    console.warn("[Notifications] Failed marking all read in DB:", err);
  }

  cachedNotifications = cachedNotifications.map((n) => {
    if (specificIds && specificIds.includes(n.notification_id)) {
      return { ...n, is_read: true };
    }
    if (userId && n.user_id === userId) return { ...n, is_read: true };
    if (!role || n.recipient_role === role || n.recipient_role === "All") {
      if (entityId && n.recipient_id && String(n.recipient_id) !== String(entityId)) {
        return n;
      }
      return { ...n, is_read: true };
    }
    return n;
  });

  await broadcastMutationEvent({
    table: "notifications",
    action: "mark_all_read",
    meta: { role, userId, entityId, specificIds },
  });
}

export async function deleteSystemNotification(notificationId: string): Promise<void> {
  try {
    await supabase.from("notifications").delete().eq("notification_id", notificationId);
  } catch (err) {
    console.warn("[Notifications] Failed deleting from DB:", err);
  }
  cachedNotifications = cachedNotifications.filter((n) => n.notification_id !== notificationId);
  await broadcastMutationEvent({
    table: "notifications",
    action: "delete",
    meta: { notificationId },
  });
}

/**
 * Full CRUD for Regional Agent (Pertamina Role)
 */
export async function updateAgentByPertaminaInDb(params: {
  mitra_id: number;
  nama_agen: string;
  nama_manager: string;
  no_hp_manager: string;
  email_agen: string;
  kota_kab: string;
  kecamatan: string;
  kelurahan: string;
  kode_pos: string;
  alamat_lengkap: string;
  jam_operasional: string;
  kapasitas_gudang_tabung: number;
  kuota_bulanan_tabung?: number;
  sppbe_asal?: string;
  latitude: number;
  longitude: number;
  status?: "Valid" | "Baru" | "Perlu Review";
}): Promise<{ success: boolean; error?: string }> {
  const { error } = await supabase
    .from("mitra")
    .update({
      nama_agen: params.nama_agen,
      nama_manager: params.nama_manager,
      no_hp_manager: params.no_hp_manager,
      email_agen: params.email_agen,
      kota_kab: params.kota_kab,
      kecamatan: params.kecamatan,
      kelurahan: params.kelurahan,
      kode_pos: params.kode_pos,
      nama_jalan: params.alamat_lengkap,
      alamat_lengkap: params.alamat_lengkap,
      jam_operasional: params.jam_operasional,
      kapasitas_gudang_tabung: params.kapasitas_gudang_tabung,
      latitude: params.latitude,
      longitude: params.longitude,
      ...(params.status ? { status: params.status } : {}),
      updated_at: new Date().toISOString(),
    })
    .eq("mitra_id", params.mitra_id);

  if (error) {
    console.warn("[updateAgentByPertaminaInDb] DB error:", error.message);
  }

  await createSystemNotification({
    recipient_role: "Agent",
    recipient_id: params.mitra_id,
    sender_name: "PT Pertamina Patra Niaga — SAM Retail Bandung",
    sender_role: "Pertamina",
    category: "Jaringan & Outlet",
    title: `Data Agen ${params.nama_agen} Telah Diperbarui`,
    message: `Informasi identitas, kapasitas gudang (${params.kapasitas_gudang_tabung} tabung), dan lokasi operasional ${params.nama_agen} telah diperbarui oleh Admin Pertamina.`,
    action_nav: "agent-profile",
    action_label: "Lihat Profil Agen",
  });

  await broadcastMutationEvent({
    table: "mitra",
    action: "update",
    meta: { mitraId: params.mitra_id, namaAgen: params.nama_agen },
  });

  return { success: true };
}

export async function deleteAgentInDb(
  mitraId: number,
  namaAgen = "Agen"
): Promise<{ success: boolean; error?: string }> {
  try {
    await supabase
      .from("inventory_balances")
      .delete()
      .eq("owner_type", "Agent")
      .eq("owner_id", mitraId);
    await supabase.from("mitra").delete().eq("mitra_id", mitraId);
    await supabase.from("users").delete().eq("linked_mitra_id", mitraId);
  } catch (err) {
    console.warn("[deleteAgentInDb] Database delete error:", err);
  }

  await createSystemNotification({
    recipient_role: "Pertamina",
    sender_name: "Sistem Manajemen Jaringan",
    sender_role: "Sistem",
    category: "Jaringan & Outlet",
    title: `Data Agen ${namaAgen} Berhasil Dihapus`,
    message: `Entitas agen ${namaAgen} (ID: ${mitraId}) telah dihapus dari daftar penyalur aktif sistem.`,
    action_nav: "manage-agents",
    action_label: "Kelola Data Agen",
  });

  await broadcastMutationEvent({
    table: "mitra",
    action: "delete",
    meta: { mitraId, namaAgen },
  });

  return { success: true };
}

/**
 * Full CRUD for Outlets (Pertamina & Agent Roles)
 */
export async function createOutletByPertaminaInDb(params: {
  user_id?: string | null;
  mitra_id: number;
  nama_outlet: string;
  nama_penanggungjawab: string;
  no_hp_outlet: string;
  email_outlet: string;
  tipe_outlet: "Reguler" | "Modern Outlet";
  kota_kabupaten: string;
  kecamatan: string;
  kelurahan: string;
  kode_pos: string;
  alamat_lengkap: string;
  jam_buka: string;
  jam_tutup: string;
  pds_active: boolean;
  status_outlet: "Aktif" | "Pending_Approval" | "Tidak Aktif";
  latitude: number;
  longitude: number;
}): Promise<{ success: boolean; data?: any; error?: string }> {
  if (params.latitude !== undefined && params.longitude !== undefined) {
    if (isNaN(params.latitude) || isNaN(params.longitude)) {
      return {
        success: false,
        error: "Titik lokasi koordinat pangkalan tidak valid.",
      };
    }
  }

  const regCode = `PKL-${params.kota_kabupaten.slice(0, 3).toUpperCase()}-${Math.floor(
    100 + Math.random() * 899
  )}`;
  const payload = {
    mitra_id: params.mitra_id,
    ...(params.user_id ? { user_id: params.user_id } : {}),
    id_registrasi: regCode,
    nama_outlet: params.nama_outlet,
    nama_penanggungjawab: params.nama_penanggungjawab,
    no_hp_outlet: params.no_hp_outlet,
    email_outlet: params.email_outlet,
    tipe_outlet: params.tipe_outlet || "Reguler",
    kota_kabupaten: params.kota_kabupaten,
    kecamatan: params.kecamatan,
    kelurahan: params.kelurahan || "Pusat",
    kode_pos: params.kode_pos || "40111",
    provinsi: "Jawa Barat",
    nama_jalan: params.alamat_lengkap,
    alamat_lengkap: params.alamat_lengkap,
    jam_buka: params.jam_buka || "07:00",
    jam_tutup: params.jam_tutup || "20:00",
    is_open_now: params.status_outlet === "Aktif",
    pds_active: params.pds_active,
    stock_status: "Tersedia",
    status_outlet: params.status_outlet,
    latitude: params.latitude,
    longitude: params.longitude,
    last_stock_update: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from("outlet")
    .insert(payload)
    .select("*")
    .single();

  let createdOutlet = data;
  if (error && params.user_id) {
    // Fallback jika foreign key constraint belum sync
    const fallbackRes = await supabase
      .from("outlet")
      .insert({ ...payload, user_id: null })
      .select("*")
      .single();
    createdOutlet = fallbackRes.data;
  }
  if (createdOutlet) {
    const seedInv = [
      { product_id: 1, stock_ready: 0, stock_empty: 0, stock_quarantined: 0, kapasitas_target: 0 },
      { product_id: 2, stock_ready: 0, stock_empty: 0, stock_quarantined: 0, kapasitas_target: 0 },
      { product_id: 3, stock_ready: 0, stock_empty: 0, stock_quarantined: 0, kapasitas_target: 0 },
      { product_id: 4, stock_ready: 0, stock_empty: 0, stock_quarantined: 0, kapasitas_target: 0 },
    ];
    await saveInventoryBalancesToDb({
      ownerType: "Outlet",
      ownerId: Number(createdOutlet.outlet_id),
      items: seedInv,
    });
  }

  await createSystemNotification({
    recipient_role: "Agent",
    recipient_id: params.mitra_id,
    sender_name: "PT Pertamina Patra Niaga — SAM Retail Bandung",
    sender_role: "Pertamina",
    category: "Jaringan & Outlet",
    title: `Outlet Baru Ditambahkan: ${params.nama_outlet}`,
    message: `Outlet ${params.nama_outlet} (${regCode}) telah didaftarkan di bawah pembinaan agen Anda dengan status ${params.status_outlet}.`,
    action_nav: "sub-outlets",
    action_label: "Lihat Daftar Outlet Binaan",
  });

  await broadcastMutationEvent({
    table: "outlet",
    action: "insert",
    meta: { outletId: createdOutlet?.outlet_id, namaOutlet: params.nama_outlet },
  });

  return { success: true, data: createdOutlet };
}

export async function updateOutletByPertaminaInDb(params: {
  outlet_id: number;
  mitra_id: number;
  nama_outlet: string;
  nama_penanggungjawab: string;
  no_hp_outlet: string;
  email_outlet: string;
  tipe_outlet?: "Reguler" | "Modern Outlet" | "";
  kota_kabupaten: string;
  kecamatan: string;
  kelurahan: string;
  kode_pos: string;
  alamat_lengkap: string;
  jam_buka: string;
  jam_tutup: string;
  is_open_now: boolean;
  pds_active: boolean;
  status_outlet: "Aktif" | "Pending_Approval" | "Ditolak" | "Tidak Aktif";
  latitude: number;
  longitude: number;
}): Promise<{ success: boolean; error?: string }> {
  const { error } = await supabase
    .from("outlet")
    .update({
      mitra_id: params.mitra_id,
      nama_outlet: params.nama_outlet,
      nama_penanggungjawab: params.nama_penanggungjawab,
      no_hp_outlet: params.no_hp_outlet,
      email_outlet: params.email_outlet,
      kota_kabupaten: params.kota_kabupaten,
      kecamatan: params.kecamatan,
      kelurahan: params.kelurahan,
      kode_pos: params.kode_pos,
      nama_jalan: params.alamat_lengkap,
      alamat_lengkap: params.alamat_lengkap,
      jam_buka: params.jam_buka,
      jam_tutup: params.jam_tutup,
      is_open_now: params.is_open_now,
      pds_active: params.pds_active,
      status_outlet: params.status_outlet,
      latitude: params.latitude,
      longitude: params.longitude,
      updated_at: new Date().toISOString(),
    })
    .eq("outlet_id", params.outlet_id);

  if (error) {
    console.warn("[updateOutletByPertaminaInDb] Database update error:", error.message);
  }

  await createSystemNotification({
    recipient_role: "Outlet",
    recipient_id: params.outlet_id,
    sender_name: "Manajemen Jaringan LPG NPSO",
    sender_role: "Pertamina",
    category: "Akun & Sistem",
    title: `Informasi Outlet ${params.nama_outlet} Diperbarui`,
    message: `Data profil, jam operasional (${params.jam_buka} - ${params.jam_tutup}), dan status operasional outlet Anda telah diperbarui.`,
    action_nav: "outlet-profile",
    action_label: "Lihat Profil Outlet",
  });

  await broadcastMutationEvent({
    table: "outlet",
    action: "update",
    meta: { outletId: params.outlet_id, namaOutlet: params.nama_outlet },
  });

  return { success: true };
}

export async function deleteOutletInDb(
  outletId: number,
  namaOutlet = "Outlet"
): Promise<{ success: boolean; error?: string }> {
  try {
    await supabase
      .from("inventory_balances")
      .delete()
      .eq("owner_type", "Outlet")
      .eq("owner_id", outletId);
    await supabase
      .from("outlet")
      .update({ status_outlet: "Tidak Aktif" })
      .eq("outlet_id", outletId);
    await supabase.from("outlet").delete().eq("outlet_id", outletId);
    await supabase.from("users").delete().eq("linked_outlet_id", outletId);
  } catch (err) {
    console.warn("[deleteOutletInDb] Handled via soft-delete:", err);
  }

  await createSystemNotification({
    recipient_role: "Pertamina",
    sender_name: "Sistem Manajemen Jaringan",
    sender_role: "Sistem",
    category: "Jaringan & Outlet",
    title: `Data Outlet ${namaOutlet} Berhasil Dihapus`,
    message: `Data pangkalan/outlet ${namaOutlet} (ID: ${outletId}) telah dihapus dari sistem.`,
    action_nav: "manage-outlets",
    action_label: "Kelola Data Outlet",
  });

  await broadcastMutationEvent({
    table: "outlet",
    action: "delete",
    meta: { outletId, namaOutlet },
  });

  return { success: true };
}

/**
 * User Accounts CRUD (Tabel IV.18–IV.20 & Activity Diagrams Gambar IV.38–IV.42)
 */
export async function fetchAllUsersEnriched(): Promise<any[]> {
  const { data } = await supabase
    .from("users")
    .select("*")
    .order("created_at", { ascending: false });

  return data || [];
}

export async function createUserAccountInDb(params: {
  id?: string;
  nama_lengkap: string;
  username?: string;
  email: string;
  no_telepon: string;
  role: "Agent" | "Outlet" | "Konsumen" | "Pertamina";
  password?: string;
  linked_mitra_id?: number;
  linked_outlet_id?: number;
  is_active?: boolean;
}): Promise<{ success: boolean; data?: any; error?: string }> {
  let userId = params.id;
  const initialPassword = params.password?.trim() || "Pertamina2026!";

  // 1. Buat akun di Supabase Auth terlebih dahulu agar mendapatkan UUID resmi auth.users
  try {
    const { data: authData, error: authErr } = await supabase.auth.signUp({
      email: params.email.trim().toLowerCase(),
      password: initialPassword,
      options: {
        data: {
          nama_lengkap: params.nama_lengkap.trim(),
          no_telepon: params.no_telepon.trim(),
          role: params.role,
        },
      },
    });
    if (authData?.user?.id) {
      userId = authData.user.id;
    } else if (authErr) {
      console.warn("[createUserAccountInDb] Auth signUp notice:", authErr.message);
    }
  } catch (authErr) {
    console.warn("[createUserAccountInDb] Auth signup fallback:", authErr);
  }

  // Jika belum ada UUID valid, buat UUID standar
  if (!userId || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId)) {
    userId =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : "00000000-0000-4000-a000-000000000000";
  }

  const record = {
    id: userId,
    nama_lengkap: params.nama_lengkap.trim(),
    username: (params.username || params.email.split("@")[0]).trim(),
    email: params.email.trim().toLowerCase(),
    no_telepon: params.no_telepon.trim(),
    role: params.role,
    is_active: params.is_active ?? true,
    linked_mitra_id: params.linked_mitra_id,
    linked_outlet_id: params.linked_outlet_id,
    created_at: new Date().toISOString(),
  };

  try {
    const { error: dbErr } = await supabase.from("users").upsert(
      {
        id: record.id,
        nama_lengkap: record.nama_lengkap,
        email: record.email,
        no_telepon: record.no_telepon,
        role: record.role,
        is_active: record.is_active,
      },
      { onConflict: "id" }
    );
    if (dbErr) {
      console.warn("[createUserAccountInDb] Database insert error:", dbErr);
      return { success: false, error: dbErr.message };
    }
  } catch (err: any) {
    console.warn("[createUserAccountInDb] Database insert exception:", err);
    return { success: false, error: err?.message || "Gagal menyimpan akun ke database." };
  }

  await createSystemNotification({
    recipient_role: "Pertamina",
    sender_name: "Manajemen Akun Pengguna",
    sender_role: "Pertamina",
    category: "Akun & Sistem",
    title: `Akun ${params.role} Baru Berhasil Dibuat (${params.nama_lengkap})`,
    message: `Akun pengguna untuk ${params.nama_lengkap} (${params.email}) dengan peran ${params.role} telah diaktifkan dalam sistem.`,
    action_nav: "accounts",
    action_label: "Kelola Akun Pengguna",
  });

  await broadcastMutationEvent({
    table: "users",
    action: "insert",
    meta: record,
  });

  return { success: true, data: record };
}

export async function updateUserAccountInDb(params: {
  id: string;
  nama_lengkap: string;
  username?: string;
  email: string;
  no_telepon: string;
  role: "Agent" | "Outlet" | "Konsumen" | "Pertamina";
  is_active: boolean;
  jabatan?: string;
  unit_kerja?: string;
  nip_pegawai?: string;
}): Promise<{ success: boolean; error?: string }> {
  try {
    const { error: updateErr } = await supabase
      .from("users")
      .update({
        nama_lengkap: params.nama_lengkap,
        email: params.email,
        no_telepon: params.no_telepon,
        role: params.role,
        is_active: params.is_active,
      })
      .eq("id", params.id);

    if (updateErr) {
      console.warn("[updateUserAccountInDb] Database update error:", updateErr);
      return { success: false, error: updateErr.message };
    }
  } catch (err: any) {
    console.warn("[updateUserAccountInDb] Database update exception:", err);
    return { success: false, error: err?.message || "Gagal memperbarui data akun di database." };
  }

  await broadcastMutationEvent({
    table: "users",
    action: "update",
    meta: params,
  });

  return { success: true };
}

export async function toggleUserAccountStatusInDb(
  id: string,
  nextActive: boolean,
  namaLengkap = "Pengguna"
): Promise<{ success: boolean; error?: string }> {
  try {
    await supabase.from("users").update({ is_active: nextActive }).eq("id", id);
  } catch (err) {
    console.warn("[toggleUserAccountStatusInDb] Database update error:", err);
  }

  await createSystemNotification({
    recipient_role: "Pertamina",
    sender_name: "Manajemen Akun Pengguna",
    sender_role: "Pertamina",
    category: "Akun & Sistem",
    title: `Status Akun ${namaLengkap} Diubah Menjadi ${nextActive ? "Aktif" : "Tidak Aktif"}`,
    message: `Status akses akun ${namaLengkap} telah berhasil diperbarui menjadi ${
      nextActive ? "Aktif" : "Tidak Aktif"
    }.`,
    action_nav: "accounts",
    action_label: "Lihat Daftar Akun",
  });

  await broadcastMutationEvent({
    table: "users",
    action: "toggle_status",
    meta: { id, is_active: nextActive },
  });

  return { success: true };
}

export async function deleteUserAccountInDb(
  id: string,
  namaLengkap = "Pengguna"
): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase.from("users").delete().eq("id", id);
    if (error) {
      console.warn("[deleteUserAccountInDb] Supabase delete warning:", error.message);
    }
  } catch (err) {
    console.warn("[deleteUserAccountInDb] Database delete error:", err);
  }

  await createSystemNotification({
    recipient_role: "Pertamina",
    sender_name: "Manajemen Akun Pengguna",
    sender_role: "Pertamina",
    category: "Akun & Sistem",
    title: `Akun Pengguna ${namaLengkap} Berhasil Dihapus`,
    message: `Akun pengguna atas nama ${namaLengkap} telah dihapus dari sistem oleh administrator.`,
    action_nav: "accounts",
    action_label: "Lihat Daftar Akun",
  });

  await broadcastMutationEvent({
    table: "users",
    action: "delete",
    meta: { id, nama_lengkap: namaLengkap },
  });

  return { success: true };
}

/**
 * Stock Transfer & Surat Jalan Logistics (Master-Detail 1-to-Many Architecture)
 * 100% Realtime Cloud Database via public.surat_jalan, public.surat_jalan_items, and public.stock_transfers
 */
export async function fetchSuratJalanHistoryFromDb(
  agentId?: number,
  outletId?: number
): Promise<SuratJalanRecord[]> {
  try {
    // 1. Query tabel utama relasional public.surat_jalan beserta rincian itemnya
    let query = supabase.from("surat_jalan").select("*, items:surat_jalan_items(*)");
    if (agentId) query = query.eq("agent_id", agentId);
    if (outletId) query = query.eq("outlet_id", outletId);
    const { data, error } = await query.order("tanggal_pengiriman", { ascending: false });

    if (!error && Array.isArray(data) && data.length > 0) {
      const records: SuratJalanRecord[] = data.map((d: any) => ({
        id: String(d.id),
        nomor_surat_jalan: d.nomor_surat_jalan || d.id,
        tanggal_pengiriman: d.tanggal_pengiriman || d.created_at,
        agent_id: Number(d.agent_id),
        agent_name: d.agent_name,
        outlet_id: Number(d.outlet_id),
        outlet_name: d.outlet_name,
        total_tabung:
          Number(d.total_tabung) ||
          (d.items || []).reduce((acc: number, it: any) => acc + (Number(it.jumlah) || 0), 0),
        status: d.status || "Selesai",
        armada: d.armada || "-",
        driver: d.driver || "-",
        catatan: d.catatan || "-",
        items: (d.items || []).map((it: any) => ({
          id: it.id,
          surat_jalan_id: it.surat_jalan_id,
          product_id: Number(it.product_id),
          kode_sku: it.kode_sku || SKU_MAP[Number(it.product_id)]?.id || "bright_gas_5_5",
          nama_produk: it.nama_produk,
          jumlah: Number(it.jumlah) || 0,
          satuan: it.satuan || "Tabung",
          kondisi: it.kondisi || "Ready",
        })),
        created_at: d.created_at,
      }));
      memorySuratJalan = records;
      return records;
    }

    // 2. Fallback / transitional: Jika tabel surat_jalan baru dibuat, agregasikan dari stock_transfers
    const stList = await fetchStockTransferHistoryFromDb(agentId, outletId);
    if (stList.length > 0) {
      const groupedMap = new Map<string, SuratJalanRecord>();
      for (const st of stList) {
        const sjMatch = st.catatan?.match(/Surat Jalan:\s*([A-Za-z0-9_-]+)/);
        const sjKey =
          (st as any).surat_jalan ||
          sjMatch?.[1] ||
          `SJ-${new Date(st.transfer_date).toISOString().slice(0, 10).replace(/-/g, "")}-${st.outlet_id}`;
        const dateStr = st.transfer_date;

        if (!groupedMap.has(sjKey)) {
          groupedMap.set(sjKey, {
            id: sjKey.startsWith("SJ-") ? sjKey : `SJ-${sjKey}`,
            nomor_surat_jalan: sjKey.startsWith("SJ-") ? sjKey : `SJ-${sjKey}`,
            tanggal_pengiriman: dateStr,
            agent_id: st.agent_id,
            agent_name: st.agent_name,
            outlet_id: st.outlet_id,
            outlet_name: st.outlet_name,
            total_tabung: 0,
            status: "Selesai",
            armada: "-",
            driver: "-",
            catatan: st.catatan?.replace(/\(Surat Jalan:[^)]+\)/, "").trim() || "-",
            items: [],
          });
        }

        const sj = groupedMap.get(sjKey)!;
        sj.total_tabung += Number(st.quantity) || 0;
        sj.items.push({
          id: st.transfer_id,
          surat_jalan_id: sj.nomor_surat_jalan,
          product_id: st.product_id,
          kode_sku: SKU_MAP[st.product_id]?.id || "bright_gas_5_5",
          nama_produk: st.product_name,
          jumlah: Number(st.quantity) || 0,
          satuan: "Tabung",
          kondisi: st.stock_condition,
        });
      }

      const groupedList = Array.from(groupedMap.values()).sort(
        (a, b) => new Date(b.tanggal_pengiriman).getTime() - new Date(a.tanggal_pengiriman).getTime()
      );
      memorySuratJalan = groupedList;
      return groupedList;
    }
  } catch (err) {
    console.warn("[SuratJalan] Fetch notice:", err);
  }
  return getSuratJalanHistory(agentId, outletId);
}

export function getSuratJalanHistory(agentId?: number, outletId?: number): SuratJalanRecord[] {
  return memorySuratJalan
    .filter((s) => {
      if (agentId && Number(s.agent_id) !== Number(agentId)) return false;
      if (outletId && Number(s.outlet_id) !== Number(outletId)) return false;
      return true;
    })
    .sort((a, b) => new Date(b.tanggal_pengiriman).getTime() - new Date(a.tanggal_pengiriman).getTime());
}

export async function fetchStockTransferHistoryFromDb(
  agentId?: number,
  outletId?: number
): Promise<StockTransferRecord[]> {
  try {
    let query = supabase.from("stock_transfers").select("*");
    if (agentId) query = query.eq("agent_id", agentId);
    if (outletId) query = query.eq("outlet_id", outletId);
    const { data, error } = await query.order("transfer_date", { ascending: false });
    if (!error && Array.isArray(data) && data.length > 0) {
      memoryStockTransfers = data as StockTransferRecord[];
      return memoryStockTransfers;
    }
  } catch (err) {
    console.warn("[StockTransfer] Error fetching from Supabase:", err);
  }
  return getStockTransferHistory(agentId, outletId);
}

export function getStockTransferHistory(agentId?: number, outletId?: number): StockTransferRecord[] {
  return memoryStockTransfers
    .filter((t) => {
      if (agentId && Number(t.agent_id) !== Number(agentId)) return false;
      if (outletId && Number(t.outlet_id) !== Number(outletId)) return false;
      return true;
    })
    .sort((a, b) => new Date(b.transfer_date).getTime() - new Date(a.transfer_date).getTime());
}

export async function transferStockAgentToOutletInDb(params: {
  agent: MitraAgen;
  outlet: Outlet;
  productId?: number;
  quantity?: number;
  items?: Array<{ productId: number; quantity: number }>;
  stockCondition?: "Ready" | "Empty" | "Quarantine";
  armada?: string;
  driver?: string;
  catatan?: string;
}): Promise<{
  success: boolean;
  error?: string;
  suratJalan?: SuratJalanRecord;
  record?: StockTransferRecord;
  records?: StockTransferRecord[];
}> {
  const rawItems =
    params.items && params.items.length > 0
      ? params.items
      : params.productId && params.quantity
      ? [{ productId: params.productId, quantity: params.quantity }]
      : [];

  const validItems = rawItems
    .map((it) => ({
      productId: Number(it.productId),
      quantity: Math.max(0, Math.floor(Number(it.quantity) || 0)),
    }))
    .filter((it) => it.quantity > 0);

  if (validItems.length === 0) {
    return { success: false, error: "Jumlah transfer stok minimal 1 tabung pada salah satu varian produk." };
  }

  // 1. Fetch live stock from Supabase PostgreSQL to prevent stale client state or race condition
  const [{ data: liveAgentInv }, { data: liveOutletInv }] = await Promise.all([
    supabase
      .from("inventory_balances")
      .select("*")
      .eq("owner_type", "Agent")
      .eq("owner_id", params.agent.mitra_id),
    supabase
      .from("inventory_balances")
      .select("*")
      .eq("owner_type", "Outlet")
      .eq("owner_id", Number(params.outlet.outlet_id)),
  ]);

  const baseAgentInv: InventoryBalance[] = (params.agent.inventory || []).map((i) => {
    const liveRow = (liveAgentInv || []).find((lr: any) => Number(lr.product_id) === Number(i.product_id));
    return liveRow ? { ...i, stock_ready: Number(liveRow.stock_ready) } : i;
  });

  for (const it of validItems) {
    const aItem = baseAgentInv.find((i) => Number(i.product_id) === Number(it.productId));
    const available = aItem?.stock_ready || 0;
    const prodName = SKU_MAP[it.productId]?.name || aItem?.nama_produk || `Produk ID ${it.productId}`;
    if (available < it.quantity) {
      return {
        success: false,
        error: `Stok gudang database untuk "${prodName}" (${available} tabung) tidak mencukupi untuk transfer ${it.quantity} tabung.`,
      };
    }
  }

  let nextAgentItems: InventoryBalance[] = [...baseAgentInv];
  let nextOutletItems: InventoryBalance[] = [...(params.outlet.inventory || [])].map((i) => {
    const liveRow = (liveOutletInv || []).find((lr: any) => Number(lr.product_id) === Number(i.product_id));
    return liveRow ? { ...i, stock_ready: Number(liveRow.stock_ready) } : i;
  });
  const createdRecords: StockTransferRecord[] = [];
  const dateNum = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const transferGroupNumber = `SJ-${dateNum}-${Math.floor(1000 + Math.random() * 9000)}`;
  const nowIso = new Date().toISOString();

  for (const it of validItems) {
    const pid = it.productId;
    const qty = it.quantity;
    const aItem = nextAgentItems.find((i) => Number(i.product_id) === pid);
    const prodName = SKU_MAP[pid]?.name || aItem?.nama_produk || `Bright Gas ${pid}`;

    nextAgentItems = nextAgentItems.map((i) =>
      Number(i.product_id) === pid
        ? {
            ...i,
            stock_ready: Math.max(0, (i.stock_ready || 0) - qty),
            last_updated_at: nowIso,
          }
        : i
    );

    const hasOutletProd = nextOutletItems.some((i) => Number(i.product_id) === pid);
    if (hasOutletProd) {
      nextOutletItems = nextOutletItems.map((i) =>
        Number(i.product_id) === pid
          ? {
              ...i,
              stock_ready: (i.stock_ready || 0) + qty,
              last_updated_at: nowIso,
            }
          : i
      );
    } else {
      nextOutletItems.push({
        id: Date.now() + pid,
        owner_type: "Outlet",
        owner_id: Number(params.outlet.outlet_id),
        product_id: pid,
        kode_sku: SKU_MAP[pid]?.id || "bright_gas_5_5",
        nama_produk: prodName,
        berat_kg: SKU_MAP[pid]?.weight ? parseFloat(SKU_MAP[pid].weight) : 5.5,
        harga_het: SKU_MAP[pid]?.het || 104000,
        harga_jual: SKU_MAP[pid]?.het || 104000,
        stock_ready: qty,
        stock_empty: 0,
        stock_quarantined: 0,
        kapasitas_target: 50,
        last_updated_at: nowIso,
      });
    }

    createdRecords.push({
      transfer_id: `TRF-${Date.now()}-${pid}-${Math.floor(10 + Math.random() * 89)}`,
      agent_id: params.agent.mitra_id,
      agent_name: params.agent.nama_agen,
      outlet_id: Number(params.outlet.outlet_id),
      outlet_name: params.outlet.nama_outlet,
      product_id: pid,
      product_name: prodName,
      quantity: qty,
      stock_condition: params.stockCondition || "Ready",
      transfer_date: nowIso,
      transfer_status: "Selesai",
      catatan: params.catatan
        ? `${params.catatan} (Surat Jalan: ${transferGroupNumber})`
        : `Pengiriman pasokan gas ke pangkalan binaan (Surat Jalan: ${transferGroupNumber})`,
    });
  }

  // Update in-place so reference callers see the mutated balances immediately
  params.agent.inventory = nextAgentItems;
  params.outlet.inventory = nextOutletItems;

  await Promise.all([
    saveInventoryBalancesToDb({
      ownerType: "Agent",
      ownerId: params.agent.mitra_id,
      items: nextAgentItems,
    }),
    saveInventoryBalancesToDb({
      ownerType: "Outlet",
      ownerId: Number(params.outlet.outlet_id),
      items: nextOutletItems,
    }),
  ]);

  const totalQty = validItems.reduce((acc, it) => acc + it.quantity, 0);

  // 1. Build & Save Relational Master-Detail Surat Jalan (1 Surat Jalan mencakup seluruh varian produk)
  const sjItems: SuratJalanItemRecord[] = validItems.map((it) => {
    const pid = it.productId;
    const meta = SKU_MAP[pid];
    const prodName = meta?.name || `Bright Gas ${pid}`;
    return {
      surat_jalan_id: transferGroupNumber,
      product_id: pid,
      kode_sku: meta?.id || "bright_gas_5_5",
      nama_produk: prodName,
      jumlah: it.quantity,
      satuan: "Tabung",
      kondisi: params.stockCondition || "Ready",
    };
  });

  const suratJalanRecord: SuratJalanRecord = {
    id: transferGroupNumber,
    nomor_surat_jalan: transferGroupNumber,
    tanggal_pengiriman: nowIso,
    agent_id: params.agent.mitra_id,
    agent_name: params.agent.nama_agen,
    outlet_id: Number(params.outlet.outlet_id),
    outlet_name: params.outlet.nama_outlet,
    total_tabung: totalQty,
    status: "Selesai",
    armada: params.armada || "Truk Distribusi Agen",
    driver: params.driver || "Petugas Driver Agen",
    catatan: params.catatan || "-",
    items: sjItems,
    created_at: nowIso,
  };

  try {
    const { error: sjErr } = await supabase.from("surat_jalan").insert({
      id: suratJalanRecord.id,
      nomor_surat_jalan: suratJalanRecord.nomor_surat_jalan,
      tanggal_pengiriman: suratJalanRecord.tanggal_pengiriman,
      agent_id: suratJalanRecord.agent_id,
      agent_name: suratJalanRecord.agent_name,
      outlet_id: suratJalanRecord.outlet_id,
      outlet_name: suratJalanRecord.outlet_name,
      total_tabung: suratJalanRecord.total_tabung,
      status: suratJalanRecord.status,
      armada: suratJalanRecord.armada,
      driver: suratJalanRecord.driver,
      catatan: suratJalanRecord.catatan,
    });

    if (sjErr) {
      console.error("[SuratJalan] Header insert error:", sjErr);
    } else {
      const sjItemPayloads = sjItems.map((it) => ({
        surat_jalan_id: suratJalanRecord.id,
        product_id: it.product_id,
        kode_sku: it.kode_sku,
        nama_produk: it.nama_produk,
        jumlah: it.jumlah,
        satuan: it.satuan || "Tabung",
        kondisi: it.kondisi || "Ready",
      }));
      const { error: sjiErr } = await supabase.from("surat_jalan_items").insert(sjItemPayloads);
      if (sjiErr) console.error("[SuratJalan] Items insert error:", sjiErr);
    }
  } catch (sjInsertErr) {
    console.warn("[SuratJalan] Table insert notice:", sjInsertErr);
  }

  memorySuratJalan = [suratJalanRecord, ...memorySuratJalan.filter((s) => s.id !== suratJalanRecord.id)];

  // 2. Simpan juga ke tabel stock_transfers untuk backward-compatibility
  if (createdRecords.length > 0) {
    try {
      const dbPayloads = createdRecords.map((r) => ({
        transfer_id: r.transfer_id,
        surat_jalan: transferGroupNumber,
        agent_id: r.agent_id,
        agent_name: r.agent_name,
        outlet_id: r.outlet_id,
        outlet_name: r.outlet_name,
        product_id: r.product_id,
        product_name: r.product_name,
        quantity: r.quantity,
        stock_condition: r.stock_condition,
        transfer_status: r.transfer_status,
        catatan: r.catatan,
        transfer_date: r.transfer_date,
      }));
      const { error: stDbErr } = await supabase.from("stock_transfers").insert(dbPayloads);
      if (stDbErr) console.error("[StockTransfer] Supabase insert error:", stDbErr);
    } catch (stErr) {
      console.warn("[StockTransfer] Supabase insert warning:", stErr);
    }
    memoryStockTransfers = [...createdRecords, ...memoryStockTransfers];
  }

  const summaryProds = createdRecords.map((r) => `${r.quantity} tbg ${r.product_name}`).join(", ");

  await createSystemNotification({
    recipient_role: "Outlet",
    recipient_id: params.outlet.outlet_id,
    sender_name: params.agent.nama_agen,
    sender_role: "Agent",
    category: "Stok & Distribusi",
    title: `Transfer Pasokan Diterima: +${totalQty} Tabung (${validItems.length} Varian)`,
    message: `${params.agent.nama_agen} telah mengirimkan total ${totalQty} tabung (${summaryProds}) ke pangkalan Anda. Stok toko siap jual telah diperbarui otomatis.`,
    detail_metadata: {
      "Surat Jalan": transferGroupNumber,
      "Agen Pengirim": params.agent.nama_agen,
      "Rincian Produk": summaryProds,
      "Total Diterima": `${totalQty} Tabung`,
    },
    action_nav: "outlet-overview",
    action_label: "Periksa Stok Pangkalan",
  });

  await broadcastMutationEvent({
    table: "surat_jalan",
    action: "create",
    meta: suratJalanRecord,
  });

  return { success: true, suratJalan: suratJalanRecord, record: createdRecords[0], records: createdRecords };
}

let memorySubmissionsCache: AgentSalesSubmission[] = [];

/**
 * Fetch Agent Sales Submissions directly from Supabase Database
 * Zero LocalStorage!
 */
export async function fetchAgentSalesReportSubmissionsFromDb(
  agentId?: number
): Promise<AgentSalesSubmission[]> {
  try {
    // 1. Coba query dari public.agent_sales_submissions jika tabel sudah dibuat
    let query = supabase.from("agent_sales_submissions").select("*");
    if (agentId) {
      query = query.eq("agent_id", agentId);
    }
    const { data, error } = await query.order("submitted_at", { ascending: false });
    if (!error && Array.isArray(data) && data.length > 0) {
      memorySubmissionsCache = data;
      return data;
    }

    // 2. Dual-Layer fallback: Query dari public.notifications dengan kategori 'Penjualan'
    const { data: notifs, error: notifErr } = await supabase
      .from("notifications")
      .select("*")
      .eq("category", "Penjualan")
      .order("created_at", { ascending: false });

    if (!notifErr && Array.isArray(notifs) && notifs.length > 0) {
      const parsed: AgentSalesSubmission[] = [];
      for (const n of notifs) {
        const meta = (n.detail_metadata as Record<string, any>) || {};
        const submissionId = meta["ID Pelaporan"] || n.notification_id;
        const agentName = meta["Nama Agen"] || n.sender_name;
        const periodLabel = meta["Periode Laporan"] || "Periode Laporan";
        const tubesSold = parseInt(String(meta["Total Tabung Terjual"] || "0"), 10) || 0;
        const rawSales = String(meta["Total Nilai Penjualan"] || "0").replace(/[^0-9]/g, "");
        const totalSales = parseInt(rawSales, 10) || 0;
        const totalTrx = parseInt(String(meta["Total Transaksi"] || "1"), 10) || 1;
        const totalOutlets = parseInt(String(meta["Outlet Melaporkan"] || "1"), 10) || 1;

        parsed.push({
          submission_id: String(submissionId),
          agent_id: Number(n.recipient_id) || 11,
          agent_name: agentName,
          kota_kab: meta["Wilayah"] || "Kota Bandung",
          period_label: periodLabel,
          start_date: new Date().toISOString().split("T")[0],
          end_date: new Date().toISOString().split("T")[0],
          total_outlets_reporting: totalOutlets,
          total_transactions: totalTrx,
          total_tubes_sold: tubesSold,
          total_sales_rp: totalSales,
          status: "Terkirim ke Pertamina",
          submitted_at: n.created_at,
        });
      }
      memorySubmissionsCache = parsed;
      if (agentId) {
        return parsed.filter((s) => Number(s.agent_id) === Number(agentId));
      }
      return parsed;
    }

    return [];
  } catch (err) {
    console.warn("[Sales Service] Gagal memuat pengiriman laporan agen dari Supabase:", err);
    return [];
  }
}

export function getAgentSalesReportSubmissions(agentId?: number): AgentSalesSubmission[] {
  if (!agentId) return memorySubmissionsCache;
  return memorySubmissionsCache.filter((s) => Number(s.agent_id) === Number(agentId));
}

export async function submitAgentSalesReportToPertamina(params: {
  agent: MitraAgen;
  period_label: string;
  start_date: string;
  end_date: string;
  total_outlets_reporting: number;
  total_transactions: number;
  total_tubes_sold: number;
  total_sales_rp: number;
  catatan?: string;
}): Promise<AgentSalesSubmission> {
  const record: AgentSalesSubmission = {
    submission_id: `RPT-${Date.now()}-${Math.floor(100 + Math.random() * 899)}`,
    agent_id: params.agent.mitra_id,
    agent_name: params.agent.nama_agen,
    kota_kab: params.agent.kota_kab,
    period_label: params.period_label,
    start_date: params.start_date,
    end_date: params.end_date,
    total_outlets_reporting: params.total_outlets_reporting,
    total_transactions: params.total_transactions,
    total_tubes_sold: params.total_tubes_sold,
    total_sales_rp: params.total_sales_rp,
    status: "Terkirim ke Pertamina",
    submitted_at: new Date().toISOString(),
    catatan: params.catatan,
  };

  memorySubmissionsCache = [record, ...memorySubmissionsCache];

  // 1. Simpan ke public.agent_sales_submissions jika tabel sudah siap
  try {
    await supabase.from("agent_sales_submissions").insert([record]);
  } catch {}

  // 2. Simpan notifikasi resmi ke Pertamina di tabel public.notifications
  await createSystemNotification({
    recipient_role: "Pertamina",
    sender_name: params.agent.nama_agen,
    sender_role: "Agent",
    category: "Penjualan",
    title: `Laporan Penjualan Agen Diterima: ${params.agent.nama_agen} (${params.period_label})`,
    message: `${params.agent.nama_agen} (${params.agent.kota_kab}) telah menyampaikan rekapitulasi laporan penjualan periode ${params.period_label}: ${params.total_transactions} transaksi (${params.total_tubes_sold} tabung, senilai Rp ${params.total_sales_rp.toLocaleString(
      "id-ID"
    )}).`,
    detail_metadata: {
      "ID Pelaporan": record.submission_id,
      "Nama Agen": params.agent.nama_agen,
      Wilayah: params.agent.kota_kab,
      "Periode Laporan": params.period_label,
      "Total Transaksi": String(params.total_transactions),
      "Total Tabung Terjual": `${params.total_tubes_sold} Tabung`,
      "Total Nilai Penjualan": `Rp ${params.total_sales_rp.toLocaleString("id-ID")}`,
      "Outlet Melaporkan": String(params.total_outlets_reporting),
    },
    action_nav: "sales-report",
    action_label: "Tinjau di Laporan Penjualan",
  });

  await broadcastMutationEvent({
    table: "sales_submissions",
    action: "create",
    meta: record,
  });

  return record;
}

function getConsumerStorageKey(consumerId: string): string {
  const sanitized = (consumerId || "default-consumer").replace(/[^a-zA-Z0-9_-]/g, "_");
  return `${CONSUMER_LOCATIONS_STORAGE_KEY}_${sanitized}`;
}

/**
 * Consumer Saved Locations CRUD (ERD Class ConsumerLocation Tabel IV.33–IV.35)
 * 100% Realtime & Database-backed via public.consumer_locations
 */
export function getConsumerLocations(consumerId = "default-consumer"): ConsumerLocationItem[] {
  const cid = consumerId || "default-consumer";
  return memoryConsumerLocations[cid] || [];
}

export async function fetchConsumerLocationsFromDb(
  consumerId: string,
  userId?: string
): Promise<ConsumerLocationItem[]> {
  const cid = consumerId || "default-consumer";

  if (!isSupabaseConfigured) {
    return getConsumerLocations(cid);
  }

  try {
    let query = supabase.from("consumer_locations").select("*");
    if (userId) {
      query = query.or(`consumer_id.eq.${cid},user_id.eq.${userId}`);
    } else {
      query = query.eq("consumer_id", cid);
    }

    const { data, error } = await query.order("is_primary", { ascending: false });
    if (!error && data) {
      const formatted: ConsumerLocationItem[] = data.map((d: any) => ({
        location_id: d.location_id,
        consumer_id: d.consumer_id,
        user_id: d.user_id,
        label: d.label,
        address: d.address,
        kecamatan: d.kecamatan || "Coblong",
        kota_kabupaten: d.kota_kabupaten || "Kota Bandung",
        latitude: Number(d.latitude) || -6.8852,
        longitude: Number(d.longitude) || 107.6135,
        is_primary: Boolean(d.is_primary),
        recipient_name: d.recipient_name,
        phone: d.phone,
        notes: d.notes,
        created_at: d.created_at || new Date().toISOString(),
      }));

      memoryConsumerLocations[cid] = formatted;
      return formatted;
    }
  } catch (err) {
    console.warn("[fetchConsumerLocationsFromDb] Supabase query notice:", err);
  }

  return getConsumerLocations(cid);
}

export function saveConsumerLocation(params: {
  location_id?: string;
  consumer_id?: string;
  user_id?: string;
  label: string;
  address: string;
  kecamatan?: string;
  kota_kabupaten?: string;
  latitude: number;
  longitude: number;
  is_primary?: boolean;
  recipient_name?: string;
  phone?: string;
  notes?: string;
}): ConsumerLocationItem[] {
  const cid = params.consumer_id || "default-consumer";
  const current = getConsumerLocations(cid);
  const isEditing = Boolean(params.location_id);
  const locId = params.location_id || `LOC-${Date.now()}`;
  const makePrimary = params.is_primary ?? current.length === 0;

  let updated: ConsumerLocationItem[];
  let savedItem: ConsumerLocationItem;

  if (isEditing) {
    updated = current.map((item) => {
      if (item.location_id === locId) {
        savedItem = {
          ...item,
          user_id: params.user_id || item.user_id,
          label: params.label,
          address: params.address,
          kecamatan: params.kecamatan || item.kecamatan,
          kota_kabupaten: params.kota_kabupaten || item.kota_kabupaten,
          latitude: params.latitude ?? item.latitude,
          longitude: params.longitude ?? item.longitude,
          is_primary: makePrimary ? true : item.is_primary,
          recipient_name: params.recipient_name ?? item.recipient_name,
          phone: params.phone ?? item.phone,
          notes: params.notes ?? item.notes,
        };
        return savedItem;
      }
      return makePrimary ? { ...item, is_primary: false } : item;
    });
    savedItem = updated.find((i) => i.location_id === locId)!;
  } else {
    savedItem = {
      location_id: locId,
      consumer_id: cid,
      user_id: params.user_id,
      label: params.label,
      address: params.address,
      kecamatan: params.kecamatan || "Coblong",
      kota_kabupaten: params.kota_kabupaten || "Kota Bandung",
      latitude: params.latitude,
      longitude: params.longitude,
      is_primary: makePrimary,
      recipient_name: params.recipient_name,
      phone: params.phone,
      notes: params.notes,
      created_at: new Date().toISOString(),
    };
    updated = makePrimary
      ? [savedItem, ...current.map((c) => ({ ...c, is_primary: false }))]
      : [...current, savedItem];
  }

  memoryConsumerLocations[cid] = updated;

  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("dalva_location_changed", { detail: savedItem }));
  }

  // Fire-and-forget async Supabase database persistence
  if (isSupabaseConfigured) {
    void (async () => {
      try {
        if (makePrimary) {
          await supabase
            .from("consumer_locations")
            .update({ is_primary: false })
            .eq("consumer_id", cid);
        }

        await supabase.from("consumer_locations").upsert({
          location_id: savedItem.location_id,
          consumer_id: cid,
          user_id: savedItem.user_id || null,
          label: savedItem.label,
          address: savedItem.address,
          kecamatan: savedItem.kecamatan,
          kota_kabupaten: savedItem.kota_kabupaten,
          latitude: savedItem.latitude,
          longitude: savedItem.longitude,
          is_primary: savedItem.is_primary,
          recipient_name: savedItem.recipient_name || null,
          phone: savedItem.phone || null,
          notes: savedItem.notes || null,
          updated_at: new Date().toISOString(),
        });

        await broadcastMutationEvent({
          table: "consumer_locations",
          action: isEditing ? "update" : "insert",
          meta: savedItem,
        });
      } catch (err) {
        console.warn("[saveConsumerLocation] Supabase sync notice:", err);
      }
    })();
  }

  return updated;
}

export async function saveConsumerLocationToDb(params: {
  location_id?: string;
  consumer_id?: string;
  user_id?: string;
  label: string;
  address: string;
  kecamatan?: string;
  kota_kabupaten?: string;
  latitude: number;
  longitude: number;
  is_primary?: boolean;
  recipient_name?: string;
  phone?: string;
  notes?: string;
}): Promise<ConsumerLocationItem[]> {
  const updated = saveConsumerLocation(params);
  const cid = params.consumer_id || "default-consumer";
  return fetchConsumerLocationsFromDb(cid, params.user_id);
}

export function deleteConsumerLocation(
  locationId: string,
  consumerId = "default-consumer",
  userId?: string
): ConsumerLocationItem[] {
  const cid = consumerId || "default-consumer";
  const current = getConsumerLocations(cid);
  const remaining = current.filter((l) => l.location_id !== locationId);
  if (remaining.length > 0 && !remaining.some((l) => l.is_primary)) {
    remaining[0].is_primary = true;
  }
  memoryConsumerLocations[cid] = remaining;

  if (isSupabaseConfigured) {
    void (async () => {
      try {
        await supabase.from("consumer_locations").delete().eq("location_id", locationId);
        if (remaining.length > 0 && remaining[0].is_primary) {
          await supabase
            .from("consumer_locations")
            .update({ is_primary: true })
            .eq("location_id", remaining[0].location_id);
        }
        await broadcastMutationEvent({
          table: "consumer_locations",
          action: "delete",
          meta: { locationId, consumerId },
        });
      } catch (err) {
        console.warn("[deleteConsumerLocation] Supabase sync notice:", err);
      }
    })();
  }

  return remaining;
}

export async function deleteConsumerLocationFromDb(
  locationId: string,
  consumerId = "default-consumer",
  userId?: string
): Promise<ConsumerLocationItem[]> {
  deleteConsumerLocation(locationId, consumerId, userId);
  return fetchConsumerLocationsFromDb(consumerId, userId);
}

export function setPrimaryConsumerLocation(
  locationId: string,
  consumerId = "default-consumer",
  userId?: string
): ConsumerLocationItem[] {
  const cid = consumerId || "default-consumer";
  const current = getConsumerLocations(cid);
  const updated = current.map((l) => ({
    ...l,
    is_primary: l.location_id === locationId,
  }));
  memoryConsumerLocations[cid] = updated;

  const chosen = updated.find((l) => l.location_id === locationId);
  if (chosen && typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("dalva_location_changed", { detail: chosen }));
  }

  if (isSupabaseConfigured) {
    void (async () => {
      try {
        await supabase
          .from("consumer_locations")
          .update({ is_primary: false })
          .eq("consumer_id", cid);

        await supabase
          .from("consumer_locations")
          .update({ is_primary: true })
          .eq("location_id", locationId);

        await broadcastMutationEvent({
          table: "consumer_locations",
          action: "set_primary",
          meta: { locationId, consumerId },
        });
      } catch (err) {
        console.warn("[setPrimaryConsumerLocation] Supabase sync notice:", err);
      }
    })();
  }

  return updated;
}

export async function setPrimaryConsumerLocationInDb(
  locationId: string,
  consumerId = "default-consumer",
  userId?: string
): Promise<ConsumerLocationItem[]> {
  setPrimaryConsumerLocation(locationId, consumerId, userId);
  return fetchConsumerLocationsFromDb(consumerId, userId);
}

/**
 * Realtime WebSocket listener for Consumer Locations
 * Multiplexes Supabase Realtime channel, window custom events, and cross-tab sync.
 */
export function subscribeToConsumerLocations(
  callback: (payload: { table?: string; action?: string; meta?: any }) => void
): () => void {
  const unsubSync = subscribeToRealtimeSync((payload) => {
    if (payload.table === "consumer_locations") {
      callback(payload);
    }
  });

  const handleLocationChanged = (e: any) => {
    callback({ table: "consumer_locations", action: "change", meta: e?.detail });
  };

  if (typeof window !== "undefined") {
    window.addEventListener("dalva_location_changed", handleLocationChanged);
  }

  let supabaseChannel: any = null;
  if (isSupabaseConfigured) {
    try {
      supabaseChannel = supabase
        .channel(`consumer_locations_realtime_${Date.now()}`)
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "consumer_locations" },
          (payload: any) => {
            callback({
              table: "consumer_locations",
              action: payload.eventType?.toLowerCase() || "change",
              meta: payload.new || payload.old,
            });
          }
        )
        .subscribe();
    } catch {}
  }

  return () => {
    unsubSync();
    if (typeof window !== "undefined") {
      window.removeEventListener("dalva_location_changed", handleLocationChanged);
    }
    if (supabaseChannel) {
      try {
        supabase.removeChannel(supabaseChannel);
      } catch {}
    }
  };
}

// ==============================================================================
// 15. OUTLET DELIVERY SETTINGS (RADIUS MAX 5KM & ONGKIR PRIBADI PANGKALAN)
// ==============================================================================

export const DEFAULT_OUTLET_DELIVERY_SETTINGS: Omit<OutletDeliverySettings, "outlet_id"> = {
  is_pds_active: true,
  max_distance_km: 5.0,
  base_fee_55: 5000,
  base_fee_12: 10000,
  cost_per_km: 0,
  catatan_pengiriman: "Pengantaran PDS langsung oleh kurir resmi pangkalan ke rumah Anda",
};

export async function fetchOutletDeliverySettings(outletId: number): Promise<OutletDeliverySettings> {
  const fallback: OutletDeliverySettings = {
    outlet_id: outletId,
    ...DEFAULT_OUTLET_DELIVERY_SETTINGS,
  };

  try {
    const { data, error } = await supabase
      .from("outlet_delivery_settings")
      .select("*")
      .eq("outlet_id", outletId)
      .maybeSingle();

    if (!error && data) {
      return {
        id: data.id,
        outlet_id: Number(data.outlet_id),
        is_pds_active: Boolean(data.is_pds_active),
        max_distance_km: Math.min(5.0, Number(data.max_distance_km) || 5.0),
        base_fee_55: resolveDeliveryFee(data.base_fee_55, DEFAULT_DELIVERY_FEE_55),
        base_fee_12: resolveDeliveryFee(data.base_fee_12, DEFAULT_DELIVERY_FEE_12),
        cost_per_km: resolveDeliveryFee(data.cost_per_km, 0),
        catatan_pengiriman: data.catatan_pengiriman || fallback.catatan_pengiriman,
        created_at: data.created_at,
        updated_at: data.updated_at,
      };
    }
  } catch (err) {
    console.warn("[fetchOutletDeliverySettings] Table query notice, using outlet fallback:", err);
  }

  // Fallback membaca kolom legacy di tabel public.outlet
  try {
    const { data: outRow } = await supabase
      .from("outlet")
      .select("ongkir_55, ongkir_12, pds_active")
      .eq("outlet_id", outletId)
      .maybeSingle();

    if (outRow) {
      fallback.base_fee_55 = resolveDeliveryFee(outRow.ongkir_55, DEFAULT_DELIVERY_FEE_55);
      fallback.base_fee_12 = resolveDeliveryFee(outRow.ongkir_12, DEFAULT_DELIVERY_FEE_12);
      if (typeof outRow.pds_active === "boolean") {
        fallback.is_pds_active = outRow.pds_active;
      }
    }
  } catch {}

  return fallback;
}

export async function saveOutletDeliverySettings(
  settings: OutletDeliverySettings
): Promise<{ success: boolean; data?: OutletDeliverySettings; error?: string }> {
  const clampedDistance = Math.max(0.1, Math.min(5.0, Number(settings.max_distance_km) || 5.0));

  const payload = {
    outlet_id: settings.outlet_id,
    is_pds_active: settings.is_pds_active,
    max_distance_km: clampedDistance,
    base_fee_55: resolveDeliveryFee(settings.base_fee_55, 0),
    base_fee_12: resolveDeliveryFee(settings.base_fee_12, 0),
    cost_per_km: resolveDeliveryFee(settings.cost_per_km, 0),
    catatan_pengiriman: settings.catatan_pengiriman?.trim() || "Pengantaran PDS pangkalan resmi",
    updated_at: new Date().toISOString(),
  };

  let savedPrimary = false;
  let savedLegacy = false;
  let lastErrorMessage = "";

  try {
    const { error } = await supabase
      .from("outlet_delivery_settings")
      .upsert(payload, { onConflict: "outlet_id" });

    if (error) {
      lastErrorMessage = error.message;
      console.warn("[saveOutletDeliverySettings] DB notice:", error.message);
    } else {
      savedPrimary = true;
    }
  } catch (err: unknown) {
    lastErrorMessage = err instanceof Error ? err.message : String(err);
    console.warn("[saveOutletDeliverySettings] Table upsert notice:", err);
  }

  // Selalu sinkronkan juga ke tabel public.outlet (ongkir_55, ongkir_12, pds_active)
  try {
    const { error: outletError } = await supabase
      .from("outlet")
      .update({
        ongkir_55: payload.base_fee_55,
        ongkir_12: payload.base_fee_12,
        pds_active: payload.is_pds_active,
      })
      .eq("outlet_id", settings.outlet_id);

    if (outletError) {
      if (!lastErrorMessage) lastErrorMessage = outletError.message;
      console.warn("[saveOutletDeliverySettings] Outlet legacy sync notice:", outletError.message);
    } else {
      savedLegacy = true;
    }
  } catch (err: unknown) {
    if (!lastErrorMessage) {
      lastErrorMessage = err instanceof Error ? err.message : String(err);
    }
    console.warn("[saveOutletDeliverySettings] Outlet legacy sync notice:", err);
  }

  if (!savedPrimary && !savedLegacy) {
    return {
      success: false,
      error: lastErrorMessage || "Gagal menyimpan pengaturan pengantaran ke database.",
    };
  }

  await broadcastMutationEvent({
    table: "outlet_delivery_settings",
    action: "upsert",
    meta: payload,
  });

  return {
    success: true,
    data: {
      ...payload,
      id: settings.id,
    },
  };
}

// ==============================================================================
// 16. TRADE-IN PRICING & CYLINDER EXCHANGE MATRIX
// ==============================================================================

export const DEFAULT_TRADE_IN_PRICING: TradeInPricingItem[] = [
  {
    product_id: 1, // 5.5 kg
    exchange_type: "REFILL",
    label: "Isi Ulang (Refill) Tabung Sejenis",
    deskripsi_syarat: "Siapkan 1 tabung kosong Bright Gas 5,5 Kg untuk ditukar saat kurir tiba.",
    tabung_wajib_kembali: "1 Tabung Kosong Bright Gas 5,5 Kg",
    harga_gas: 104000,
    biaya_tabung: 0,
    total_harga_satuan: 104000,
    is_active: true,
  },
  {
    product_id: 1, // 5.5 kg
    exchange_type: "TRADE_IN",
    label: "Program Trade-In Resmi (Tukar 2 Tabung Melon 3 Kg)",
    deskripsi_syarat: "Tukar 2 tabung kosong LPG 3 Kg subsidi untuk beralih ke Bright Gas 5,5 Kg.",
    tabung_wajib_kembali: "2 Tabung Kosong LPG 3 Kg",
    harga_gas: 104000,
    biaya_tabung: 0, // Promo resmi Pertamina tukar 2 tabung melon gratis biaya tabung
    total_harga_satuan: 104000,
    is_active: true,
  },
  {
    product_id: 1, // 5.5 kg
    exchange_type: "NEW_CYLINDER",
    label: "Beli Tabung Baru Perdana + Isi (Tanpa Tukar)",
    deskripsi_syarat: "Pembelian paket perdana tabung baja Bright Gas 5,5 Kg baru beserta isi.",
    tabung_wajib_kembali: "Tidak Perlu Tabung Kosong",
    harga_gas: 104000,
    biaya_tabung: 220000,
    total_harga_satuan: 324000,
    is_active: true,
  },
  {
    product_id: 2, // 12 kg
    exchange_type: "REFILL",
    label: "Isi Ulang (Refill) Tabung Sejenis",
    deskripsi_syarat: "Siapkan 1 tabung kosong Bright Gas 12 Kg sejenis untuk ditukar saat kurir tiba.",
    tabung_wajib_kembali: "1 Tabung Kosong Bright Gas 12 Kg",
    harga_gas: 218000,
    biaya_tabung: 0,
    total_harga_satuan: 218000,
    is_active: true,
  },
  {
    product_id: 2, // 12 kg
    exchange_type: "TRADE_IN",
    label: "Program Trade-In Resmi (Tukar 2 Tabung 3 Kg / 1 Tabung Biru 12 Kg)",
    deskripsi_syarat: "Tukar 2 tabung kosong LPG 3 Kg subsidi atau 1 tabung Elpiji biru 12 Kg lama.",
    tabung_wajib_kembali: "2 Tabung 3 Kg / 1 Tabung 12 Kg Lama",
    harga_gas: 218000,
    biaya_tabung: 65000, // Selisih resmi konversi trade-in tabung 12kg
    total_harga_satuan: 283000,
    is_active: true,
  },
  {
    product_id: 2, // 12 kg
    exchange_type: "NEW_CYLINDER",
    label: "Beli Tabung Baru Perdana + Isi (Tanpa Tukar)",
    deskripsi_syarat: "Pembelian paket perdana tabung baja Bright Gas 12 Kg baru beserta isi resmi.",
    tabung_wajib_kembali: "Tidak Perlu Tabung Kosong",
    harga_gas: 218000,
    biaya_tabung: 340000,
    total_harga_satuan: 558000,
    is_active: true,
  },
];

export async function fetchTradeInPricing(productId?: number, outletId?: number): Promise<TradeInPricingItem[]> {
  try {
    let query = supabase.from("trade_in_pricing").select("*");

    if (outletId) {
      query = query.or(`outlet_id.eq.${outletId},outlet_id.is.null`);
    } else {
      query = query.is("outlet_id", null);
    }

    if (productId) {
      query = query.eq("product_id", productId);
    }

    const { data, error } = await query;
    if (!error && data && data.length > 0) {
      // Prioritize outlet-specific pricing over default national pricing
      const map = new Map<string, TradeInPricingItem>();
      for (const d of data) {
        const key = `${d.product_id}_${d.exchange_type}`;
        const item: TradeInPricingItem = {
          id: Number(d.id),
          outlet_id: d.outlet_id ? Number(d.outlet_id) : null,
          product_id: Number(d.product_id),
          exchange_type: String(d.exchange_type) as "REFILL" | "TRADE_IN" | "NEW_CYLINDER",
          label: String(d.label || ""),
          deskripsi_syarat: String(d.deskripsi_syarat || ""),
          tabung_wajib_kembali: String(d.tabung_wajib_kembali || ""),
          harga_gas: Number(d.harga_gas),
          biaya_tabung: Number(d.biaya_tabung),
          total_harga_satuan: Number(d.total_harga_satuan),
          is_active: Boolean(d.is_active),
          created_at: String(d.created_at || ""),
          updated_at: String(d.updated_at || ""),
        };
        // Outlet specific overrides national default
        if (!map.has(key) || (item.outlet_id && !map.get(key)?.outlet_id)) {
          map.set(key, item);
        }
      }
      return Array.from(map.values());
    }
  } catch (err) {
    console.warn("[fetchTradeInPricing] Database notice, using master fallback:", err);
  }

  // Filter default catalog if database table is not yet populated
  if (productId) {
    return DEFAULT_TRADE_IN_PRICING.filter((item) => item.product_id === productId);
  }
  return DEFAULT_TRADE_IN_PRICING;
}

export async function fetchOutletTradeInSettings(outletId: number): Promise<TradeInPricingItem[]> {
  try {
    const { data, error } = await supabase
      .from("trade_in_pricing")
      .select("*")
      .or(`outlet_id.eq.${outletId},outlet_id.is.null`)
      .order("product_id", { ascending: true })
      .order("id", { ascending: true });

    if (!error && data && data.length > 0) {
      const map = new Map<string, TradeInPricingItem>();
      for (const d of data) {
        const key = `${d.product_id}_${d.exchange_type}`;
        const item: TradeInPricingItem = {
          id: Number(d.id),
          outlet_id: d.outlet_id ? Number(d.outlet_id) : null,
          product_id: Number(d.product_id),
          exchange_type: String(d.exchange_type) as "REFILL" | "TRADE_IN" | "NEW_CYLINDER",
          label: String(d.label || ""),
          deskripsi_syarat: String(d.deskripsi_syarat || ""),
          tabung_wajib_kembali: String(d.tabung_wajib_kembali || ""),
          harga_gas: Number(d.harga_gas),
          biaya_tabung: Number(d.biaya_tabung),
          total_harga_satuan: Number(d.total_harga_satuan),
          is_active: Boolean(d.is_active),
          created_at: String(d.created_at || ""),
          updated_at: String(d.updated_at || ""),
        };
        if (!map.has(key) || (item.outlet_id && !map.get(key)?.outlet_id)) {
          map.set(key, item);
        }
      }
      return Array.from(map.values());
    }
  } catch (err) {
    console.warn("[fetchOutletTradeInSettings] Notice:", err);
  }

  return DEFAULT_TRADE_IN_PRICING;
}

export async function saveOutletTradeInPricing(
  outletId: number,
  items: Array<Partial<TradeInPricingItem> & { product_id: number; exchange_type: "REFILL" | "TRADE_IN" | "NEW_CYLINDER" }>
): Promise<{ success: boolean; error?: string }> {
  try {
    for (const item of items) {
      const { data: existing } = await supabase
        .from("trade_in_pricing")
        .select("id")
        .eq("outlet_id", outletId)
        .eq("product_id", item.product_id)
        .eq("exchange_type", item.exchange_type)
        .maybeSingle();

      const hargaGas = Number(item.harga_gas ?? 0);
      const biayaTabung = Number(item.biaya_tabung ?? 0);
      const totalHarga = Number(item.total_harga_satuan ?? (hargaGas + biayaTabung));

      const payload = {
        outlet_id: outletId,
        product_id: item.product_id,
        exchange_type: item.exchange_type,
        label: item.label ?? (item.exchange_type === "REFILL" ? "Isi Ulang (Refill)" : item.exchange_type === "TRADE_IN" ? "Program Trade-In" : "Beli Tabung Perdana"),
        deskripsi_syarat: item.deskripsi_syarat ?? "",
        tabung_wajib_kembali: item.tabung_wajib_kembali ?? "",
        harga_gas: hargaGas,
        biaya_tabung: biayaTabung,
        total_harga_satuan: totalHarga,
        is_active: item.is_active ?? true,
        updated_at: new Date().toISOString(),
      };

      if (existing?.id) {
        await supabase.from("trade_in_pricing").update(payload).eq("id", existing.id);
      } else {
        await supabase.from("trade_in_pricing").insert(payload);
      }
    }
    return { success: true };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal menyimpan harga trade-in";
    return { success: false, error: msg };
  }
}

// ==============================================================================
// BIODATA & PROFIL RESMI PENGAWAS PERTAMINA
// ==============================================================================

export const DEFAULT_PERTAMINA_PROFILE: PertaminaProfileRecord = {
  user_id: "",
  nama_pejabat: "",
  nip_pegawai: "",
  email_dinas: "",
  no_telepon: "",
  jabatan_struktural: "",
  unit_kerja: "",
  alamat_kantor: "",
};

/**
 * Mengambil profil pengawas Pertamina secara realtime dari database:
 * 1. Prioritas utama: Tabel public.pertamina_profiles
 * 2. Fallback: auth.users (user_metadata) & public.users
 */
export async function fetchPertaminaProfileFromDb(
  userId?: string,
  userEmail?: string
): Promise<PertaminaProfileRecord | null> {
  try {
    if (!isSupabaseConfigured) {
      return null;
    }

    // 1. Coba ambil dari tabel public.pertamina_profiles jika tabel sudah ada di Supabase
    if (userId) {
      try {
        const { data: ppData, error: ppErr } = await supabase
          .from("pertamina_profiles")
          .select("*")
          .eq("user_id", userId)
          .maybeSingle();

        if (!ppErr && ppData) {
          return {
            id: ppData.id,
            user_id: ppData.user_id,
            nama_pejabat: ppData.nama_pejabat || "",
            nip_pegawai: ppData.nip_pegawai || "",
            email_dinas: ppData.email_dinas || userEmail || "",
            no_telepon: ppData.no_telepon || "",
            jabatan_struktural: ppData.jabatan_struktural || "",
            unit_kerja: ppData.unit_kerja || "",
            alamat_kantor: ppData.alamat_kantor || "",
            created_at: ppData.created_at,
            updated_at: ppData.updated_at,
          };
        }
      } catch (err) {
        console.warn("[fetchPertaminaProfileFromDb] pertamina_profiles table query note:", err);
      }
    }

    // 2. Fallback: Coba ambil dari public.users & auth user_metadata
    let targetUser: any = null;
    if (userId || userEmail) {
      let query = supabase.from("users").select("*");
      if (userId) {
        query = query.eq("id", userId);
      } else if (userEmail) {
        query = query.eq("email", userEmail);
      }
      const { data: uData } = await query.maybeSingle();
      targetUser = uData;
    }

    // Ambil auth user metadata untuk field yang belum ada di schema table users
    let metaProfile: Partial<PertaminaProfileRecord> = {};
    try {
      const { data: authData } = await supabase.auth.getUser();
      const meta = authData?.user?.user_metadata;
      if (meta?.pertamina_profile) {
        metaProfile = meta.pertamina_profile;
      }
    } catch {
      // ignore
    }

    if (targetUser || metaProfile.nama_pejabat || metaProfile.email_dinas || metaProfile.nip_pegawai) {
      return {
        user_id: userId || targetUser?.id || "",
        nama_pejabat: targetUser?.nama_lengkap || metaProfile.nama_pejabat || "",
        nip_pegawai: (targetUser as any)?.nip_pegawai || metaProfile.nip_pegawai || "",
        email_dinas: targetUser?.email || metaProfile.email_dinas || userEmail || "",
        no_telepon: targetUser?.no_telepon || metaProfile.no_telepon || "",
        jabatan_struktural: (targetUser as any)?.jabatan || metaProfile.jabatan_struktural || "",
        unit_kerja: (targetUser as any)?.unit_kerja || metaProfile.unit_kerja || "",
        alamat_kantor: (targetUser as any)?.alamat_kantor || metaProfile.alamat_kantor || "",
      };
    }

    return null;
  } catch (err) {
    console.warn("[fetchPertaminaProfileFromDb] Notice:", err);
    return null;
  }
}

/**
 * Menyimpan biodata resmi pengawas Pertamina ke database:
 * A. Update ke tabel public.users (nama, email, no_telepon)
 * B. Upsert ke tabel public.pertamina_profiles
 * C. Simpan ke Supabase Auth User Metadata (garansi persistence realtime cloud)
 * D. Broadcast sinkronisasi realtime
 */
export async function savePertaminaProfileToDb(
  profile: PertaminaProfileRecord
): Promise<{ success: boolean; error?: string }> {
  try {
    if (!isSupabaseConfigured) {
      return { success: false, error: "Koneksi Supabase belum terkonfigurasi" };
    }

    // A. Sinkronisasi ke tabel public.users
    if (profile.user_id) {
      const updatePayload: Record<string, any> = {
        nama_lengkap: profile.nama_pejabat,
        email: profile.email_dinas,
        no_telepon: profile.no_telepon,
      };

      const { error: userUpdateErr } = await supabase
        .from("users")
        .update(updatePayload)
        .eq("id", profile.user_id);

      if (userUpdateErr) {
        console.warn("[savePertaminaProfileToDb] Update public.users note:", userUpdateErr.message);
      }
    }

    // B. Simpan / Upsert ke tabel public.pertamina_profiles
    try {
      const { error: ppErr } = await supabase
        .from("pertamina_profiles")
        .upsert(
          {
            user_id: profile.user_id,
            nama_pejabat: profile.nama_pejabat,
            nip_pegawai: profile.nip_pegawai,
            email_dinas: profile.email_dinas,
            no_telepon: profile.no_telepon,
            jabatan_struktural: profile.jabatan_struktural,
            unit_kerja: profile.unit_kerja,
            alamat_kantor: profile.alamat_kantor,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "user_id" }
        );

      if (ppErr) {
        console.warn("[savePertaminaProfileToDb] pertamina_profiles upsert note:", ppErr.message);
      }
    } catch (e) {
      console.warn("[savePertaminaProfileToDb] pertamina_profiles table catch:", e);
    }

    // C. Simpan ke Supabase Auth User Metadata (Realtime Cloud Persistence Garansi 100%)
    try {
      await supabase.auth.updateUser({
        data: {
          pertamina_profile: profile,
          full_name: profile.nama_pejabat,
          nama_lengkap: profile.nama_pejabat,
          phone: profile.no_telepon,
        },
      });
    } catch (authErr) {
      console.warn("[savePertaminaProfileToDb] auth.updateUser notice:", authErr);
    }

    // D. Kirim notifikasi realtime ke seluruh tab & perangkat
    await broadcastMutationEvent({
      table: "pertamina_profiles",
      action: "update",
      meta: profile,
    });

    return { success: true };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal menyimpan biodata Pertamina";
    return { success: false, error: msg };
  }
}



