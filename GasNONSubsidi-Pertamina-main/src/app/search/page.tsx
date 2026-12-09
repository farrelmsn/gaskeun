"use client";

import React, { useState, useMemo, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  RiStarFill,
  RiMapPin2Line,
  RiArrowRightLine,
  RiStore2Line,
  RiCloseCircleLine,
  RiCloseLine,
  RiFilterLine,
  RiWhatsappFill,
  RiTruckLine,
  RiCheckLine,
  RiShieldCheckLine,
  RiTimeLine,
  RiNavigationLine,
  RiBuilding2Line,
} from "react-icons/ri";
import { Navbar } from "@/components/common/navbar";
import { Footer } from "@/components/common/footer";
import { BottomNav } from "@/components/common/bottom-nav";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  fetchLiveGasEntities,
  subscribeToRealtimeSync,
} from "@/lib/supabaseService";
import type { GasEntity } from "@/types";
import { cn } from "@/lib/utils";
import { OrderCheckoutDialog } from "@/components/features/order-checkout-dialog";

interface CatalogProductItem {
  id: string;
  variantId: string;
  title: string;
  image: string;
  price: number;
  stock: number;
  deliveryReady: boolean;
  distanceKm: number;
  soldCount?: number;
}

const LPG_VARIANTS = [
  { id: "bright_gas_5_5", label: "Bright Gas 5,5 Kg" },
  { id: "bright_gas_12", label: "Bright Gas 12 Kg" },
  { id: "bright_gas_can_220", label: "Canister 220 gr" },
  { id: "elpiji_50", label: "Elpiji Industri 50 Kg" },
];

function SearchContent() {
  const searchParams = useSearchParams();
  const queryParam = searchParams.get("q") || "bright gas";
  const [activeTab, setActiveTab] = useState<"toko" | "produk">("toko");

  const [entities, setEntities] = useState<GasEntity[]>([]);
  const [selectedVariants, setSelectedVariants] = useState<string[]>([
    "bright_gas_5_5",
    "bright_gas_12",
    "bright_gas_can_220",
    "elpiji_50",
  ]);
  const [onlyInStock, setOnlyInStock] = useState<boolean>(false);
  const [minPrice, setMinPrice] = useState<string>("");
  const [maxPrice, setMaxPrice] = useState<string>("");
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState<boolean>(false);

  // Dialog states: Tanya WhatsApp vs Pesan Gas Langsung (Order Checkout)
  const [activeInquiry, setActiveInquiry] = useState<{
    store: GasEntity;
    product: CatalogProductItem;
  } | null>(null);

  const [checkoutProduct, setCheckoutProduct] = useState<{
    store: GasEntity;
    product: CatalogProductItem;
  } | null>(null);

  const [selectedStoreDetail, setSelectedStoreDetail] = useState<GasEntity | null>(null);

  // Live database synchronization across 3 roles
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

  const toggleVariant = (id: string) => {
    if (selectedVariants.includes(id)) {
      if (selectedVariants.length > 1) {
        setSelectedVariants(selectedVariants.filter((v) => v !== id));
      }
    } else {
      setSelectedVariants([...selectedVariants, id]);
    }
  };

  // 1. Filter entitas toko berdasarkan kata kunci dan ketersediaan varian
  const filteredStores = useMemo(() => {
    if (selectedVariants.length === 0) {
      return [];
    }

    const q = queryParam.toLowerCase().trim();
    return entities.filter((store) => {
      const matchesQuery =
        !q ||
        q === "bright gas" ||
        q === "gas" ||
        q === "lpg" ||
        store.name.toLowerCase().includes(q) ||
        store.region.toLowerCase().includes(q) ||
        store.subdistrict.toLowerCase().includes(q) ||
        store.address.toLowerCase().includes(q);

      if (!matchesQuery) return false;

      // Toko menawarkan varian yang dipilih (tidak membuang toko hanya karena stok 0, kecuali toggle aktif)
      const matchesVariant = selectedVariants.some((variantId) => {
        const stockItem = store.stocks.find((s) => s.productId === variantId);
        if (!stockItem) return false;
        return onlyInStock ? stockItem.quantity > 0 : true;
      });

      return matchesVariant;
    });
  }, [entities, queryParam, selectedVariants, onlyInStock]);

  // 2. Hubungkan produk ke toko dan terapkan filter harga & stok
  const storesWithProducts = useMemo(() => {
    return filteredStores
      .map((store) => {
        const s12 = store.stocks.find((s) => s.productId === "bright_gas_12");
        const s55 = store.stocks.find((s) => s.productId === "bright_gas_5_5");
        const sCan = store.stocks.find((s) => s.productId === "bright_gas_can_220");
        const s50 = store.stocks.find((s) => s.productId === "elpiji_50");
        const stock12 = s12?.quantity ?? 0;
        const stock55 = s55?.quantity ?? 0;
        const stockCan = sCan?.quantity ?? 0;
        const stock50 = s50?.quantity ?? 0;

        const allStoreProducts: CatalogProductItem[] = [
          {
            id: `${store.id}-12kg-refill`,
            variantId: "bright_gas_12",
            title: "Bright Gas 12 Kg (Refill & Trade-In)",
            image: "/images/products/bright-gas-12kg.png",
            price: s12?.price || 218000,
            stock: stock12,
            deliveryReady: Boolean(store.pdsStatus && stock12 > 0),
            distanceKm: 1.8,
          },
          {
            id: `${store.id}-55kg-refill`,
            variantId: "bright_gas_5_5",
            title: "Bright Gas 5,5 Kg (Refill & Trade-In)",
            image: "/images/products/bright-gas-5-5kg.png",
            price: s55?.price || 104000,
            stock: stock55,
            deliveryReady: Boolean(store.pdsStatus && stock55 > 0),
            distanceKm: 1.8,
            soldCount: 14,
          },
          {
            id: `${store.id}-canister-220`,
            variantId: "bright_gas_can_220",
            title: "Bright Gas Canister 220 gr",
            image: "/images/products/bright-gas-5-5kg.png",
            price: sCan?.price || 24000,
            stock: stockCan,
            deliveryReady: Boolean(store.pdsStatus && stockCan > 0),
            distanceKm: 1.8,
          },
          {
            id: `${store.id}-elpiji-50kg`,
            variantId: "elpiji_50",
            title: "Elpiji Non-Subsidi 50 Kg",
            image: "/images/products/bright-gas-12kg.png",
            price: s50?.price || 890000,
            stock: stock50,
            deliveryReady: Boolean(store.pdsStatus && stock50 > 0),
            distanceKm: 1.8,
          },
        ];

        const products = allStoreProducts.filter((p) => {
          if (!selectedVariants.includes(p.variantId)) return false;
          if (onlyInStock && p.stock <= 0) return false;
          const min = minPrice ? parseInt(minPrice, 10) : 0;
          const max = maxPrice ? parseInt(maxPrice, 10) : Infinity;
          return p.price >= min && p.price <= max;
        });

        return {
          store,
          products,
        };
      })
      .filter((item) => item.products.length > 0);
  }, [filteredStores, selectedVariants, onlyInStock, minPrice, maxPrice]);

  // 3. Flatten produk untuk tab "Produk"
  const allFlattenedProducts = useMemo(() => {
    return storesWithProducts.flatMap((item) =>
      item.products.map((p) => ({
        ...p,
        store: item.store,
      }))
    );
  }, [storesWithProducts]);

  const handleOrderViaWhatsApp = () => {
    if (!activeInquiry) return;
    const { store, product } = activeInquiry;
    const wa = store.whatsapp || "6281399887766";
    const msg = `Halo ${store.name}, saya ingin menanyakan ketersediaan stok ${product.title}. Apakah stok (${product.stock} tabung) saat ini tersedia di outlet? Terima kasih.`;
    window.open(`https://wa.me/${wa}?text=${encodeURIComponent(msg)}`, "_blank");
    setActiveInquiry(null);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FA] pb-16 md:pb-0">
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6">
        {/* Title Header */}
        <div className="mb-4">
          <h1 className="text-xl sm:text-2xl font-black text-[#111827]">
            Hasil Pencarian untuk &apos;{queryParam}&apos;
          </h1>
        </div>

        {/* Tab Navigation: Toko vs Produk */}
        <div className="flex items-center gap-6 border-b border-border mb-6">
          <button
            type="button"
            onClick={() => setActiveTab("toko")}
            className={`pb-3 text-sm font-bold transition-all relative cursor-pointer ${
              activeTab === "toko"
                ? "text-primary border-b-2 border-primary"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Toko ({storesWithProducts.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("produk")}
            className={`pb-3 text-sm font-bold transition-all relative cursor-pointer ${
              activeTab === "produk"
                ? "text-primary border-b-2 border-primary"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Produk ({allFlattenedProducts.length})
          </button>
        </div>

        {/* Content Layout: Sidebar Filter & Store Results */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
          {/* Left Sidebar Filter */}
          <aside className="lg:col-span-1 bg-white rounded-2xl border border-border p-4 sm:p-5 shadow-2xs">
            {/* Mobile Filter Toggle Button */}
            <div className="lg:hidden flex items-center justify-between">
              <button
                type="button"
                onClick={() => setIsMobileFilterOpen((prev) => !prev)}
                className="flex items-center gap-2 text-xs font-bold text-slate-800"
              >
                <RiFilterLine className="size-4 text-primary" />
                <span>Filter Pencarian</span>
                {(selectedVariants.length !== LPG_VARIANTS.length ||
                  onlyInStock ||
                  minPrice ||
                  maxPrice) && (
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-[#0037B8]">
                    Aktif
                  </span>
                )}
              </button>
              <div className="flex items-center gap-3">
                {(selectedVariants.length !== LPG_VARIANTS.length ||
                  onlyInStock ||
                  minPrice ||
                  maxPrice) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedVariants(LPG_VARIANTS.map((v) => v.id));
                      setOnlyInStock(false);
                      setMinPrice("");
                      setMaxPrice("");
                    }}
                    className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                  >
                    Reset
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsMobileFilterOpen((prev) => !prev)}
                  className="text-xs font-semibold text-primary cursor-pointer"
                >
                  {isMobileFilterOpen ? "Tutup ▲" : "Ubah ▼"}
                </button>
              </div>
            </div>

            <div className={cn("space-y-6", !isMobileFilterOpen && "hidden lg:block pt-0", isMobileFilterOpen && "pt-4 mt-3 border-t border-border")}>
              {/* Desktop Filter Header & Reset */}
              <div className="hidden lg:flex items-center justify-between pb-3 border-b border-border">
                <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <RiFilterLine className="size-4 text-primary" />
                  Filter
                </span>
                {(selectedVariants.length !== LPG_VARIANTS.length ||
                  onlyInStock ||
                  minPrice ||
                  maxPrice) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedVariants(LPG_VARIANTS.map((v) => v.id));
                      setOnlyInStock(false);
                      setMinPrice("");
                      setMaxPrice("");
                    }}
                    className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>

              {/* Varian Kemasan LPG */}
              <div>
                <h2 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">
                  Varian LPG
                </h2>
                <div className="space-y-2.5">
                  {LPG_VARIANTS.map((v) => {
                    const isChecked = selectedVariants.includes(v.id);
                    return (
                      <label
                        key={v.id}
                        className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer hover:text-slate-900 select-none"
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleVariant(v.id)}
                          className="size-4 rounded border-slate-300 text-primary focus:ring-primary accent-primary"
                        />
                        <span className="font-medium">{v.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Ketersediaan Stok */}
              <div className="pt-2 border-t border-border">
                <h2 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">
                  Ketersediaan
                </h2>
                <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer hover:text-slate-900 select-none">
                  <input
                    type="checkbox"
                    checked={onlyInStock}
                    onChange={(e) => setOnlyInStock(e.target.checked)}
                    className="size-4 rounded border-slate-300 text-primary focus:ring-primary accent-primary"
                  />
                  <span className="font-medium">Hanya Stok Tersedia (&gt; 0)</span>
                </label>
              </div>

              {/* Filter Rentang Harga */}
              <div className="pt-2 border-t border-border">
                <h2 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">
                  Harga
                </h2>
                <div className="space-y-2.5">
                  <div>
                    <label className="text-[11px] text-slate-500 block mb-1">
                      Harga Minimum (Rp)
                    </label>
                    <Input
                      type="number"
                      placeholder="0"
                      value={minPrice}
                      onChange={(e) => setMinPrice(e.target.value)}
                      className="h-8 text-xs rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-500 block mb-1">
                      Harga Maksimum (Rp)
                    </label>
                    <Input
                      type="number"
                      placeholder="500000"
                      value={maxPrice}
                      onChange={(e) => setMaxPrice(e.target.value)}
                      className="h-8 text-xs rounded-xl"
                    />
                  </div>
                </div>
              </div>
            </div>
          </aside>

          {/* Right Results Area */}
          <div className="lg:col-span-3 space-y-6">
            {storesWithProducts.length === 0 ? (
              <div className="bg-white rounded-2xl border border-border p-12 text-center flex flex-col items-center justify-center">
                <RiStore2Line className="size-12 text-slate-300 mb-3" />
                <h3 className="font-bold text-base text-[#111827] mb-1">
                  Outlet atau Toko Tidak Ditemukan
                </h3>
                <p className="text-xs text-slate-500 max-w-sm">
                  Tidak ada outlet resmi yang cocok dengan varian terpilih atau kata kunci &apos;{queryParam}&apos;. Coba matikan filter stok tersedia atau gunakan kata kunci pencarian lainnya.
                </p>
              </div>
            ) : activeTab === "toko" ? (
              // TAB 1: KELOMPOK PER TOKO / OUTLET
              storesWithProducts.map(({ store, products: storeProducts }) => (
                <div
                  key={store.id}
                  className="bg-white rounded-2xl border border-border shadow-2xs p-5 sm:p-6 transition hover:shadow-xs"
                >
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
                            {store.name}
                          </h3>
                          <Badge
                            variant="secondary"
                            className="text-[10px] uppercase font-bold tracking-wider rounded-md"
                          >
                            {store.type === "agen" ? "Agen Resmi" : "Outlet Resmi"}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5 flex-wrap">
                          <span className="flex items-center text-amber-500 font-bold gap-0.5">
                            <RiStarFill className="size-3" />
                            4.9
                          </span>
                          <span>•</span>
                          <span className="flex items-center text-emerald-600 font-bold gap-1">
                            <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
                            {store.isOpenNow ? "Sedang Buka" : "Tutup Sementara"}
                          </span>
                          <span>•</span>
                          <span>
                            {store.subdistrict}, {store.region}
                          </span>
                          {store.affiliatedAgentName && (
                            <>
                              <span>•</span>
                              <span className="hidden sm:inline text-slate-400">
                                Binaan: {store.affiliatedAgentName}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <Link
                      href={`/outlet/${store.id}`}
                      className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold px-4 py-2 transition shrink-0"
                    >
                      <span>Lihat Toko</span>
                      <RiArrowRightLine className="size-3.5 ml-1.5" />
                    </Link>
                  </div>

                  {/* Products Grid Inside Store Card */}
                  <div className="pt-5 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                    {storeProducts.map((prod) => (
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
                            <Badge
                              variant="secondary"
                              className="text-[10px] font-semibold text-slate-600 bg-slate-100 border-slate-200 px-2 py-0.5 rounded-lg flex items-center gap-1"
                            >
                              <RiMapPin2Line className="size-2.5 text-slate-400" />
                              {prod.distanceKm} KM
                            </Badge>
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

                          {/* Stock Status */}
                          <p
                            className={cn(
                              "text-[11px] mb-3 font-medium",
                              prod.stock > 0 ? "text-slate-500" : "text-amber-600"
                            )}
                          >
                            {prod.stock > 0
                              ? `Stok fisik ${prod.stock} tabung`
                              : "Stok habis / konfirmasi outlet"}
                          </p>
                        </div>

                        {/* Dual Action: Tanya WhatsApp & Pesan Gas Langsung */}
                        <div className="grid grid-cols-2 gap-2 w-full mt-2">
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => setActiveInquiry({ store, product: prod })}
                            className="w-full rounded-xl text-[11px] font-bold py-1.5 h-8.5 gap-1 border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            <RiWhatsappFill className="size-3.5 text-[#25D366]" />
                            <span>Tanya</span>
                          </Button>
                          <Button
                            type="button"
                            disabled={prod.stock <= 0}
                            onClick={() =>
                              setCheckoutProduct({
                                store,
                                product: prod,
                              })
                            }
                            className={cn(
                              "w-full rounded-xl text-[11px] font-bold py-1.5 h-8.5 gap-1 shadow-2xs",
                              prod.stock <= 0
                                ? "bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed hover:bg-slate-100"
                                : "bg-[#0037B8] hover:bg-[#00247D] text-white cursor-pointer"
                            )}
                          >
                            <RiTruckLine className="size-3.5" />
                            <span>{prod.stock <= 0 ? "Stok Habis" : "Pesan Gas"}</span>
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            ) : (
              // TAB 2: GRID FLAT PRODUK LANGSUNG
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {allFlattenedProducts.map((prod) => (
                  <div
                    key={`${prod.store.id}-${prod.id}`}
                    className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-4 hover:border-primary/40 transition shadow-2xs group"
                  >
                    <div>
                      {/* Store tag */}
                      <div className="flex items-center justify-between mb-2">
                        <Link
                          href={`/outlet/${prod.store.id}`}
                          className="text-[11px] font-bold text-slate-600 hover:text-[#0037B8] transition truncate max-w-[150px] text-left cursor-pointer"
                          title="Lihat detail outlet"
                        >
                          {prod.store.name}
                        </Link>
                        <Badge variant="outline" className="text-[9px] font-semibold text-slate-500">
                          {prod.store.region}
                        </Badge>
                      </div>

                      {/* Image */}
                      <div className="w-full h-36 bg-slate-50/80 rounded-lg flex items-center justify-center relative p-2 mb-3">
                        <Image
                          src={prod.image}
                          alt={prod.title}
                          width={120}
                          height={120}
                          className="h-28 w-auto object-contain group-hover:scale-105 transition-transform"
                        />
                      </div>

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
                      </div>

                      <h4 className="font-bold text-xs sm:text-sm text-[#111827] line-clamp-2 leading-snug mb-1">
                        {prod.title}
                      </h4>

                      <div className="text-sm sm:text-base font-extrabold text-[#111827] mb-1">
                        Rp {prod.price.toLocaleString("id-ID")}
                      </div>

                      <p
                        className={cn(
                          "text-[11px] mb-3 font-medium",
                          prod.stock > 0 ? "text-slate-500" : "text-amber-600"
                        )}
                      >
                        {prod.stock > 0
                          ? `Stok: ${prod.stock} tabung`
                          : "Stok habis / konfirmasi"}
                      </p>
                    </div>

                    {/* Dual Action */}
                    <div className="grid grid-cols-2 gap-2 w-full mt-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() =>
                          setActiveInquiry({
                            store: prod.store,
                            product: prod,
                          })
                        }
                        className="w-full rounded-xl text-[11px] font-bold py-1.5 h-8.5 gap-1 border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        <RiWhatsappFill className="size-3.5 text-[#25D366]" />
                        <span>Tanya</span>
                      </Button>
                      <Button
                        type="button"
                        disabled={prod.stock <= 0}
                        onClick={() =>
                          setCheckoutProduct({
                            store: prod.store,
                            product: prod,
                          })
                        }
                        className={cn(
                          "w-full rounded-xl text-[11px] font-bold py-1.5 h-8.5 gap-1 shadow-2xs",
                          prod.stock <= 0
                            ? "bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed hover:bg-slate-100"
                            : "bg-[#0037B8] hover:bg-[#00247D] text-white shadow-2xs cursor-pointer"
                        )}
                      >
                        <RiTruckLine className="size-3.5" />
                        <span>{prod.stock <= 0 ? "Stok Habis" : "Pesan Gas"}</span>
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* 1. Modal Tanya WhatsApp Outlet */}
      <Dialog
        open={!!activeInquiry}
        onOpenChange={(open) => {
          if (!open) setActiveInquiry(null);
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
                {activeInquiry?.store?.name || "Outlet Resmi"} • WhatsApp Terverifikasi
              </DialogDescription>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-[10px] sm:text-xs font-bold px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full bg-emerald-100 text-emerald-800">
                Tanya Stok
              </span>
              <button
                type="button"
                onClick={() => setActiveInquiry(null)}
                className="size-7 sm:size-8 rounded-full hover:bg-slate-200/70 text-slate-400 hover:text-slate-700 flex items-center justify-center transition"
                aria-label="Tutup modal"
              >
                <RiCloseLine className="size-4" />
              </button>
            </div>
          </DialogHeader>

          {activeInquiry && (
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
              {/* Product & Store Brief Card */}
              <div className="flex items-center gap-3.5 p-3 sm:p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <div className="size-14 rounded-lg bg-white border border-slate-200/60 p-1 flex items-center justify-center shrink-0">
                  <Image
                    src={activeInquiry.product.image}
                    alt={activeInquiry.product.title}
                    width={48}
                    height={48}
                    className="size-12 object-contain"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="text-xs sm:text-sm font-bold text-[#111827] truncate">
                    {activeInquiry.product.title}
                  </h4>
                  <div className="text-sm font-black text-[#0037B8]">
                    Rp {activeInquiry.product.price.toLocaleString("id-ID")}
                  </div>
                  <div className="text-[11px] text-slate-500 truncate mt-0.5">
                    Outlet: <strong className="text-slate-700">{activeInquiry.store.name}</strong> · Stok: {activeInquiry.product.stock} tabung
                  </div>
                </div>
              </div>

              {/* Action Buttons: WhatsApp to Outlet & Switch to Order Form */}
              <div className="space-y-2">
                <Button
                  type="button"
                  onClick={handleOrderViaWhatsApp}
                  className="w-full h-11 rounded-xl text-xs sm:text-sm font-bold bg-[#25D366] hover:bg-[#20ba5a] text-white shadow-xs flex items-center justify-center gap-2 cursor-pointer"
                >
                  <RiWhatsappFill className="size-4" />
                  <span>Chat WhatsApp Resmi Outlet</span>
                </Button>
                <Button
                  type="button"
                  disabled={(activeInquiry.product.stock ?? 0) <= 0}
                  onClick={() => {
                    const currentActive = activeInquiry;
                    setActiveInquiry(null);
                    if (currentActive) {
                      setCheckoutProduct(currentActive);
                    }
                  }}
                  className={cn(
                    "w-full h-10 rounded-xl text-xs sm:text-sm font-bold shadow-xs flex items-center justify-center gap-2",
                    (activeInquiry.product.stock ?? 0) <= 0
                      ? "bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed"
                      : "bg-[#0037B8] hover:bg-[#00247D] text-white cursor-pointer"
                  )}
                >
                  <RiTruckLine className="size-4" />
                  <span>{(activeInquiry.product.stock ?? 0) <= 0 ? "Stok Produk Habis" : "Pesan Gas Sekarang (Form Pembelian)"}</span>
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setActiveInquiry(null)}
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

      {/* 2. Modal Checkout Pesan Gas Langsung (PDS 135 Delivery / COD / Transfer Bank) */}
      <OrderCheckoutDialog
        open={!!checkoutProduct}
        onOpenChange={(open) => {
          if (!open) setCheckoutProduct(null);
        }}
        product={
          checkoutProduct
            ? {
                title: checkoutProduct.product.title,
                image: checkoutProduct.product.image,
                price: checkoutProduct.product.price,
                stock: checkoutProduct.product.stock,
                is55kg:
                  checkoutProduct.product.title.includes("5,5") ||
                  checkoutProduct.product.title.includes("5.5"),
              }
            : null
        }
        outlet={checkoutProduct?.store || null}
        initialDistanceKm={checkoutProduct?.product?.distanceKm ?? null}
      />

      {/* 3. Modal Detail Outlet Resmi */}
      <Dialog
        open={!!selectedStoreDetail}
        onOpenChange={(open) => {
          if (!open) setSelectedStoreDetail(null);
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
                <span className="truncate">Informasi Detail Outlet</span>
              </DialogTitle>
              <DialogDescription className="text-[11px] sm:text-xs text-slate-500 mt-0.5 truncate">
                {selectedStoreDetail?.name} • {selectedStoreDetail?.subdistrict}, {selectedStoreDetail?.region}
              </DialogDescription>
            </div>
            <button
              type="button"
              onClick={() => setSelectedStoreDetail(null)}
              className="size-7 sm:size-8 rounded-full hover:bg-slate-200/70 text-slate-400 hover:text-slate-700 flex items-center justify-center transition shrink-0 cursor-pointer"
              aria-label="Tutup modal"
            >
              <RiCloseLine className="size-4" />
            </button>
          </DialogHeader>

          {selectedStoreDetail && (
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5 text-xs">
              {/* Outlet Summary Card */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold text-sm text-[#111827]">
                    {selectedStoreDetail.name}
                  </span>
                  <Badge
                    variant="secondary"
                    className={cn(
                      "text-[10px] font-bold px-2 py-0.5 shrink-0",
                      selectedStoreDetail.isOpenNow
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : "bg-rose-50 text-rose-700 border-rose-200"
                    )}
                  >
                    {selectedStoreDetail.isOpenNow ? "Sedang Buka" : "Tutup Sementara"}
                  </Badge>
                </div>

                <div className="flex items-start gap-2 text-slate-600">
                  <RiMapPin2Line className="size-4 text-slate-400 shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{selectedStoreDetail.address}</span>
                </div>

                <div className="flex items-center gap-2 text-slate-600">
                  <RiTimeLine className="size-4 text-slate-400 shrink-0" />
                  <span>
                    Jam Operasional:{" "}
                    <strong className="text-slate-800">
                      {selectedStoreDetail.operatingHours || "08.00 - 17.00 WIB"}
                    </strong>
                  </span>
                </div>

                {selectedStoreDetail.affiliatedAgentName && (
                  <div className="flex items-center gap-2 text-slate-600">
                    <RiBuilding2Line className="size-4 text-[#0037B8] shrink-0" />
                    <span>
                      Agen Pembina:{" "}
                      <strong className="text-slate-800">
                        {selectedStoreDetail.affiliatedAgentName}
                      </strong>
                    </span>
                  </div>
                )}
              </div>

              {/* Service Capability Card */}
              <div className="p-3 rounded-xl bg-blue-50/50 border border-blue-100 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <RiTruckLine className="size-4 text-[#0037B8]" />
                  <span className="font-medium text-slate-700">Layanan Pertamina:</span>
                </div>
                <span className="font-bold text-[#0037B8]">
                  {selectedStoreDetail.pdsStatus ? "Siap Antar" : "Ambil di Tempat"}
                </span>
              </div>

              {/* Action Buttons: WhatsApp & Google Maps */}
              <div className="space-y-2 pt-1">
                <a
                  href={`https://wa.me/${selectedStoreDetail.whatsapp || "6281399887766"}?text=${encodeURIComponent(
                    `Halo ${selectedStoreDetail.name}, saya melihat informasi outlet Anda di GASkeun dan ingin menanyakan ketersediaan Bright Gas.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full h-10 rounded-xl text-xs sm:text-sm font-bold bg-[#25D366] hover:bg-[#20ba5a] text-white shadow-xs flex items-center justify-center gap-2 transition"
                >
                  <RiWhatsappFill className="size-4" />
                  <span>Hubungi via WhatsApp</span>
                </a>

                {selectedStoreDetail.latitude && selectedStoreDetail.longitude && (
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${selectedStoreDetail.latitude},${selectedStoreDetail.longitude}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full h-10 rounded-xl text-xs sm:text-sm font-bold bg-[#0037B8] hover:bg-[#00247D] text-white shadow-xs flex items-center justify-center gap-2 transition"
                  >
                    <RiNavigationLine className="size-4" />
                    <span>Petunjuk Rute Google Maps</span>
                  </a>
                )}

                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setSelectedStoreDetail(null)}
                  className="w-full h-9 text-xs text-slate-500 hover:text-slate-800 rounded-xl cursor-pointer"
                >
                  Tutup
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Footer />
      <BottomNav />
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-white flex items-center justify-center">
          <div className="text-center space-y-3">
            <div className="size-10 border-3 border-[#0037B8] border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-sm font-bold text-slate-600">
              Memuat hasil pencarian outlet & stok...
            </p>
          </div>
        </div>
      }
    >
      <SearchContent />
    </Suspense>
  );
}
