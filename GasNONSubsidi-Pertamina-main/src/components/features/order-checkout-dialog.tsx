"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  RiCloseLine,
  RiCheckLine,
  RiTruckLine,
  RiBankCardLine,
  RiMoneyDollarCircleLine,
  RiUpload2Line,
  RiWhatsappFill,
  RiArrowRightLine,
  RiArrowLeftLine,
  RiInformationLine,
  RiShieldCheckLine,
  RiMapPin2Line,
  RiUser3Line,
  RiAlertLine,
  RiNavigationLine,
  RiStore2Line,
  RiCheckboxCircleLine,
  RiCrosshair2Line,
} from "react-icons/ri";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { PhoneInput } from "@/components/ui/phone-input";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/components/ui/toast";
import { GasEntity, ConsumerLocationItem, OutletDeliverySettings, TradeInPricingItem } from "@/types";
import {
  logConsumerOrderToDb,
  fetchConsumerLocationsFromDb,
  getConsumerLocations,
  fetchOutletDeliverySettings,
  fetchTradeInPricing,
  DEFAULT_TRADE_IN_PRICING,
  subscribeToRealtimeSync,
} from "@/lib/supabaseService";
import { calculateConsumerDeliveryFee } from "@/lib/deliveryPricing";
import { calculateDistanceKm } from "@/lib/databaseService";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

export interface OrderCheckoutDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: {
    title: string;
    image: string;
    price: number;
    stock: number;
    is55kg?: boolean;
    productId?: number;
    distanceKm?: number;
  } | null;
  outlet: GasEntity | null;
  initialDistanceKm?: number | null;
  userCoords?: { lat: number; lng: number } | null;
  onSuccess?: () => void;
}

export function OrderCheckoutDialog({
  open,
  onOpenChange,
  product,
  outlet,
  initialDistanceKm,
  userCoords,
  onSuccess,
}: OrderCheckoutDialogProps) {
  const { user } = useAuth();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [submitting, setSubmitting] = useState(false);

  // User Profile & Saved Addresses
  const [savedAddresses, setSavedAddresses] = useState<ConsumerLocationItem[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>("custom");

  // Step 1: Data Pemesan & Jumlah Tabung
  const [qty, setQty] = useState(1);
  const [nama, setNama] = useState("");
  const [phone, setPhone] = useState("");
  const [alamat, setAlamat] = useState("");
  const [catatan, setCatatan] = useState("");

  // Metode Pengambilan: Diantar Kurir PDS vs Ambil Sendiri di Pangkalan
  const [metodePengiriman, setMetodePengiriman] = useState<"DELIVERY" | "PICKUP">("DELIVERY");

  // Delivery Settings, Distance & Trade-In Matrix
  const [deliverySettings, setDeliverySettings] = useState<OutletDeliverySettings | null>(null);
  const [tradeInPricingList, setTradeInPricingList] = useState<TradeInPricingItem[]>(DEFAULT_TRADE_IN_PRICING);
  const [consumerCoords, setConsumerCoords] = useState<{ lat: number; lng: number } | null>(null);

  const applySavedAddress = (addr: ConsumerLocationItem) => {
    setNama(addr.recipient_name || user?.nama_lengkap || "");
    setPhone(addr.phone || user?.no_telepon || "");
    const parts = [
      addr.address,
      addr.kecamatan ? `Kec. ${addr.kecamatan}` : "",
      addr.kota_kabupaten || "",
    ].filter(Boolean);
    setAlamat(parts.join(", ") || addr.address);
    if (addr.notes) {
      setCatatan(addr.notes);
    }
    if (addr.latitude && addr.longitude) {
      setConsumerCoords({ lat: Number(addr.latitude), lng: Number(addr.longitude) });
    } else {
      setConsumerCoords(null);
    }
  };

  // Sync user profile & saved addresses when dialog opens
  useEffect(() => {
    if (!open) return;

    let isMounted = true;
    const initUserData = async () => {
      if (!user) {
        setSelectedAddressId("custom");
        return;
      }

      const identifier = user.email || user.no_telepon || user.id;
      const initial = getConsumerLocations(identifier);
      if (isMounted && initial.length > 0) {
        setSavedAddresses(initial);
      }

      const dbLocations = await fetchConsumerLocationsFromDb(identifier, user.id);
      if (isMounted) {
        const locationsToUse = dbLocations && dbLocations.length > 0 ? dbLocations : initial;
        setSavedAddresses(locationsToUse);

        if (locationsToUse.length > 0) {
          const primary = locationsToUse.find((l) => l.is_primary) || locationsToUse[0];
          setSelectedAddressId(primary.location_id);
          applySavedAddress(primary);
        } else {
          setSelectedAddressId("custom");
          if (user.nama_lengkap) setNama(user.nama_lengkap);
          if (user.no_telepon) setPhone(user.no_telepon);
        }
      }
    };

    initUserData();

    return () => {
      isMounted = false;
    };
  }, [open, user]);

  // Load outlet delivery settings & trade-in matrix
  useEffect(() => {
    if (!open || !outlet) return;

    let isMounted = true;
    const numOutletId =
      typeof outlet.id === "number"
        ? outlet.id
        : parseInt(String(outlet.id).replace(/\D/g, ""), 10) || 1;

    const loadOutletData = async () => {
      const [deliv, tradeIn] = await Promise.all([
        fetchOutletDeliverySettings(numOutletId),
        fetchTradeInPricing(is55 ? 1 : is12 ? 2 : undefined, numOutletId),
      ]);

      if (isMounted) {
        if (deliv) setDeliverySettings(deliv);
        if (tradeIn && tradeIn.length > 0) setTradeInPricingList(tradeIn);
      }
    };

    void loadOutletData();

    const unsubscribe = subscribeToRealtimeSync((payload) => {
      if (payload.table === "outlet_delivery_settings" || payload.table === "outlet") {
        void loadOutletData();
      }
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [open, outlet]);

  const handleSelectAddress = (locId: string) => {
    setSelectedAddressId(locId);
    if (locId === "custom") {
      setNama(user?.nama_lengkap || "");
      setPhone(user?.no_telepon || "");
      setAlamat("");
      setCatatan("");
      setConsumerCoords(null);
      return;
    }
    const chosen = savedAddresses.find((l) => l.location_id === locId);
    if (chosen) {
      applySavedAddress(chosen);
    }
  };

  // Step 2: Pembayaran
  // Logika Point 5: Jika outlet punya nomor rekening, bisa pilih COD atau Transfer.
  // Jika outlet TIDAK punya rekening, otomatis terkunci murni ke COD.
  const hasBankAccount = Boolean(outlet?.nomor_rekening && outlet.nomor_rekening.trim() !== "");
  const [metodeBayar, setMetodeBayar] = useState<"COD" | "TRANSFER">("COD");
  const [buktiBayarBase64, setBuktiBayarBase64] = useState<string>("");
  const [buktiBayarName, setBuktiBayarName] = useState<string>("");

  // Step 3: Success state summary
  const [completedOrder, setCompletedOrder] = useState<any>(null);

  // Varian Tabung Gas
  const is55 = Boolean(product?.is55kg || product?.title.toLowerCase().includes("5.5") || product?.title.toLowerCase().includes("5,5"));
  const is12 = Boolean(product?.title.toLowerCase().includes("12"));
  const canExchange = is55 || is12;
  const [tukarOption, setTukarOption] = useState<"REFILL" | "TRADE_IN" | "NEW_CYLINDER">("REFILL");

  // SmartPin GPS: sinkronisasi cerdas titik lokasi pemesan
  const [smartPinActive, setSmartPinActive] = useState<boolean>(true);
  const [liveGpsCoords, setLiveGpsCoords] = useState<{ lat: number; lng: number } | null>(userCoords || null);

  // Auto-acquire browser GPS coordinates if not already present
  useEffect(() => {
    if (!open) return;
    if (typeof window !== "undefined" && navigator?.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setLiveGpsCoords({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          });
          if (!consumerCoords) {
            setConsumerCoords({
              lat: pos.coords.latitude,
              lng: pos.coords.longitude,
            });
          }
        },
        () => {},
        { enableHighAccuracy: true, timeout: 6000 }
      );
    }
  }, [open, consumerCoords]);

  // Kalkulasi Geografis Jarak (Haversine)
  const outletLat = Number(outlet?.latitude) || 0;
  const outletLng = Number(outlet?.longitude) || 0;

  // SmartPin: Prioritaskan live GPS jika aktif, atau fallback koordinat alamat tersimpan
  const targetGps = liveGpsCoords || userCoords;
  const effectiveCoords = smartPinActive && targetGps ? targetGps : (consumerCoords || targetGps);
  const consumerLat = effectiveCoords?.lat || 0;
  const consumerLng = effectiveCoords?.lng || 0;

  const calculatedDistance =
    consumerLat && consumerLng && outletLat && outletLng
      ? calculateDistanceKm(consumerLat, consumerLng, outletLat, outletLng)
      : null;

  // Prioritaskan jarak terhitung GPS, atau jarak dari props katalog produk / initialDistanceKm
  const distanceKm =
    calculatedDistance !== null
      ? calculatedDistance
      : (product?.distanceKm ?? initialDistanceKm ?? null);

  const isPickup = metodePengiriman === "PICKUP";
  const maxAllowedDistance = deliverySettings?.max_distance_km ?? 5.0;
  const isOutOfRange = !isPickup && distanceKm !== null && distanceKm > maxAllowedDistance;

  // Match exchange fees to the selected SKU; pricing rows exist for multiple gas sizes.
  const pricingProductId = product?.productId || (is55 ? 1 : is12 ? 2 : 0);
  const refillOption = tradeInPricingList.find(
    (opt) => opt.product_id === pricingProductId && opt.exchange_type === "REFILL"
  );
  const tradeInOption = tradeInPricingList.find(
    (opt) => opt.product_id === pricingProductId && opt.exchange_type === "TRADE_IN"
  );
  const newCylOption = tradeInPricingList.find(
    (opt) => opt.product_id === pricingProductId && opt.exchange_type === "NEW_CYLINDER"
  );

  const isTradeInAvailable = tradeInOption ? tradeInOption.is_active : true;
  const isNewCylAvailable = newCylOption ? newCylOption.is_active : true;

  // Auto-switch away from disabled options
  useEffect(() => {
    if (tukarOption === "TRADE_IN" && !isTradeInAvailable) {
      setTukarOption("REFILL");
    } else if (tukarOption === "NEW_CYLINDER" && !isNewCylAvailable) {
      setTukarOption("REFILL");
    }
  }, [tukarOption, isTradeInAvailable, isNewCylAvailable]);

  // Basis harga gas pangkalan: selalu prioritaskan harga dinamis yang ditetapkan oleh outlet
  const outletGasPrice =
    Number(product?.price) > 0
      ? Number(product?.price)
      : (is55 ? 104000 : is12 ? 218000 : 24000);

  // Biaya tambahan tabung berdasarkan matriks penukaran (jika ada)
  const refillFee = refillOption?.biaya_tabung ?? 0;
  const tradeInFee = tradeInOption?.biaya_tabung ?? 0;
  const newCylFee = newCylOption?.biaya_tabung ?? (is55 ? 220000 : 340000);

  const refillPrice = outletGasPrice + refillFee;
  const tradeInPrice = outletGasPrice + tradeInFee;
  const newCylPrice = outletGasPrice + newCylFee;

  const unitProductPrice =
    tukarOption === "NEW_CYLINDER"
      ? newCylPrice
      : tukarOption === "TRADE_IN"
      ? tradeInPrice
      : refillPrice;

  const subtotalProducts = unitProductPrice * qty;

  // Hitung ongkir: pertahankan Rp 0 (Gratis Ongkir) maupun nominal di bawah standar Rp 5.000 / Rp 10.000
  const {
    baseDelivery,
    costPerKm,
    extraKmFee,
    courierDeliveryFee,
    deliveryFee,
    isFreeCourierDelivery,
  } = calculateConsumerDeliveryFee({
    isPickup,
    is55,
    baseFee55: deliverySettings?.base_fee_55,
    baseFee12: deliverySettings?.base_fee_12,
    fallbackFee55: outlet?.ongkir_55,
    fallbackFee12: outlet?.ongkir_12,
    costPerKm: deliverySettings?.cost_per_km,
    distanceKm,
  });
  const totalPrice = subtotalProducts + deliveryFee;

  // Reset modal when closing/opening
  const handleOpenChange = (val: boolean) => {
    if (!val) {
      setTimeout(() => {
        setStep(1);
        setSubmitting(false);
        setQty(1);
        setNama("");
        setPhone("");
        setAlamat("");
        setCatatan("");
        setTukarOption("REFILL");
        setMetodeBayar("COD");
        setMetodePengiriman("DELIVERY");
        setBuktiBayarBase64("");
        setBuktiBayarName("");
        setCompletedOrder(null);
        setSelectedAddressId("custom");
        setConsumerCoords(null);
      }, 300);
    }
    onOpenChange(val);
  };

  const handleNextToPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!product || (product.stock ?? 0) <= 0) {
      toast.error("Stok Tidak Tersedia", "Maaf, stok produk fisik sedang kosong (0 tabung) di outlet ini.");
      return;
    }
    if (!isPickup && isOutOfRange) {
      toast.error(
        "Alamat di Luar Jangkauan",
        `Jarak alamat Anda (${distanceKm?.toFixed(1)} km) melebihi batas pengantaran maksimal pangkalan (${maxAllowedDistance} km). Anda dapat memilih opsi "Ambil Sendiri di Pangkalan".`
      );
      return;
    }
    if (!nama.trim()) {
      toast.error("Nama Pemesan Wajib Diisi", "Mohon isi nama lengkap Anda.");
      return;
    }
    if (!phone.trim() || phone.trim().length < 9) {
      toast.error("Nomor WhatsApp Tidak Valid", "Mohon isi nomor HP aktif untuk konfirmasi.");
      return;
    }
    if (!isPickup && !alamat.trim()) {
      toast.error("Alamat Pengantaran Wajib Diisi", "Mohon masukkan alamat lengkap pengantaran.");
      return;
    }
    setStep(2);
  };

  const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/jpg"];
  const ALLOWED_EXTENSIONS = [".jpg", ".jpeg", ".png"];
  const MAX_FILE_SIZE = 1.2 * 1024 * 1024; // 1.2 MB

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // 1. Validasi ekstensi file untuk mencegah bypass MIME type
    const ext = "." + (file.name.split(".").pop()?.toLowerCase() || "");
    const isExtensionValid = ALLOWED_EXTENSIONS.includes(ext);

    // 2. Validasi MIME type murni gambar raster (mencegah SVG, XML, HTML, atau Script)
    const isMimeValid = ALLOWED_MIME_TYPES.includes(file.type.toLowerCase());

    if (!isExtensionValid || !isMimeValid) {
      toast.error(
        "Format File Ditolak",
        "Hanya diperbolehkan format gambar JPG, JPEG, atau PNG."
      );
      e.target.value = "";
      setBuktiBayarBase64("");
      setBuktiBayarName("");
      return;
    }

    // 3. Validasi batas ukuran file (maksimal 1,2 MB)
    if (file.size > MAX_FILE_SIZE) {
      toast.error(
        "Ukuran File Melebihi 1,2 MB",
        `Ukuran file bukti pembayaran ${(file.size / (1024 * 1024)).toFixed(1)} MB melebihi batas maksimal 1,2 MB. Harap gunakan foto struk dengan ukuran lebih kecil.`
      );
      e.target.value = "";
      setBuktiBayarBase64("");
      setBuktiBayarName("");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      // 4. Verifikasi header Base64 Data URL aman
      if (
        !result ||
        (!result.startsWith("data:image/jpeg;base64,") &&
          !result.startsWith("data:image/png;base64,") &&
          !result.startsWith("data:image/jpg;base64,"))
      ) {
        toast.error("Format Data Tidak Valid", "File gambar terdeteksi tidak valid atau berisiko.");
        e.target.value = "";
        setBuktiBayarBase64("");
        setBuktiBayarName("");
        return;
      }

      setBuktiBayarBase64(result);
      setBuktiBayarName(file.name);
      toast.success("Bukti Pembayaran Terunggah", `${file.name} (${(file.size / 1024).toFixed(0)} KB)`);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitOrder = async () => {
    if (metodeBayar === "TRANSFER") {
      if (!buktiBayarBase64) {
        toast.error("Bukti Pembayaran Diperlukan", "Harap unggah struk atau tangkapan layar bukti transfer bank.");
        return;
      }
    }

    if (!outlet || !product) return;

    setSubmitting(true);
    try {
      const tukarLabel = !canExchange
        ? "Produk Non-Tabung Tukar"
        : tukarOption === "REFILL"
        ? is55 ? "Isi Ulang (Tukar 1 Tabung Bright Gas 5,5 Kg)" : "Isi Ulang (Tukar 1 Tabung Bright Gas 12 Kg)"
        : tukarOption === "TRADE_IN"
        ? is55 ? "Trade-In Resmi (Tukar 2 Tabung Melon 3 Kg)" : "Trade-In Resmi (Tukar 2 Tabung 3 Kg / 1 Tabung 12 Kg Lama)"
        : "Beli Tabung Baru Perdana + Isi (Tanpa Tukar Tabung)";

      const fulfillmentPrefix = isPickup
        ? "[PENGAMBILAN:AMBIL_SENDIRI]"
        : "[PENGAMBILAN:PDS_KURIR]";

      const finalCatatan = canExchange
        ? `${fulfillmentPrefix} [${tukarOption}: ${tukarLabel}] ${catatan ? `Catatan: ${catatan}` : ""}`.trim()
        : `${fulfillmentPrefix} ${catatan ? `Catatan: ${catatan}` : ""}`.trim();

      const finalAlamat = isPickup
        ? `Ambil Sendiri di Pangkalan: ${outlet.name} (${outlet.address || "Pangkalan Resmi"})`
        : alamat.trim();

      const orderPayload = {
        outletId: outlet.id,
        namaOutlet: outlet.name,
        namaProduk: product.title,
        productId: product.productId || (is55 ? 1 : is12 ? 2 : 3),
        jumlah: qty,
        metodePengiriman: isPickup ? "Ambil_Sendiri_Pangkalan" : "Antar_Kurir_Pangkalan",
        catatanLokasi: finalCatatan,
        userId: user?.id || null,
        consumerDetails: {
          userId: user?.id || null,
          email: user?.email || undefined,
          nama: nama.trim(),
          phone: phone.trim(),
          alamat: finalAlamat,
          metode: metodeBayar,
          harga_jual: unitProductPrice,
          total_harga: unitProductPrice * qty,
          ongkir: deliveryFee,
          total: totalPrice,
          tipePenukaran: canExchange ? tukarOption : "NONE",
          keteranganTukar: tukarLabel,
          metodePengiriman: isPickup ? "Ambil_Sendiri_Pangkalan" : "Antar_Kurir_Pangkalan",
          jarakKm: distanceKm ?? undefined,
          bukti: buktiBayarBase64 || undefined,
        },
      };

      const logged = await logConsumerOrderToDb(orderPayload);
      if (typeof window !== "undefined" && logged?.id) {
        try {
          const raw = localStorage.getItem("GASkeun_guest_orders");
          const list: number[] = raw ? JSON.parse(raw) : [];
          if (!list.includes(logged.id)) {
            list.unshift(logged.id);
            localStorage.setItem("GASkeun_guest_orders", JSON.stringify(list.slice(0, 50)));
          }
        } catch {}
      }

      setCompletedOrder({
        nama,
        phone,
        alamat: finalAlamat,
        produk: product.title,
        total: totalPrice,
        metode: metodeBayar,
        metodePengiriman: isPickup ? "Ambil Sendiri di Pangkalan" : "Diantar Kurir (PDS)",
        isPickup,
        tukarLabel,
        outletName: outlet.name,
        outletAddress: outlet.address,
        outletPhone: outlet.phone,
      });

      setStep(3);
      if (onSuccess) onSuccess();
      toast.success("Pesanan Berhasil Dikirim!", "Pangkalan telah menerima pesanan Anda.");
    } catch (err: any) {
      toast.error("Gagal Menyimpan Pesanan", err?.message || "Terjadi kendala pada jaringan.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!product || !outlet) return null;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent showCloseButton={false} className="w-full sm:max-w-lg max-h-[90dvh] flex flex-col p-4 overflow-y-auto rounded-2xl sm:rounded-3xl bg-white border border-slate-200 shadow-2xl">
        <DialogHeader className="p-3.5 sm:p-4 bg-slate-50/90 border-b border-slate-100 flex flex-row items-center justify-between shrink-0">
          <div className="min-w-0 pr-2">
            <DialogTitle className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-1.5">
              {isPickup ? (
                <RiStore2Line className="text-emerald-600 size-4 shrink-0" />
              ) : (
                <RiTruckLine className="text-[#0037B8] size-4 shrink-0" />
              )}
              <span className="truncate">
                {isPickup ? "Pesan & Ambil di Pangkalan" : "Pesan Antar Gas (PDS)"}
              </span>
            </DialogTitle>
            <DialogDescription className="text-[11px] sm:text-xs text-slate-500 mt-0.5 truncate">
              {outlet.name} • {isPickup ? "Ambil Sendiri di Pangkalan" : "PDS Siap Kirim"}
            </DialogDescription>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[10px] sm:text-xs font-bold px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full bg-blue-100 text-[#0037B8]">
              Langkah {step}/2
            </span>
            <button
              type="button"
              onClick={() => handleOpenChange(false)}
              className="size-7 sm:size-8 rounded-full hover:bg-slate-200/70 text-slate-400 hover:text-slate-700 flex items-center justify-center transition"
              aria-label="Tutup modal"
            >
              <RiCloseLine className="size-4" />
            </button>
          </div>
        </DialogHeader>

        {/* STEP 1: INPUT DATA DIRI PEMESAN */}
        {step === 1 && (
          <form onSubmit={handleNextToPayment} className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5 sm:space-y-4">
            {/* Ringkasan Singkat Produk & Stepper Jumlah */}
            <div className="p-3 sm:p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
              <div className="flex items-center gap-3">
                <div className="relative size-12 shrink-0 bg-white rounded-lg p-1 border border-slate-100 flex items-center justify-center">
                  <Image
                    src={product.image}
                    alt={product.title}
                    width={40}
                    height={40}
                    className="object-contain max-h-10"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">{product.title}</p>
                  <p className="text-xs sm:text-sm font-semibold text-[#0037B8]">
                    Rp {unitProductPrice.toLocaleString("id-ID")}{" "}
                    <span className="text-[10px] text-slate-500 font-normal">
                      / tabung {tukarOption === "NEW_CYLINDER" ? "(Paket Perdana Tabung Baru)" : tukarOption === "TRADE_IN" ? "(Trade-In)" : "(Refill)"}
                    </span>
                  </p>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] sm:text-[11px] text-slate-500 mt-0.5">
                    <span>
                      {isPickup ? "Bebas Ongkir: " : "Ongkir PDS: "}
                      <strong
                        className={
                          isPickup || deliveryFee === 0 ? "text-emerald-700" : "text-slate-700"
                        }
                      >
                        {isPickup
                          ? "Rp 0"
                          : deliveryFee === 0
                          ? "Gratis Ongkir (Rp 0)"
                          : `Rp ${deliveryFee.toLocaleString("id-ID")}`}
                      </strong>
                    </span>
                    {distanceKm !== null && (
                      <span className={cn(
                        "font-semibold",
                        !isPickup && isOutOfRange ? "text-red-600" : "text-emerald-700"
                      )}>
                        • Jarak: {distanceKm.toFixed(1)} km {!isPickup && isOutOfRange ? `(Maks. ${maxAllowedDistance} km)` : ""}
                      </span>
                    )}
                  </div>
                </div>
                <Badge
                  className={cn(
                    "text-[10px] font-bold",
                    (product.stock ?? 0) > 0
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-red-50 text-red-700 border-red-200"
                  )}
                >
                  {(product.stock ?? 0) > 0 ? `Stok: ${product.stock}` : "Stok Kosong"}
                </Badge>
              </div>

              {product.stock <= 0 && (
                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold flex items-center gap-2">
                  <RiInformationLine className="size-4 shrink-0 text-amber-600" />
                  <span>Stok fisik di outlet ini sedang habis (0 tabung). Pemesanan tidak dapat diproses.</span>
                </div>
              )}

              {/* Stepper Jumlah Pembelian */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-200/80">
                <span className="text-xs sm:text-sm font-semibold text-slate-700">Jumlah Tabung:</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setQty((prev) => Math.max(1, prev - 1))}
                    disabled={qty <= 1 || product.stock <= 0}
                    className="size-8 sm:size-7 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 text-slate-700 font-bold text-sm sm:text-xs flex items-center justify-center transition"
                  >
                    -
                  </button>
                  <span className="w-8 text-center font-bold text-sm sm:text-xs text-slate-900">{product.stock <= 0 ? 0 : qty}</span>
                  <button
                    type="button"
                    onClick={() => setQty((prev) => Math.min(Math.max(1, product.stock), prev + 1))}
                    disabled={qty >= product.stock || product.stock <= 0}
                    className="size-8 sm:size-7 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 text-slate-700 font-bold text-sm sm:text-xs flex items-center justify-center transition"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            {/* OPSI STATUS / PENUKARAN TABUNG (Untuk Bright Gas 5.5 kg & 12 kg) */}
            {canExchange && (
              <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200/80 space-y-2">
                <div className="flex items-center justify-between gap-1.5 text-xs sm:text-sm font-bold text-slate-800">
                  <div className="flex items-center gap-1.5">
                    <RiInformationLine className="size-4 text-[#0037B8] shrink-0" />
                    <span>Pilihan Opsi Tabung Gas:</span>
                  </div>
                  <span className="text-[10px] text-slate-500 font-normal">Tarif Terkonfigurasi Pangkalan</span>
                </div>
                <div className="grid grid-cols-1 gap-2 pt-0.5">
                  {/* OPSI 1: REFILL */}
                  <label
                    className={cn(
                      "flex items-start justify-between gap-2.5 p-2.5 rounded-lg border text-xs cursor-pointer transition",
                      tukarOption === "REFILL"
                        ? "bg-white border-[#0037B8] shadow-xs text-slate-900"
                        : "bg-white/60 border-slate-200 text-slate-600 hover:bg-white"
                    )}
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <input
                        type="radio"
                        name="tukarOption"
                        value="REFILL"
                        checked={tukarOption === "REFILL"}
                        onChange={() => setTukarOption("REFILL")}
                        className="mt-0.5 text-[#0037B8]"
                      />
                      <div>
                        <span className="font-bold text-slate-800 block">Isi Ulang (Refill) Tabung Sejenis</span>
                        <span className="text-[11px] text-slate-500 block mt-0.5">
                          {refillOption?.deskripsi_syarat ||
                            (is55
                              ? "Siapkan 1 tabung kosong Bright Gas 5,5 Kg untuk ditukar saat kurir tiba."
                              : "Siapkan 1 tabung kosong Bright Gas 12 Kg sejenis untuk ditukar.")}
                        </span>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-slate-900 shrink-0 bg-slate-100 px-2 py-0.5 rounded-md">
                      Rp {refillPrice.toLocaleString("id-ID")}
                    </span>
                  </label>

                  {/* OPSI 2: TRADE-IN */}
                  <label
                    className={cn(
                      "flex items-start justify-between gap-2.5 p-2.5 rounded-lg border text-xs transition",
                      !isTradeInAvailable
                        ? "opacity-60 bg-slate-100/60 border-slate-200 cursor-not-allowed"
                        : tukarOption === "TRADE_IN"
                        ? "bg-white border-[#0037B8] shadow-xs text-slate-900 cursor-pointer"
                        : "bg-white/60 border-slate-200 text-slate-600 hover:bg-white cursor-pointer"
                    )}
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <input
                        type="radio"
                        name="tukarOption"
                        value="TRADE_IN"
                        disabled={!isTradeInAvailable}
                        checked={tukarOption === "TRADE_IN"}
                        onChange={() => isTradeInAvailable && setTukarOption("TRADE_IN")}
                        className="mt-0.5 text-[#0037B8]"
                      />
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-slate-800 block">
                            {tradeInOption?.label ||
                              (is55
                                ? "Program Trade-In Resmi (Tukar 2 Tabung Melon 3 Kg)"
                                : "Program Trade-In Resmi (Tukar 2 Tabung 3 Kg / 1 Tabung 12 Kg Biru)")}
                          </span>
                          {!isTradeInAvailable && (
                            <span className="text-[10px] text-amber-700 font-bold bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                              Layanan Tidak Aktif di Pangkalan Ini
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-slate-500 block mt-0.5">
                          {tradeInOption?.deskripsi_syarat ||
                            (is55
                              ? "Siapkan 2 tabung kosong LPG 3 Kg subsidi untuk diserahkan ke kurir."
                              : "Siapkan 2 tabung kosong 3 Kg atau 1 tabung Elpiji 12 Kg biru lama.")}
                        </span>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-slate-900 shrink-0 bg-slate-100 px-2 py-0.5 rounded-md">
                      Rp {tradeInPrice.toLocaleString("id-ID")}
                    </span>
                  </label>

                  {/* OPSI 3: NEW CYLINDER */}
                  <label
                    className={cn(
                      "flex items-start justify-between gap-2.5 p-2.5 rounded-lg border text-xs transition",
                      !isNewCylAvailable
                        ? "opacity-60 bg-slate-100/60 border-slate-200 cursor-not-allowed"
                        : tukarOption === "NEW_CYLINDER"
                        ? "bg-white border-[#0037B8] shadow-xs text-slate-900 cursor-pointer"
                        : "bg-white/60 border-slate-200 text-slate-600 hover:bg-white cursor-pointer"
                    )}
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <input
                        type="radio"
                        name="tukarOption"
                        value="NEW_CYLINDER"
                        disabled={!isNewCylAvailable}
                        checked={tukarOption === "NEW_CYLINDER"}
                        onChange={() => isNewCylAvailable && setTukarOption("NEW_CYLINDER")}
                        className="mt-0.5 text-[#0037B8]"
                      />
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-slate-800 block">
                            {newCylOption?.label || "Beli Tabung Perdana + Isi (Tanpa Tukar)"}
                          </span>
                          {!isNewCylAvailable && (
                            <span className="text-[10px] text-amber-700 font-bold bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                              Stok Tabung Baru Kosong
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-slate-500 block mt-0.5">
                          {newCylOption?.deskripsi_syarat ||
                            "Paket tabung baja baru perdana bagi konsumen yang belum memiliki tabung kosong."}
                        </span>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-[#0037B8] shrink-0 bg-blue-100/70 px-2 py-0.5 rounded-md">
                      Rp {newCylPrice.toLocaleString("id-ID")}
                    </span>
                  </label>
                </div>
              </div>
            )}

            {/* METODE PENGAMBILAN TABUNG GAS */}
            <div className="space-y-2">
              <Label className="text-xs sm:text-sm font-semibold text-slate-800 block">
                Metode Pengambilan Tabung Gas
              </Label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {/* Opsi 1: Diantar Kurir Pangkalan (PDS) */}
                <div
                  onClick={() => setMetodePengiriman("DELIVERY")}
                  className={cn(
                    "p-3 rounded-xl border text-xs transition cursor-pointer flex flex-col justify-between gap-2",
                    metodePengiriman === "DELIVERY"
                      ? "border-[#0037B8] bg-blue-50/50 shadow-xs ring-1 ring-[#0037B8]"
                      : "border-slate-200 bg-white hover:bg-slate-50 text-slate-600"
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className={cn(
                        "size-7 rounded-lg flex items-center justify-center shrink-0",
                        metodePengiriman === "DELIVERY" ? "bg-[#0037B8] text-white" : "bg-slate-100 text-slate-600"
                      )}>
                        <RiTruckLine className="size-4" />
                      </div>
                      <div>
                        <span className="font-bold text-slate-900 block text-xs">Diantar Kurir (PDS)</span>
                        <span className="text-[10px] text-slate-500">Antar langsung ke rumah</span>
                      </div>
                    </div>
                    <div className={cn(
                      "size-4 rounded-full border flex items-center justify-center mt-0.5 shrink-0 transition",
                      metodePengiriman === "DELIVERY" ? "border-[#0037B8] bg-[#0037B8] text-white" : "border-slate-300 bg-white"
                    )}>
                      {metodePengiriman === "DELIVERY" && <RiCheckLine className="size-3 stroke-[3]" />}
                    </div>
                  </div>
                  <div className="pt-1.5 border-t border-slate-200/60 flex items-center justify-between text-[11px]">
                    <span className="text-slate-500">Ongkos Kirim:</span>
                    <span
                      className={cn(
                        "font-bold font-mono",
                        isFreeCourierDelivery ? "text-emerald-700" : "text-[#0037B8]"
                      )}
                    >
                      {isFreeCourierDelivery
                        ? "Gratis Ongkir (Rp 0)"
                        : `Rp ${courierDeliveryFee.toLocaleString("id-ID")}`}
                      {distanceKm ? ` (${distanceKm.toFixed(1)} km)` : ""}
                    </span>
                  </div>
                </div>

                {/* Opsi 2: Ambil Sendiri di Pangkalan */}
                <div
                  onClick={() => setMetodePengiriman("PICKUP")}
                  className={cn(
                    "p-3 rounded-xl border text-xs transition cursor-pointer flex flex-col justify-between gap-2",
                    metodePengiriman === "PICKUP"
                      ? "border-emerald-600 bg-emerald-50/50 shadow-xs ring-1 ring-emerald-600"
                      : "border-slate-200 bg-white hover:bg-slate-50 text-slate-600"
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className={cn(
                        "size-7 rounded-lg flex items-center justify-center shrink-0",
                        metodePengiriman === "PICKUP" ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-600"
                      )}>
                        <RiStore2Line className="size-4" />
                      </div>
                      <div>
                        <span className="font-bold text-slate-900 block text-xs">Ambil di Pangkalan</span>
                        <span className="text-[10px] text-slate-500">Bawa tabung ke outlet</span>
                      </div>
                    </div>
                    <div className={cn(
                      "size-4 rounded-full border flex items-center justify-center mt-0.5 shrink-0 transition",
                      metodePengiriman === "PICKUP" ? "border-emerald-600 bg-emerald-600 text-white" : "border-slate-300 bg-white"
                    )}>
                      {metodePengiriman === "PICKUP" && <RiCheckLine className="size-3 stroke-[3]" />}
                    </div>
                  </div>
                  <div className="pt-1.5 border-t border-slate-200/60 flex items-center justify-between text-[11px]">
                    <span className="text-slate-500">Ongkos Kirim:</span>
                    <span className="font-bold font-mono text-emerald-700 bg-emerald-100/80 px-1.5 py-0.2 rounded text-[10px]">
                      Bebas Ongkir (Rp 0)
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* JIKA AMBIL SENDIRI: TAMPILKAN TITIK AMBIL PANGKALAN */}
            {isPickup && (
              <div className="p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/60 space-y-1.5">
                <div className="flex items-center gap-2 text-emerald-800 font-bold text-xs">
                  <RiStore2Line className="size-4 text-emerald-600" />
                  <span>Titik Pengambilan Tabung Gas</span>
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-900">{outlet.name}</p>
                  <p className="text-[11px] text-slate-600 leading-relaxed mt-0.5">
                    {outlet.address || "Pangkalan resmi Bright Gas Pertamina"}
                    {outlet.subdistrict ? `, Kec. ${outlet.subdistrict}` : ""}
                    {outlet.region ? `, ${outlet.region}` : ""}
                  </p>
                </div>
                <div className="pt-1 text-[10px] text-emerald-700 font-medium flex items-center gap-1.5">
                  <RiCheckboxCircleLine className="size-3.5 shrink-0 text-emerald-600" />
                  <span>Bebas ongkir. Bawa tabung kosong Anda ke pangkalan ini setelah pesanan dikonfirmasi.</span>
                </div>
              </div>
            )}

            {/* INFORMASI AKUN LOGIN & ALAMAT TERSIMPAN (HANYA MUNCUL BILA DIANTAR KURIR) */}
            {!isPickup && user && (
              <div className="p-3 sm:p-3.5 rounded-xl bg-slate-50 border border-slate-200/90 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="size-7 rounded-full bg-[#0037B8]/10 text-[#0037B8] flex items-center justify-center font-bold text-xs shrink-0">
                      <RiUser3Line className="size-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-800 truncate">
                        {user.nama_lengkap || user.email}
                      </p>
                      <p className="text-[10px] text-slate-500 truncate">
                        Akun Konsumen Terhubung
                      </p>
                    </div>
                  </div>
                  <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] font-bold shrink-0">
                    ✓ Otomatis Terisi
                  </Badge>
                </div>

                {/* DAFTAR PILIHAN ALAMAT TERSIMPAN */}
                {savedAddresses.length > 0 && (
                  <div className="space-y-1.5 pt-1 border-t border-slate-200/80">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-700 flex items-center gap-1">
                        <RiMapPin2Line className="size-3.5 text-[#0037B8]" />
                        <span>Pilih Alamat Pengantaran:</span>
                      </span>
                      <Link
                        href="/dashboard/konsumen"
                        target="_blank"
                        className="text-[10px] font-semibold text-[#0037B8] hover:underline"
                      >
                        Kelola Alamat ↗
                      </Link>
                    </div>

                    <div className="flex items-center justify-between p-2 rounded-xl bg-blue-50/70 border border-blue-200/80 text-xs mb-1">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <RiCrosshair2Line className="size-4 text-[#0037B8] shrink-0" />
                        <div className="truncate">
                          <span className="font-bold text-slate-800">SmartPin GPS: </span>
                          <span className="text-slate-600">
                            {targetGps
                              ? `${targetGps.lat.toFixed(4)}, ${targetGps.lng.toFixed(4)} (${distanceKm ?? "-"} km)`
                              : "Mencari koordinat..."}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSmartPinActive(!smartPinActive)}
                        className={cn(
                          "px-2.5 py-1 rounded-lg font-bold text-[11px] transition shrink-0 cursor-pointer",
                          smartPinActive
                            ? "bg-[#0037B8] text-white shadow-2xs"
                            : "bg-white text-slate-600 border border-slate-300 hover:bg-slate-100"
                        )}
                      >
                        {smartPinActive ? "✓ SmartPin Aktif" : "Gunakan SmartPin"}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-2">
                      {savedAddresses.map((addr) => {
                        const isSelected = selectedAddressId === addr.location_id;
                        return (
                          <button
                            key={addr.location_id}
                            type="button"
                            onClick={() => handleSelectAddress(addr.location_id)}
                            className={cn(
                              "text-left p-2.5 rounded-xl border transition flex items-start justify-between gap-2",
                              isSelected
                                ? "bg-blue-50/90 border-[#0037B8] ring-1 ring-[#0037B8]/20 shadow-2xs"
                                : "bg-white border-slate-200 hover:border-slate-300"
                            )}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 mb-0.5">
                                <span className="font-bold text-xs text-slate-900 truncate">
                                  {addr.label || "Alamat Utama"}
                                </span>
                                {addr.is_primary && (
                                  <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-blue-100 text-[#0037B8]">
                                    Utama
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-slate-600 line-clamp-1">
                                {addr.address}
                                {addr.kecamatan ? `, Kec. ${addr.kecamatan}` : ""}
                                {addr.kota_kabupaten ? `, ${addr.kota_kabupaten}` : ""}
                              </p>
                              <p className="text-[10px] text-slate-400 mt-0.5">
                                Penerima: <strong className="text-slate-600">{addr.recipient_name || user.nama_lengkap}</strong> ({addr.phone || user.no_telepon})
                                {addr.notes ? ` · Catatan: "${addr.notes}"` : ""}
                              </p>
                            </div>
                            <div className="mt-1">
                              <div
                                className={cn(
                                  "size-4 rounded-full border flex items-center justify-center transition",
                                  isSelected
                                    ? "border-[#0037B8] bg-[#0037B8] text-white"
                                    : "border-slate-300 bg-white"
                                )}
                              >
                                {isSelected && <RiCheckLine className="size-3 stroke-[3]" />}
                              </div>
                            </div>
                          </button>
                        );
                      })}

                      <button
                        type="button"
                        onClick={() => handleSelectAddress("custom")}
                        className={cn(
                          "text-left p-2 rounded-xl border border-dashed transition flex items-center justify-between text-xs font-semibold",
                          selectedAddressId === "custom"
                            ? "bg-slate-100 border-[#0037B8] text-[#0037B8]"
                            : "bg-white border-slate-300 text-slate-500 hover:bg-slate-50"
                        )}
                      >
                        <span>+ Gunakan Alamat Lain / Input Manual</span>
                        <div
                          className={cn(
                            "size-4 rounded-full border flex items-center justify-center transition",
                            selectedAddressId === "custom"
                              ? "border-[#0037B8] bg-[#0037B8] text-white"
                              : "border-slate-300 bg-white"
                          )}
                        >
                          {selectedAddressId === "custom" && <RiCheckLine className="size-3 stroke-[3]" />}
                        </div>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="space-y-3">
              <div className="space-y-1">
                <Label htmlFor="cust_name" className="text-xs sm:text-sm font-semibold text-slate-700">
                  Nama Pemesan <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="cust_name"
                  placeholder="Contoh: Ibu Rina / Pak Budi"
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  className="h-10 sm:h-9 text-sm sm:text-xs rounded-xl"
                  required
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="cust_phone" className="text-xs sm:text-sm font-semibold text-slate-700">
                  Nomor Telepon / WhatsApp <span className="text-red-500">*</span>
                </Label>
                <PhoneInput
                  id="cust_phone"
                  defaultCountry="ID"
                  placeholder="812 3456 7890"
                  value={phone}
                  onChange={(val) => setPhone(val)}
                />
              </div>

              {!isPickup && (
                <div className="space-y-1">
                  <Label htmlFor="cust_address" className="text-xs sm:text-sm font-semibold text-slate-700">
                    Alamat Lengkap Pengantaran <span className="text-red-500">*</span>
                  </Label>
                  <Textarea
                    id="cust_address"
                    rows={3}
                    placeholder="Nama Jalan, No. Rumah, RT/RW, Kelurahan, Patokan (misal: dekat Masjid / pagar hitam)..."
                    value={alamat}
                    onChange={(e) => setAlamat(e.target.value)}
                    className="text-sm sm:text-xs resize-none leading-relaxed rounded-xl min-h-[75px]"
                    required
                  />
                </div>
              )}

              <div className="space-y-1">
                <Label htmlFor="cust_notes" className="text-xs sm:text-sm font-semibold text-slate-700">
                  Catatan Tambahan (Opsional)
                </Label>
                <Input
                  id="cust_notes"
                  placeholder={isPickup ? "Misal: Rencana ambil jam 16.00 WIB" : "Misal: Titip di pos satpam / Bel rusak"}
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                  className="h-10 sm:h-9 text-sm sm:text-xs rounded-xl"
                />
              </div>
            </div>

            {!isPickup && isOutOfRange && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-start justify-between gap-2.5">
                <div className="flex items-start gap-2.5">
                  <RiAlertLine className="size-4 shrink-0 text-red-600 mt-0.5" />
                  <div>
                    <p className="font-bold">Alamat di Luar Radius Pengantaran</p>
                    <p className="text-[11px] text-red-700 mt-0.5 leading-relaxed">
                      Jarak alamat Anda ({distanceKm?.toFixed(1)} km) melebihi batas pengantaran pangkalan ini (Maks. {maxAllowedDistance} km).
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setMetodePengiriman("PICKUP")}
                  className="text-[11px] font-bold text-emerald-700 border-emerald-300 hover:bg-emerald-50 shrink-0 h-7"
                >
                  Ambil Sendiri
                </Button>
              </div>
            )}

            <div className="pt-2 flex items-center justify-between gap-3 border-t border-slate-100">
              <Button
                type="button"
                variant="ghost"
                onClick={() => handleOpenChange(false)}
                className="h-10 sm:h-9 text-xs sm:text-sm text-slate-500 hover:text-slate-800 rounded-xl"
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={!product || (product.stock ?? 0) <= 0 || (!isPickup && isOutOfRange)}
                className="h-10 sm:h-9 bg-[#0037B8] hover:bg-[#00247D] text-white text-xs sm:text-sm font-bold gap-1.5 px-4 rounded-xl shadow-xs disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <span>{!isPickup && isOutOfRange ? `Di Luar Radius (${distanceKm?.toFixed(1)} km)` : (product?.stock ?? 0) <= 0 ? "Stok Habis" : "Lanjut ke Pembayaran"}</span>
                <RiArrowRightLine className="size-3.5" />
              </Button>
            </div>
          </form>
        )}

        {/* STEP 2: RINCIAN HARGA, PILIH METODE BAYAR & BUKTI TRANSFER */}
        {step === 2 && (
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
            {/* Rincian Biaya */}
            <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 space-y-2 text-xs sm:text-sm">
              <div className="flex justify-between text-slate-600">
                <span>{product.title} (×{qty} tabung)</span>
                <span className="font-semibold text-slate-900 font-mono">
                  Rp {subtotalProducts.toLocaleString("id-ID")}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>
                  {isPickup ? (
                    <span className="flex items-center gap-1.5 text-emerald-700 font-medium">
                      <RiStore2Line className="size-3.5" />
                      <span>Ambil Sendiri di Pangkalan</span>
                    </span>
                  ) : extraKmFee > 0 ? (
                    <span>Ongkos Kirim ({distanceKm ? distanceKm.toFixed(1) : ""} km)</span>
                  ) : (
                    <span>Ongkos Kirim Flat ({is55 ? "5.5 kg" : "12 kg"})</span>
                  )}
                </span>
                <span className={cn(
                  "font-bold font-mono",
                  isPickup || deliveryFee === 0 ? "text-emerald-700" : "text-slate-900"
                )}>
                  {isPickup
                    ? "Bebas Ongkir (Rp 0)"
                    : deliveryFee === 0
                    ? "Gratis Ongkir (Rp 0)"
                    : `Rp ${deliveryFee.toLocaleString("id-ID")}`}
                </span>
              </div>
              {/* Formula rincian biaya dinamis jika > 1 km */}
              {!isPickup && extraKmFee > 0 && distanceKm && (
                <div className="text-[10px] text-slate-500 flex justify-between pt-0.5 border-t border-slate-200/50">
                  <span>
                    Tarif dasar (1 km) Rp {baseDelivery.toLocaleString("id-ID")} + Tambahan {(distanceKm - 1).toFixed(1)} km × Rp {costPerKm.toLocaleString("id-ID")}/km
                  </span>
                  <span className="font-mono text-slate-600">
                    +Rp {extraKmFee.toLocaleString("id-ID")}
                  </span>
                </div>
              )}
              <div className="border-t border-slate-200 pt-2 flex justify-between items-center font-bold text-sm sm:text-base">
                <span className="text-slate-900">Total Pembayaran</span>
                <span className="text-[#0037B8] font-mono font-extrabold text-base sm:text-lg">
                  Rp {totalPrice.toLocaleString("id-ID")}
                </span>
              </div>
            </div>

            {/* Pilihan Metode Pembayaran (Logika Poin 5) */}
            <div className="space-y-2">
              <Label className="text-xs sm:text-sm font-semibold text-slate-800 block">
                Metode Pembayaran
              </Label>

              {/* Opsi 1: Bayar Tunai (COD) - Selalu Aktif */}
              <div
                onClick={() => setMetodeBayar("COD")}
                className={`p-3 sm:p-3.5 rounded-xl border cursor-pointer transition flex items-center gap-3 ${
                  metodeBayar === "COD"
                    ? "border-[#0037B8] bg-blue-50/50 shadow-2xs ring-1 ring-[#0037B8]"
                    : "border-slate-200 hover:border-slate-300 bg-white"
                }`}
              >
                <div
                  className={`size-4 rounded-full border flex items-center justify-center shrink-0 ${
                    metodeBayar === "COD"
                      ? "border-[#0037B8] bg-[#0037B8]"
                      : "border-slate-300"
                  }`}
                >
                  {metodeBayar === "COD" && (
                    <div className="size-1.5 rounded-full bg-white" />
                  )}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-1.5">
                    <RiMoneyDollarCircleLine className="size-4 text-emerald-600 shrink-0" />
                    <span className="text-xs sm:text-sm font-bold text-slate-900">
                      {isPickup ? "Bayar Tunai di Pangkalan (COD)" : "Bayar Tunai di Tempat (COD)"}
                    </span>
                  </div>
                  <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
                    {isPickup
                      ? "Bayar langsung ke kasir/petugas pangkalan saat mengambil tabung gas."
                      : "Bayar langsung ke kurir saat tabung gas tiba di rumah."}
                  </p>
                </div>
              </div>

              {/* Opsi 2: Transfer Bank (Hanya aktif jika pangkalan punya rekening) */}
              {hasBankAccount ? (
                <div
                  onClick={() => setMetodeBayar("TRANSFER")}
                  className={`p-3 sm:p-3.5 rounded-xl border cursor-pointer transition flex items-center gap-3 ${
                    metodeBayar === "TRANSFER"
                      ? "border-[#0037B8] bg-blue-50/50 shadow-2xs ring-1 ring-[#0037B8]"
                      : "border-slate-200 hover:border-slate-300 bg-white"
                  }`}
                >
                  <div
                    className={`size-4 rounded-full border flex items-center justify-center shrink-0 ${
                      metodeBayar === "TRANSFER"
                        ? "border-[#0037B8] bg-[#0037B8]"
                        : "border-slate-300"
                    }`}
                  >
                    {metodeBayar === "TRANSFER" && (
                      <div className="size-1.5 rounded-full bg-white" />
                    )}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-1.5">
                      <RiBankCardLine className="size-4 text-[#0037B8] shrink-0" />
                      <span className="text-xs sm:text-sm font-bold text-slate-900">
                        Transfer Bank Pangkalan
                      </span>
                    </div>
                    <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
                      Transfer ke rekening resmi pangkalan & sertakan bukti transfer.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-amber-50/80 border border-amber-200 flex items-start gap-2">
                  <RiInformationLine className="size-4 text-amber-600 shrink-0 mt-0.5" />
                  <p className="text-[11px] sm:text-xs text-amber-800 leading-relaxed">
                    Pangkalan ini hanya melayani pembayaran <strong>Bayar Tunai di Tempat (COD)</strong> karena belum mengaktifkan rekening transfer bank.
                  </p>
                </div>
              )}
            </div>

            {/* Detail Transfer & Upload Bukti jika memilih Transfer Bank */}
            {metodeBayar === "TRANSFER" && hasBankAccount && (
              <div className="p-3.5 rounded-xl border border-blue-200 bg-blue-50/40 space-y-3">
                <div className="space-y-1 text-xs sm:text-sm">
                  <p className="text-[10px] font-bold text-[#0037B8] uppercase tracking-wider">
                    Rekening Tujuan Pangkalan
                  </p>
                  <p className="font-bold text-slate-900">
                    Bank {outlet.nama_bank || "BCA"} •{" "}
                    <span className="font-mono text-sm tracking-wide text-[#0037B8]">
                      {outlet.nomor_rekening}
                    </span>
                  </p>
                  <p className="text-slate-600 text-[11px]">
                    a.n. {outlet.atas_nama_rekening || outlet.name}
                  </p>
                </div>

                <div className="space-y-1.5 border-t border-blue-200/60 pt-2.5">
                  <Label htmlFor="upload_proof" className="text-xs sm:text-sm font-semibold text-slate-800 flex items-center justify-between">
                    <span>Upload Bukti Pembayaran <span className="text-red-500">*</span></span>
                    {buktiBayarName && (
                      <span className="text-[10px] text-emerald-600 font-bold truncate max-w-[150px]">
                        ✓ {buktiBayarName}
                      </span>
                    )}
                  </Label>
                  <Input
                    id="upload_proof"
                    type="file"
                    accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                    onChange={handleFileUpload}
                    className="h-10 sm:h-9 text-xs file:mr-2 file:py-1 file:px-2 file:rounded-md file:border-0 file:text-[10px] file:font-semibold file:bg-blue-100 file:text-[#0037B8] hover:file:bg-blue-200 bg-white"
                  />
                  <div className="flex items-center justify-between text-[10px] text-slate-500 px-0.5">
                    <span>Hanya <strong>JPG, JPEG, PNG</strong></span>
                    <span className="font-semibold text-slate-600">Maksimal 1,2 MB</span>
                  </div>
                  {buktiBayarBase64 && (
                    <div className="mt-2 relative w-full h-28 rounded-lg overflow-hidden border border-slate-200 bg-white flex items-center justify-center group">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={buktiBayarBase64}
                        alt="Preview Bukti Transfer"
                        className="h-full object-contain"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setBuktiBayarBase64("");
                          setBuktiBayarName("");
                          const el = document.getElementById("upload_proof") as HTMLInputElement;
                          if (el) el.value = "";
                        }}
                        className="absolute top-1.5 right-1.5 bg-red-600 hover:bg-red-700 text-white text-[10px] font-bold px-2 py-0.5 rounded shadow-xs transition cursor-pointer"
                      >
                        Hapus
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="pt-2 flex items-center justify-between gap-3 border-t border-slate-100">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setStep(1)}
                className="h-10 sm:h-9 text-xs sm:text-sm text-slate-600 gap-1 rounded-xl"
                disabled={submitting}
              >
                <RiArrowLeftLine className="size-3.5" />
                <span>Kembali</span>
              </Button>
              <Button
                type="button"
                onClick={handleSubmitOrder}
                disabled={submitting}
                className="h-10 sm:h-9 bg-[#0037B8] hover:bg-[#00247D] text-white text-xs sm:text-sm font-bold gap-1.5 px-4 rounded-xl shadow-xs"
              >
                {submitting ? "Memproses..." : "Selesaikan Pesanan ✓"}
              </Button>
            </div>
          </div>
        )}

        {/* STEP 3: PESANAN SELESAI & OPSI KONFIRMASI WHATSAPP */}
        {step === 3 && completedOrder && (
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 text-center space-y-4">
            <div className="size-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <RiCheckLine className="size-6 stroke-[3]" />
            </div>

            <div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900">Pesanan Berhasil Dikirim!</h3>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Pangkalan <strong>{completedOrder.outletName}</strong> telah menerima rincian pemesanan Anda.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-left text-xs sm:text-sm space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500">Pemesan:</span>
                <span className="font-semibold text-slate-900">{completedOrder.nama}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Metode Pengambilan:</span>
                <span className="font-bold text-emerald-700">{completedOrder.metodePengiriman}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Lokasi / Alamat:</span>
                <span className="font-semibold text-slate-800 text-[11px] text-right max-w-[200px] truncate" title={completedOrder.alamat}>
                  {completedOrder.alamat}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Produk:</span>
                <span className="font-semibold text-slate-900">{completedOrder.produk}</span>
              </div>
              {completedOrder.tukarLabel && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Opsi Tukar:</span>
                  <span className="font-semibold text-slate-800 text-[11px] text-right max-w-[200px]">
                    {completedOrder.tukarLabel}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-500">Metode Bayar:</span>
                <span className="font-bold text-[#0037B8]">
                  {completedOrder.metode === "TRANSFER" ? "Transfer Bank" : "Bayar Tunai di Tempat (COD)"}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-1.5">
                <span className="text-slate-500">Total Tagihan:</span>
                <span className="font-bold text-emerald-700 text-sm sm:text-base">
                  Rp {completedOrder.total.toLocaleString("id-ID")}
                </span>
              </div>
            </div>

            {/* Tombol Konfirmasi WhatsApp Langsung */}
            {completedOrder.outletPhone && (
              <a
                href={`https://wa.me/${completedOrder.outletPhone.replace(/\D/g, "").replace(/^0/, "62")}?text=${encodeURIComponent(
                  completedOrder.isPickup
                    ? `Halo ${completedOrder.outletName}, saya *${completedOrder.nama}* baru saja memesan *${completedOrder.produk}* melalui website GASkeun.\n\n🏪 Metode: Ambil Sendiri di Pangkalan\n🔁 Status Tabung: ${
                        completedOrder.tukarLabel || "Refill Tabung Sejenis"
                      }\n💳 Pembayaran: ${
                        completedOrder.metode === "TRANSFER" ? "Transfer Bank (Bukti sudah terunggah)" : "COD (Bayar Tunai di Pangkalan)"
                      }\n💰 Total: Rp ${completedOrder.total.toLocaleString("id-ID")}\n\nSaya akan segera datang ke pangkalan untuk mengambil pesanan tabung gas. Terima kasih!`
                    : `Halo ${completedOrder.outletName}, saya *${completedOrder.nama}* baru saja memesan *${completedOrder.produk}* melalui website GASkeun.\n\n📍 Alamat Antar: ${completedOrder.alamat}\n🔁 Status Tabung: ${
                        completedOrder.tukarLabel || "Refill Tabung Sejenis"
                      }\n💳 Pembayaran: ${
                        completedOrder.metode === "TRANSFER" ? "Transfer Bank (Bukti sudah terunggah)" : "COD (Bayar Tunai di Tempat)"
                      }\n💰 Total: Rp ${completedOrder.total.toLocaleString("id-ID")}\n\nMohon bantu diproses ya, terima kasih!`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 h-11 px-4 rounded-xl bg-[#25D366] hover:bg-[#20ba5a] text-white text-xs sm:text-sm font-bold shadow-2xs transition"
              >
                <RiWhatsappFill className="size-4" />
                <span>Konfirmasi Cepat via WhatsApp</span>
              </a>
            )}

            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              className="w-full h-10 text-xs sm:text-sm rounded-xl"
            >
              Tutup
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
