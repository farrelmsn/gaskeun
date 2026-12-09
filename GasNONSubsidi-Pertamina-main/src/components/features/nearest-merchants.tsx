"use client";

import React, { useState, useMemo, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  RiStore2Line,
  RiMapPin2Line,
  RiStarFill,
  RiArrowRightLine,
  RiCheckLine,
  RiCloseCircleLine,
  RiCloseLine,
  RiPhoneFill,
  RiWhatsappFill,
  RiTruckLine,
  RiShieldCheckLine,
  RiCrosshair2Line,
  RiLoader4Line,
} from "react-icons/ri";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  fetchLiveGasEntities,
  toStockStatus,
  subscribeToRealtimeSync,
} from "@/lib/supabaseService";
import { reverseGeocodeCoordinates } from "@/lib/geocodingService";
import type { GasEntity } from "@/types";
import { cn } from "@/lib/utils";
import { OrderCheckoutDialog } from "@/components/features/order-checkout-dialog";

interface NearestMerchantsProps {
  selectedCategory?: string;
}

interface ProductItem {
  id: string;
  title: string;
  image: string;
  price: number;
  stock: number;
  deliveryReady: boolean;
  distanceKm: number;
  soldCount?: number;
}

function getDistanceFromLatLonInKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

export function NearestMerchants({ selectedCategory = "lpg" }: NearestMerchantsProps) {
  const [entities, setEntities] = useState<GasEntity[]>([]);
  const [selectedOutletId, setSelectedOutletId] = useState<string>("");
  const [activeOrderProduct, setActiveOrderProduct] = useState<ProductItem | null>(null);
  const [checkoutProduct, setCheckoutProduct] = useState<any | null>(null);

  // Real-time consumer geolocation states
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locatingUser, setLocatingUser] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [detectedAddress, setDetectedAddress] = useState<string | null>(null);

  const handleGetLiveLocation = () => {
    if (typeof window === "undefined" || !navigator.geolocation) {
      setGeoError("Browser/perangkat Anda tidak mendukung fitur Geolocation.");
      return;
    }
    setLocatingUser(true);
    setGeoError(null);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setUserCoords({ lat, lng });
        setLocatingUser(false);

        try {
          const res = await reverseGeocodeCoordinates(lat, lng);
          if (res?.kecamatan && res?.kotaKabupaten) {
            setDetectedAddress(`${res.kecamatan}, ${res.kotaKabupaten}`);
          } else if (res?.namaJalan) {
            setDetectedAddress(res.namaJalan);
          } else {
            setDetectedAddress(`GPS (${lat.toFixed(4)}, ${lng.toFixed(4)})`);
          }
        } catch {
          setDetectedAddress(`GPS (${lat.toFixed(4)}, ${lng.toFixed(4)})`);
        }
      },
      (err) => {
        setLocatingUser(false);
        if (err.code === 1) {
          setGeoError("Izin lokasi GPS ditolak oleh browser. Silakan aktifkan izin lokasi.");
        } else {
          setGeoError("Gagal mendeteksi lokasi GPS. Silakan pilih wilayah manual.");
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  // Attempt non-intrusive geolocation on mount if already granted
  useEffect(() => {
    if (typeof window !== "undefined" && navigator?.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          setUserCoords({ lat, lng });
          reverseGeocodeCoordinates(lat, lng)
            .then((res) => {
              if (res?.kecamatan && res?.kotaKabupaten) {
                setDetectedAddress(`${res.kecamatan}, ${res.kotaKabupaten}`);
              } else if (res?.namaJalan) {
                setDetectedAddress(res.namaJalan);
              }
            })
            .catch(() => {});
        },
        () => {},
        { enableHighAccuracy: false, timeout: 5000, maximumAge: 300000 }
      );
    }
  }, []);

  // Live database synchronization across 3 roles (Outlet physical stock, Agent operational area, Pertamina verification)
  useEffect(() => {
    let isMounted = true;
    fetchLiveGasEntities()
      .then((data) => {
        if (isMounted && data) {
          setEntities(data);
        }
      })
      .catch(() => {});

    const unsubscribe = subscribeToRealtimeSync((payload) => {
      if (
        !payload?.table ||
        payload.table === "inventory_balances" ||
        payload.table === "outlet" ||
        payload.table === "mitra"
      ) {
        fetchLiveGasEntities().then((data) => {
          if (isMounted && data) {
            setEntities(data);
          }
        });
      }
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  // Calculate real distance to every outlet from the database based on consumer's GPS or central reference
  const outletsWithDistance = useMemo(() => {
    const outlets = entities.filter((s) => s.type === "outlet");
    const pool = outlets.length > 0 ? outlets : entities;
    // Default reference is Bandung center (-6.9175, 107.6191) if GPS is not yet acquired
    const refLat = userCoords?.lat ?? -6.9175;
    const refLng = userCoords?.lng ?? 107.6191;

    return pool
      .map((outlet) => {
        const lat = typeof outlet.latitude === "number" ? outlet.latitude : -6.9175;
        const lng = typeof outlet.longitude === "number" ? outlet.longitude : 107.6191;
        const dist = getDistanceFromLatLonInKm(refLat, refLng, lat, lng);
        return {
          ...outlet,
          calculatedDistance: dist,
        };
      })
      .sort((a, b) => a.calculatedDistance - b.calculatedDistance);
  }, [entities, userCoords]);

  // Hanya tampilkan outlet dalam radius 0–5 km dari lokasi user
  const outletsInRadius = useMemo(() => {
    return outletsWithDistance.filter((o) => o.calculatedDistance <= 5.0);
  }, [outletsWithDistance]);

  // When GPS or outlets list is loaded/updated, auto-select the closest outlet within 0-5 km
  useEffect(() => {
    if (outletsInRadius.length > 0) {
      if (!selectedOutletId || !outletsInRadius.some((o) => o.id === selectedOutletId)) {
        setSelectedOutletId(outletsInRadius[0].id);
      }
    } else {
      setSelectedOutletId("");
    }
  }, [outletsInRadius, selectedOutletId]);

  const nearestStore = useMemo(() => {
    if (outletsInRadius.length === 0) return null;
    if (selectedOutletId) {
      const found = outletsInRadius.find((o) => o.id === selectedOutletId);
      if (found) return found;
    }
    return outletsInRadius[0];
  }, [outletsInRadius, selectedOutletId]);

  const currentDistanceKm = nearestStore?.calculatedDistance ?? 1.8;

  const nearestProducts = useMemo((): ProductItem[] => {
    if (!nearestStore) return [];
    const s12 = nearestStore.stocks.find((s) => s.productId === "bright_gas_12");
    const s55 = nearestStore.stocks.find((s) => s.productId === "bright_gas_5_5");
    const sCan = nearestStore.stocks.find((s) => s.productId === "bright_gas_can_220");
    const s50 = nearestStore.stocks.find((s) => s.productId === "elpiji_50");

    const stock12 = s12?.quantity ?? 0;
    const stock55 = s55?.quantity ?? 0;
    const stockCan = sCan?.quantity ?? 0;
    const stock50 = s50?.quantity ?? 0;

    const price12 = s12?.price || 218000;
    const price55 = s55?.price || 104000;
    const priceCan = sCan?.price || 24000;
    const price50 = s50?.price || 890000;

    return [
      {
        id: `${nearestStore.id}-12kg-refill`,
        title: "Bright Gas 12 Kg (Refill & Trade-In)",
        image: "/images/products/bright-gas-12kg.png",
        price: price12,
        stock: stock12,
        deliveryReady: Boolean(nearestStore.pdsStatus && stock12 > 0),
        distanceKm: currentDistanceKm,
      },
      {
        id: `${nearestStore.id}-55kg-refill`,
        title: "Bright Gas 5,5 Kg (Refill & Trade-In)",
        image: "/images/products/bright-gas-5-5kg.png",
        price: price55,
        stock: stock55,
        deliveryReady: Boolean(nearestStore.pdsStatus && stock55 > 0),
        distanceKm: currentDistanceKm,
        soldCount: 14,
      },
      {
        id: `${nearestStore.id}-canister-220`,
        title: "Bright Gas Canister 220 gr",
        image: "/images/products/bright-gas-5-5kg.png",
        price: priceCan,
        stock: stockCan,
        deliveryReady: Boolean(nearestStore.pdsStatus && stockCan > 0),
        distanceKm: currentDistanceKm,
      },
      {
        id: `${nearestStore.id}-elpiji-50kg`,
        title: "Elpiji Non-Subsidi 50 Kg",
        image: "/images/products/bright-gas-12kg.png",
        price: price50,
        stock: stock50,
        deliveryReady: Boolean(nearestStore.pdsStatus && stock50 > 0),
        distanceKm: currentDistanceKm,
      },
    ];
  }, [nearestStore, currentDistanceKm]);

  const handleOrderViaWhatsApp = () => {
    if (!nearestStore || !activeOrderProduct) return;
    const wa = nearestStore.whatsapp || "6281399887766";
    const msg = `Halo ${nearestStore.name}, saya ingin menanyakan ketersediaan stok ${activeOrderProduct.title}. Apakah stok (${activeOrderProduct.stock} tabung) saat ini tersedia di pangkalan? Terima kasih.`;
    window.open(`https://wa.me/${wa}?text=${encodeURIComponent(msg)}`, "_blank");
    setActiveOrderProduct(null);
  };

  return (
    <section className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
      {/* Heading Section: Merchant terdekat dari alamat tujuan (Persis PDS MyPertamina) */}
      <div className="pb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Image
            src="/icons/merchant.svg"
            alt="Outlet Terdekat"
            width={32}
            height={32}
            className="size-6 sm:size-8 object-contain shrink-0"
          />
          <h2 className="text-xs sm:text-base md:text-lg font-bold text-[#111827] tracking-tight truncate sm:whitespace-normal">
            Outlet terdekat dari lokasi Anda
          </h2>
        </div>
        <Link
          href="/search"
          className="text-primary hover:text-primary/90 text-xs sm:text-sm font-bold flex items-center gap-0.5 shrink-0 transition"
        >
          <span>Lihat Semua</span>
          <RiArrowRightLine className="size-3.5 sm:size-4" />
        </Link>
      </div>

      {/* Nearest Merchant Store Card */}
      <div className="space-y-4">
          {/* Location Selector Bar with shadcn/ui Select & Live Geolocation */}
          <div className="flex items-center justify-between flex-wrap gap-2.5 text-xs text-slate-600 bg-slate-50 border border-slate-200/80 rounded-xl p-2.5 sm:px-3.5 sm:py-2.5">
            <div className="flex items-center flex-wrap gap-2 min-w-0">
              <button
                type="button"
                onClick={handleGetLiveLocation}
                disabled={locatingUser}
                className={cn(
                  "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition shadow-2xs border",
                  userCoords
                    ? "bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700"
                    : "bg-white text-primary border-primary/30 hover:bg-primary/5"
                )}
                title="Deteksi posisi GPS perangkat saya secara real-time"
              >
                {locatingUser ? (
                  <RiLoader4Line className="size-3.5 animate-spin" />
                ) : (
                  <RiCrosshair2Line className="size-3.5" />
                )}
                <span>
                  {locatingUser
                    ? "Mencari GPS..."
                    : userCoords
                    ? "GPS Aktif"
                    : "Deteksi Lokasi Saya (GPS)"}
                </span>
              </button>

              <div className="flex items-center gap-1.5 min-w-0">
                <RiMapPin2Line className="size-4 text-primary shrink-0" />
                <span className="font-medium text-slate-500 hidden sm:inline">Outlet Terdekat:</span>
                <Select
                  value={nearestStore?.id || ""}
                  disabled={outletsInRadius.length === 0}
                  onValueChange={(val) => {
                    if (val) {
                      setSelectedOutletId(val as string);
                    }
                  }}
                >
                  <SelectTrigger className="h-8 rounded-lg bg-white border border-slate-200 text-xs font-bold text-[#111827] shadow-2xs py-1 px-2.5 max-w-xs sm:max-w-md">
                    <SelectValue placeholder={outletsInRadius.length === 0 ? "Tidak ada outlet (radius > 5 KM)" : "Pilih Outlet"}>
                      {nearestStore
                        ? `${nearestStore.name} (${currentDistanceKm} KM)`
                        : "Tidak ada outlet (radius > 5 KM)"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent className="rounded-xl border border-border shadow-md">
                    <SelectGroup>
                      {outletsInRadius.map((item, idx) => (
                        <SelectItem key={item.id} value={item.id}>
                          {idx === 0 ? "🏆 " : ""}
                          {item.name} ({item.subdistrict}, {item.region}) — {item.calculatedDistance} KM
                          {idx === 0 ? " · Terdekat" : ""}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {geoError && (
                <span className="text-[11px] text-amber-600 font-medium">
                  {geoError}
                </span>
              )}
              {userCoords && (
                <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md hidden md:inline">
                  📍 Posisi: {detectedAddress || "GPS Terdeteksi"} · {nearestStore ? `Terdekat: ${currentDistanceKm} KM` : `Terdekat: ${outletsWithDistance[0]?.calculatedDistance ?? "-"} KM (Di Luar Radius 5 KM)`}
                </span>
              )}
              {!userCoords && !geoError && (
                <span className="text-[11px] text-slate-400 hidden sm:inline">
                  Urutan Terdekat dari Lokasi (Maks 5 KM)
                </span>
              )}
            </div>
          </div>

          {/* Empty state bila tidak ada outlet dalam radius 5 km */}
          {!nearestStore && (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-6 sm:p-8 text-center shadow-2xs">
              <div className="mx-auto size-12 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mb-3">
                <RiMapPin2Line className="size-6" />
              </div>
              <h3 className="font-bold text-slate-800 text-sm sm:text-base">
                Tidak Ada Outlet dalam Radius 5 KM
              </h3>
              <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                {userCoords
                  ? `Lokasi Anda (${detectedAddress || "GPS Terdeteksi"}) berjarak ${outletsWithDistance[0]?.calculatedDistance ?? ">5"} KM dari outlet terdekat. Layanan pemesanan terdekat diprioritaskan untuk radius 0–5 KM.`
                  : "Tidak ditemukan outlet gas nonsubsidi dalam radius jangkauan 0–5 KM dari lokasi Anda saat ini."}
              </p>
              <div className="mt-4">
                <Link
                  href="/search"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0037B8] hover:bg-[#00247D] text-white text-xs font-bold transition shadow-2xs"
                >
                  <span>Lihat Semua Outlet di Katalog</span>
                  <RiArrowRightLine className="size-3.5" />
                </Link>
              </div>
            </div>
          )}

          {/* Store Card (Persis PDS MyPertamina) */}
          {nearestStore && (
            <div className="bg-white rounded-2xl border border-border shadow-2xs p-5 sm:p-6 transition hover:shadow-xs">
              {/* Store Header Row */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-border">
                <div className="flex items-center gap-3.5">
                  <div className="size-11 sm:size-12 rounded-full bg-blue-50 border border-blue-100 flex items-center justify-center shrink-0">
                    <Image
                      src="/icons/merchant.svg"
                      alt="Store Icon"
                      width={28}
                      height={28}
                      className="size-7 object-contain"
                    />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-extrabold text-sm sm:text-base text-[#111827]">
                        {nearestStore.name}
                      </h3>
                      <Badge
                        variant="secondary"
                        className="text-[10px] uppercase font-bold tracking-wider rounded-md"
                      >
                        {nearestStore.type === "agen" ? "Agen Resmi" : "Outlet Resmi"}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
                      <span className="flex items-center text-amber-500 font-bold gap-0.5">
                        <RiStarFill className="size-3" />
                        4.9
                      </span>
                      <span>•</span>
                      <span className="flex items-center text-emerald-600 font-bold gap-1">
                        <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
                        Sedang Aktif
                      </span>
                      <span>•</span>
                      <span>{nearestStore.subdistrict}, {nearestStore.region}</span>
                      {nearestStore.affiliatedAgentName && (
                        <>
                          <span>•</span>
                          <span className="hidden sm:inline text-slate-400">
                            Binaan: {nearestStore.affiliatedAgentName}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <Link
                  href={`/outlet/${nearestStore.id}`}
                  className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold px-4 py-2 transition shrink-0"
                >
                  <span>Lihat Toko</span>
                  <RiArrowRightLine className="size-3.5 ml-1.5" />
                </Link>
              </div>

              {/* Products Grid Inside Store Card */}
              <div className="pt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {nearestProducts.map((prod) => (
                  <div
                    key={prod.id}
                    className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-3.5 hover:border-primary/40 transition group"
                  >
                    <div>
                      {/* Product Image */}
                      <div className="w-full h-36 bg-slate-50/80 rounded-lg flex items-center justify-center relative p-2 mb-3">
                        <Image
                          src={prod.image}
                          alt={prod.title}
                          width={120}
                          height={120}
                          className="h-28 w-auto object-contain group-hover:scale-105 transition-transform"
                        />
                      </div>

                      {/* Badges: Delivery Status & Distance */}
                      <div className="flex items-center gap-1.5 mb-2">
                        <Badge
                          variant="secondary"
                          className={cn(
                            "text-[10px] font-bold px-2 py-0.5 rounded-lg flex items-center gap-1",
                            prod.stock <= 0
                              ? "bg-amber-50 text-amber-700 border-amber-200"
                              : prod.deliveryReady
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-slate-100 text-slate-500 border-slate-200"
                          )}
                        >
                          {prod.stock <= 0 ? (
                            <>
                              <RiCloseCircleLine className="size-2.5 text-amber-600" />
                              Stok Kosong
                            </>
                          ) : prod.deliveryReady ? (
                            <>
                              <RiCheckLine className="size-2.5 text-emerald-600" />
                              Siap Antar
                            </>
                          ) : (
                            <>
                              <RiCloseCircleLine className="size-2.5 text-slate-400" />
                              Ambil di Tempat
                            </>
                          )}
                        </Badge>
                        {prod.distanceKm <= 1.0 ? (
                          <Badge className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border-emerald-200 px-2 py-0.5 rounded-lg flex items-center gap-1">
                            <RiShieldCheckLine className="size-2.5 text-emerald-600" />
                            Radius 1 km ({prod.distanceKm} KM)
                          </Badge>
                        ) : (
                          <Badge
                            variant="secondary"
                            className="text-[10px] font-semibold text-slate-600 bg-slate-100 border-slate-200 px-2 py-0.5 rounded-lg flex items-center gap-1"
                          >
                            <RiMapPin2Line className="size-2.5 text-slate-400" />
                            {prod.distanceKm} KM
                          </Badge>
                        )}
                      </div>

                      {/* Title */}
                      <h4 className="font-bold text-xs sm:text-sm text-[#111827] line-clamp-2 leading-snug mb-1">
                        {prod.title}
                      </h4>

                      {prod.soldCount !== undefined && (
                        <p className="text-[11px] text-slate-400 mb-1">
                          Terjual {prod.soldCount}
                        </p>
                      )}

                      {/* Price */}
                      <div className="text-sm sm:text-base font-extrabold text-[#111827] mb-1">
                        Rp {prod.price.toLocaleString("id-ID")}
                      </div>

                      {/* Stock from Database */}
                      <p
                        className={cn(
                          "text-[11px] mb-3 font-medium",
                          prod.stock > 0 ? "text-slate-500" : "text-amber-600"
                        )}
                      >
                        {prod.stock > 0
                          ? `Stok fisik ${prod.stock} tabung`
                          : "Stok fisik kosong (0 tabung)"}
                      </p>
                    </div>

                    {/* ITEM 1: TOMBOL TANYA OUTLET & BELI SEKARANG */}
                    <div className="grid grid-cols-2 gap-2 w-full mt-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setActiveOrderProduct(prod)}
                        className="w-full rounded-xl text-[11px] font-bold py-1.5 h-8 gap-1 border-slate-300 text-slate-700 hover:bg-slate-50"
                      >
                        <RiWhatsappFill className="size-3.5 text-[#25D366]" />
                        <span>Tanya Outlet</span>
                      </Button>
                      <Button
                        type="button"
                        disabled={prod.stock <= 0}
                        onClick={() => setCheckoutProduct({
                          title: prod.title,
                          image: prod.image,
                          price: prod.price,
                          stock: prod.stock,
                          productId: prod.title.includes("5,5") || prod.title.includes("5.5") ? 1 : prod.title.includes("12") ? 2 : prod.title.includes("220") ? 3 : 4,
                          is55kg: prod.title.includes("5,5") || prod.title.includes("5.5"),
                        })}
                        className={cn(
                          "w-full rounded-xl text-[11px] font-bold py-1.5 h-8 gap-1 shadow-2xs",
                          prod.stock <= 0
                            ? "bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed hover:bg-slate-100"
                            : "bg-[#0037B8] hover:bg-[#00247D] text-white"
                        )}
                      >
                        <RiTruckLine className="size-3.5" />
                        <span>{prod.stock <= 0 ? "Stok Habis" : "Beli"}</span>
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

      {/* Tanya Outlet Dialog (Desain Seragam dengan Order Checkout) */}
      <Dialog
        open={!!activeOrderProduct}
        onOpenChange={(open) => {
          if (!open) setActiveOrderProduct(null);
        }}
      >
        <DialogContent
          showCloseButton={false}
          className="w-[calc(100vw-1.5rem)] sm:max-w-md max-h-[90dvh] flex flex-col p-0 overflow-hidden rounded-2xl sm:rounded-3xl bg-white border border-slate-200 shadow-2xl"
        >
          <DialogHeader className="p-3.5 sm:p-4 bg-slate-50/90 border-b border-slate-100 flex flex-row items-center justify-between shrink-0">
            <div className="min-w-0 pr-2">
              <DialogTitle className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-1.5">
                <RiStore2Line className="text-[#0037B8] size-4 shrink-0" />
                <span className="truncate">Informasi Kontak Outlet</span>
              </DialogTitle>
              <DialogDescription className="text-[11px] sm:text-xs text-slate-500 mt-0.5 truncate">
                {(nearestStore || entities[0])?.name || "Outlet Resmi"} • WhatsApp Terverifikasi
              </DialogDescription>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-[10px] sm:text-xs font-bold px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full bg-emerald-100 text-emerald-800">
                Tanya Stok
              </span>
              <button
                type="button"
                onClick={() => setActiveOrderProduct(null)}
                className="size-7 sm:size-8 rounded-full hover:bg-slate-200/70 text-slate-400 hover:text-slate-700 flex items-center justify-center transition"
                aria-label="Tutup modal"
              >
                <RiCloseLine className="size-4" />
              </button>
            </div>
          </DialogHeader>

          {activeOrderProduct && (
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
              {/* Product & Store Brief Card */}
              <div className="flex items-center gap-3.5 p-3 sm:p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <div className="size-14 rounded-lg bg-white border border-slate-200/60 p-1 flex items-center justify-center shrink-0">
                  <Image
                    src={activeOrderProduct.image}
                    alt={activeOrderProduct.title}
                    width={48}
                    height={48}
                    className="size-12 object-contain"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="text-xs sm:text-sm font-bold text-[#111827] truncate">
                    {activeOrderProduct.title}
                  </h4>
                  <div className="text-sm font-black text-[#0037B8]">
                    Rp {activeOrderProduct.price.toLocaleString("id-ID")}
                  </div>
                  <div className="text-[11px] text-slate-500 truncate mt-0.5">
                    Outlet: <strong className="text-slate-700">{(nearestStore || entities[0])?.name}</strong> · Stok: {activeOrderProduct.stock} tabung
                  </div>
                </div>
              </div>

              {/* Action Buttons: WhatsApp to Outlet */}
              <div className="space-y-2">
                <Button
                  type="button"
                  onClick={handleOrderViaWhatsApp}
                  className="w-full h-11 rounded-xl text-xs sm:text-sm font-bold bg-[#25D366] hover:bg-[#20ba5a] text-white shadow-xs flex items-center justify-center gap-2"
                >
                  <RiWhatsappFill className="size-4" />
                  <span>Chat WhatsApp Resmi Outlet</span>
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setActiveOrderProduct(null)}
                  className="w-full h-9 text-xs sm:text-sm text-slate-500 hover:text-slate-800 rounded-xl"
                >
                  Batal
                </Button>
              </div>

              <div className="text-[11px] text-slate-500 leading-relaxed bg-amber-50/70 border border-amber-200/60 rounded-xl p-2.5 flex items-start gap-2">
                <RiShieldCheckLine className="size-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  Pesan WhatsApp Anda langsung terhubung ke pengelola outlet resmi binaan Pertamina Sales Area Bandung.
                </span>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
      {/* Pop-up Pembelian E-Commerce 2-Step (COD / Transfer Bank) */}
      <OrderCheckoutDialog
        open={!!checkoutProduct}
        onOpenChange={(open) => {
          if (!open) setCheckoutProduct(null);
        }}
        product={checkoutProduct}
        outlet={nearestStore}
        initialDistanceKm={checkoutProduct?.distanceKm ?? nearestStore?.calculatedDistance ?? null}
        userCoords={userCoords}
      />
    </section>
  );
}
