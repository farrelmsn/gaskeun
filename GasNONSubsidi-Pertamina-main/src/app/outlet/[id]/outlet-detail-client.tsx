"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  RiStarFill,
  RiMapPin2Line,
  RiStore2Line,
  RiTruckLine,
  RiCheckLine,
  RiShieldCheckLine,
  RiTimeLine,
  RiNavigationLine,
  RiBuilding2Line,
  RiWhatsappFill,
  RiPhoneFill,
  RiShareForwardLine,
  RiFileCopyLine,
  RiArrowLeftLine,
  RiShoppingBagLine,
  RiQuestionAnswerLine,
  RiInformationLine,
  RiCompass3Line,
} from "react-icons/ri";
import { Navbar } from "@/components/common/navbar";
import { Footer } from "@/components/common/footer";
import { BottomNav } from "@/components/common/bottom-nav";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { OrderCheckoutDialog } from "@/components/features/order-checkout-dialog";
import { fetchGasEntityById } from "@/lib/supabaseService";
import { GasEntity, GasProductStock } from "@/types";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface OutletDetailClientProps {
  id: string;
}

function getProductImage(productName: string): string {
  const lower = productName.toLowerCase();
  if (lower.includes("12") || lower.includes("50")) {
    return "/images/products/bright-gas-12kg.png";
  }
  return "/images/products/bright-gas-5-5kg.png";
}

export function OutletDetailClient({ id }: OutletDetailClientProps) {
  const [outlet, setOutlet] = useState<GasEntity | null>(null);
  const [loading, setLoading] = useState(true);
  const [checkoutProduct, setCheckoutProduct] = useState<{
    title: string;
    image: string;
    price: number;
    stock: number;
    is55kg?: boolean;
    productId?: number;
  } | null>(null);

  useEffect(() => {
    let isMounted = true;
    async function loadOutlet() {
      try {
        setLoading(true);
        const data = await fetchGasEntityById(id);
        if (isMounted) {
          setOutlet(data);
        }
      } catch (err) {
        console.error("Gagal memuat detail outlet:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadOutlet();
    return () => {
      isMounted = false;
    };
  }, [id]);

  const handleCopyLink = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(window.location.href);
      toast.success("Tautan profil outlet berhasil disalin!");
    }
  };

  const handleCopyAddress = (address: string) => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(address);
      toast.success("Alamat outlet berhasil disalin!");
    }
  };

  const handleAskProduct = (stock: GasProductStock) => {
    if (!outlet) return;
    const phone = outlet.whatsapp || "6281399887766";
    const msg = `Halo ${outlet.name}, saya melihat stok *${stock.productName}* di GASkeun dan ingin menanyakan ketersediaan serta jadwal pengantaran. Terima kasih!`;
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, "_blank");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <Navbar />
        <main className="flex-1 flex items-center justify-center py-24">
          <div className="text-center space-y-4">
            <div className="size-12 border-4 border-[#0037B8] border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-sm font-semibold text-slate-600">
              Memuat profil dan ketersediaan stok outlet...
            </p>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!outlet) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <Navbar />
        <main className="flex-1 max-w-4xl mx-auto px-4 py-20 w-full">
          <div className="bg-white rounded-3xl border border-slate-200/80 p-8 sm:p-12 text-center space-y-5 shadow-sm">
            <div className="size-16 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto text-3xl">
              <RiStore2Line />
            </div>
            <div className="space-y-2">
              <h1 className="text-xl sm:text-2xl font-black text-slate-900">
                Outlet Tidak Ditemukan
              </h1>
              <p className="text-sm text-slate-500 max-w-md mx-auto">
                Outlet dengan kode ID <code className="font-mono bg-slate-100 px-2 py-0.5 rounded text-slate-700">{id}</code> tidak terdaftar atau sedang tidak aktif di sistem Pertamina Sales Area Bandung.
              </p>
            </div>
            <div className="pt-2">
              <Link
                href="/search"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0037B8] text-white font-bold text-sm shadow hover:bg-[#00247D] transition"
              >
                <RiArrowLeftLine className="size-4" />
                <span>Kembali ke Pencarian Outlet</span>
              </Link>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const isAgen = outlet.type === "agen";
  const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${outlet.latitude},${outlet.longitude}`;
  const generalWaUrl = `https://wa.me/${outlet.whatsapp || "6281399887766"}?text=${encodeURIComponent(
    `Halo ${outlet.name}, saya menemukan profil resmi Anda melalui GASkeun Sales Area Bandung dan ingin menanyakan informasi pemesanan Bright Gas.`
  )}`;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col pb-16 md:pb-0">
      <Navbar />

      <main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10 w-full space-y-6">
        {/* Navigation Breadcrumb */}
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/search"
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-600 hover:text-[#0037B8] transition"
          >
            <RiArrowLeftLine className="size-4" />
            <span>Kembali ke Hasil Pencarian</span>
          </Link>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleCopyLink}
            className="text-xs font-semibold rounded-xl gap-1.5 h-8 border-slate-300"
          >
            <RiShareForwardLine className="size-3.5" />
            <span className="hidden sm:inline">Bagikan Profil</span>
          </Button>
        </div>

        {/* Hero Card: Outlet Identification */}
        <section className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
            <div className="flex items-start gap-4 sm:gap-5">
              <div className="size-16 sm:size-20 rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-100 border border-blue-100 text-[#0037B8] flex items-center justify-center shrink-0 shadow-inner">
                {isAgen ? (
                  <RiBuilding2Line className="size-9 sm:size-11" />
                ) : (
                  <RiTruckLine className="size-9 sm:size-11" />
                )}
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h1 className="text-xl sm:text-2xl font-extrabold text-[#111827] tracking-tight">
                    {outlet.name}
                  </h1>
                  <Badge
                    variant="secondary"
                    className={cn(
                      "font-bold text-[10px] sm:text-xs tracking-wider",
                      isAgen
                        ? "bg-blue-100 text-[#0037B8]"
                        : "bg-slate-100 text-slate-800"
                    )}
                  >
                    {isAgen ? "AGEN RESMI PERTAMINA" : "OUTLET RESMI PERTAMINA"}
                  </Badge>
                </div>

                <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-600 flex-wrap">
                  <span className="flex items-center text-amber-500 font-bold gap-1">
                    <RiStarFill className="size-3.5" />
                    4.9
                  </span>
                  <span className="text-slate-300">•</span>
                  <span className="flex items-center font-bold gap-1.5">
                    <span
                      className={cn(
                        "size-2 rounded-full",
                        outlet.isOpenNow
                          ? "bg-emerald-500 animate-pulse"
                          : "bg-rose-500"
                      )}
                    />
                    <span
                      className={
                        outlet.isOpenNow ? "text-emerald-700" : "text-rose-600"
                      }
                    >
                      {outlet.isOpenNow ? "Sedang Buka" : "Tutup Sementara"}
                    </span>
                  </span>
                  <span className="text-slate-300">•</span>
                  <span className="flex items-center gap-1 font-medium text-slate-700">
                    <RiTimeLine className="size-3.5 text-slate-400" />
                    {outlet.operatingHours || "07:00 - 20:00 WIB"}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 text-xs sm:text-sm text-slate-500 pt-1">
                  <RiMapPin2Line className="size-4 text-slate-400 shrink-0" />
                  <span>
                    {outlet.subdistrict}, {outlet.region}
                  </span>
                  {outlet.affiliatedAgentName && (
                    <>
                      <span className="text-slate-300 hidden sm:inline">•</span>
                      <span className="text-slate-500 hidden sm:inline">
                        Binaan: <strong>{outlet.affiliatedAgentName}</strong>
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Quick Action CTAs */}
            <div className="flex flex-col sm:flex-row md:flex-col gap-2.5 shrink-0 pt-2 md:pt-0">
              <a
                href={generalWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#25D366] hover:bg-[#20ba5a] text-white text-xs sm:text-sm font-bold shadow-xs transition"
              >
                <RiWhatsappFill className="size-4" />
                <span>Chat WhatsApp Outlet</span>
              </a>

              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#0037B8] hover:bg-[#00247D] text-white text-xs sm:text-sm font-bold shadow-xs transition"
              >
                <RiNavigationLine className="size-4" />
                <span>Buka Rute Google Maps</span>
              </a>
            </div>
          </div>

          {/* Delivery & Assurance Sub-banner */}
          <div className="mt-6 pt-5 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-2xl bg-blue-50/60 border border-blue-100 flex items-center gap-3">
              <div className="size-9 rounded-xl bg-white text-[#0037B8] flex items-center justify-center shadow-2xs shrink-0">
                <RiTruckLine className="size-5" />
              </div>
              <div className="text-xs">
                <p className="font-bold text-[#0037B8]">Pertamina Delivery Service</p>
                <p className="text-slate-600 font-medium text-[11px]">
                  {outlet.pdsStatus ? "Tersedia Kirim ke Rumah" : "Hanya Ambil di Tempat"}
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center gap-3">
              <div className="size-9 rounded-xl bg-white text-slate-700 flex items-center justify-center shadow-2xs shrink-0">
                <RiShieldCheckLine className="size-5 text-emerald-600" />
              </div>
              <div className="text-xs">
                <p className="font-bold text-slate-900">Segel Hologram Resmi</p>
                <p className="text-slate-500 font-medium text-[11px]">
                  100% Asli Standar Pertamina
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center gap-3">
              <div className="size-9 rounded-xl bg-white text-slate-700 flex items-center justify-center shadow-2xs shrink-0">
                <RiCheckLine className="size-5 text-[#0037B8]" />
              </div>
              <div className="text-xs">
                <p className="font-bold text-slate-900">Harga Eceran Tertinggi (HET)</p>
                <p className="text-slate-500 font-medium text-[11px]">
                  Sesuai Ketetapan Pertamina SA Bandung
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Two-column layout: Product Catalog & Detailed Info Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Main Left: Product Catalog Grid */}
          <section className="lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-black text-slate-900">
                  Daftar Stok Produk Gas
                </h2>
                <p className="text-xs text-slate-500">
                  Pilih varian tabung untuk pemesanan langsung atau konsultasi ketersediaan.
                </p>
              </div>
              <Badge variant="outline" className="text-xs font-bold text-slate-600">
                {outlet.stocks.length} Varian
              </Badge>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {outlet.stocks.map((stock) => {
                const img = getProductImage(stock.productName);
                const isAvailable = stock.quantity > 0;
                const price = stock.price || 0;
                return (
                  <div
                    key={stock.productId}
                    className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs flex flex-col justify-between space-y-4 hover:border-blue-200 transition"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <Badge
                          variant="secondary"
                          className="bg-slate-100 text-slate-700 text-[10px] font-bold"
                        >
                          {stock.weight}
                        </Badge>
                        <span
                          className={cn(
                            "text-[10px] font-bold px-2 py-0.5 rounded-full",
                            isAvailable
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-amber-50 text-amber-700"
                          )}
                        >
                          {isAvailable
                            ? `Stok fisik: ${stock.quantity} tabung`
                            : "Stok habis / konfirmasi"}
                        </span>
                      </div>

                      <div className="h-40 bg-slate-50/80 rounded-xl flex items-center justify-center p-3">
                        <Image
                          src={img}
                          alt={stock.productName}
                          width={140}
                          height={140}
                          className="h-full w-auto object-contain drop-shadow-sm"
                        />
                      </div>

                      <div>
                        <h3 className="font-extrabold text-sm text-slate-900 leading-snug">
                          {stock.productName}
                        </h3>
                        <p className="text-base font-black text-[#111827] mt-1">
                          Rp {price.toLocaleString("id-ID")}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleAskProduct(stock)}
                        className="rounded-xl text-xs font-bold border-slate-300 text-slate-700 hover:bg-slate-50 gap-1.5 h-9"
                      >
                        <RiWhatsappFill className="text-emerald-600 size-3.5" />
                        <span>Tanya</span>
                      </Button>

                      <Button
                        type="button"
                        size="sm"
                        disabled={!isAvailable}
                        onClick={() =>
                          setCheckoutProduct({
                            title: stock.productName,
                            image: img,
                            price,
                            stock: stock.quantity,
                            is55kg:
                              stock.productName.includes("5,5") ||
                              stock.productName.includes("5.5"),
                          })
                        }
                        className={cn(
                          "rounded-xl text-xs font-bold gap-1.5 h-9 shadow-2xs",
                          !isAvailable
                            ? "bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed hover:bg-slate-100"
                            : "bg-[#0037B8] hover:bg-[#00247D] text-white"
                        )}
                      >
                        <RiShoppingBagLine className="size-3.5" />
                        <span>{isAvailable ? "Pesan Gas" : "Stok Habis"}</span>
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Right Sidebar: Location & Affiliation Metadata */}
          <aside className="space-y-5">
            {/* Address & Hours */}
            <div className="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-xs space-y-4">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <RiMapPin2Line className="text-[#0037B8] size-4" />
                <span>Alamat & Lokasi Outlet</span>
              </h3>

              <div className="space-y-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/60 space-y-2">
                  <p className="text-slate-800 font-medium leading-relaxed">
                    {outlet.address}
                  </p>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleCopyAddress(outlet.address)}
                    className="h-7 px-2 text-[11px] font-bold text-[#0037B8] hover:bg-blue-50 gap-1"
                  >
                    <RiFileCopyLine className="size-3" />
                    <span>Salin Alamat Lengkap</span>
                  </Button>
                </div>

                <div className="flex items-center justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500">Kecamatan</span>
                  <span className="font-bold text-slate-800">{outlet.subdistrict}</span>
                </div>

                <div className="flex items-center justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500">Kota / Kabupaten</span>
                  <span className="font-bold text-slate-800">{outlet.region}</span>
                </div>

                <div className="flex items-center justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500">Jam Operasional</span>
                  <span className="font-bold text-slate-800">{outlet.operatingHours}</span>
                </div>

                <div className="flex items-center justify-between py-1">
                  <span className="text-slate-500">Telepon</span>
                  <a
                    href={`tel:${outlet.phone}`}
                    className="font-bold text-[#0037B8] hover:underline"
                  >
                    {outlet.phone}
                  </a>
                </div>
              </div>

              <div className="pt-2">
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full h-10 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-bold flex items-center justify-center gap-2 transition"
                >
                  <RiCompass3Line className="size-4" />
                  <span>Buka di Google Maps Navigasi</span>
                </a>
              </div>
            </div>

            {/* Parent Agent Information */}
            {outlet.affiliatedAgentName && (
              <div className="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-xs space-y-3.5">
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <RiBuilding2Line className="text-[#0037B8] size-4" />
                  <span>Agen Pembina Resmi</span>
                </h3>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/60 space-y-2 text-xs">
                  <p className="font-extrabold text-slate-900">
                    {outlet.affiliatedAgentName}
                  </p>
                  {outlet.affiliatedAgentAddress && (
                    <p className="text-slate-600 text-[11px] leading-relaxed">
                      {outlet.affiliatedAgentAddress}
                    </p>
                  )}
                  {outlet.affiliatedAgentManager && (
                    <p className="text-slate-500 text-[11px]">
                      Penanggung Jawab: <strong>{outlet.affiliatedAgentManager}</strong>
                    </p>
                  )}
                </div>

                <p className="text-[11px] text-slate-500 leading-normal">
                  Outlet ini dibina dan disuplai langsung oleh agen LPG NPSO resmi Pertamina di wilayah Sales Area Retail Bandung.
                </p>
              </div>
            )}

            {/* Pertamina Guarantee Banner */}
            <div className="bg-gradient-to-br from-blue-900 to-[#00247D] rounded-3xl p-5 text-white shadow-md space-y-3">
              <div className="flex items-center gap-2">
                <RiShieldCheckLine className="size-5 text-amber-300" />
                <h4 className="font-black text-sm">Jaminan Pertamina 100%</h4>
              </div>
              <p className="text-xs text-blue-100 leading-relaxed">
                Seluruh tabung Bright Gas telah melewati uji kebocoran, tera timbangan digital presisi, dan dilengkapi segel hologram resmi Pertamina.
              </p>
              <div className="pt-1 text-[11px] text-blue-200 border-t border-white/10 flex items-center justify-between">
                <span>Pusat Pengaduan Konsumen</span>
                <strong className="text-white">Call Center</strong>
              </div>
            </div>
          </aside>
        </div>
      </main>

      {/* Order Checkout Dialog for PDS 135 or Pick Up */}
      <OrderCheckoutDialog
        open={!!checkoutProduct}
        onOpenChange={(open) => {
          if (!open) setCheckoutProduct(null);
        }}
        product={checkoutProduct}
        outlet={outlet}
      />

      <Footer />
      <BottomNav />
    </div>
  );
}
