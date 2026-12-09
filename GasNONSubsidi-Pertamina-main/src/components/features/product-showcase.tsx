"use client";

import React, { useState } from "react";
import Image from "next/image";
import { PRODUCTS_CATALOG } from "@/lib/mock-data";
import {
  RiShieldCheckLine,
  RiFireFill,
  RiCheckLine,
  RiTruckLine,
  RiMapPin2Line,
  RiPhoneFill,
  RiArrowRightLine,
  RiExchangeLine,
  RiQrCodeLine,
} from "react-icons/ri";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function ProductShowcase() {
  const [filterCategory, setFilterCategory] = useState<
    "all" | "household" | "tradein"
  >("all");

  const filterTabs = [
    { id: "all", label: "Semua Varian" },
    { id: "household", label: "LPG Rumah Tangga (5.5 & 12 Kg)" },
    { id: "tradein", label: "Program Trade-In Resmi" },
  ];

  const filteredProducts = PRODUCTS_CATALOG.filter((item) => {
    if (filterCategory === "all") return true;
    if (filterCategory === "tradein") return item.tradeInAvailable === true;
    return item.category === filterCategory;
  });

  return (
    <section id="katalog-produk" className="w-full bg-[#F8FAFC] py-10 sm:py-14 border-t border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* HEADER SECTION (Persis PDS MyPertamina Product Header) */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="bg-primary hover:bg-primary/90 text-primary-foreground border-0 font-bold text-xs uppercase tracking-wider px-2.5 py-0.5 rounded-xl flex items-center gap-1.5 shadow-2xs">
                <RiTruckLine className="size-3.5" />
                <span>Pertamina Delivery Service</span>
              </Badge>
              <Badge variant="outline" className="border-emerald-300 text-emerald-700 bg-emerald-50 text-[11px] font-bold rounded-xl">
                100% Produk Resmi NPSO
              </Badge>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-[#1D2939] tracking-tight">
              Katalog Resmi Bright Gas PDS
            </h2>
            <p className="text-sm text-muted-foreground max-w-2xl">
              Daftar varian resmi, spesifikasi katup ganda DSVS, harga acuan PDS, serta panduan tukar tambah (Trade-In) di Sales Area Bandung.
            </p>
          </div>

          {/* Hotline 135 Quick Tag */}
          {/* <a
            href="tel:135"
            className="self-start md:self-auto inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white hover:border-[#D92D20] text-xs font-bold text-slate-700 hover:text-[#D92D20] px-4 py-2 shadow-2xs transition"
          >
            <RiPhoneFill className="size-4 text-[#D92D20] mr-2" />
            <span>Pusat Layanan Aduan & Info: <strong>135</strong></span>
          </a> */}
        </div>

        {/* CATEGORY FILTER TABS WITH SHADCN/UI BUTTONS */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {filterTabs.map((tab) => {
            const isSelected = filterCategory === tab.id;
            return (
              <Button
                key={tab.id}
                type="button"
                variant={isSelected ? "default" : "outline"}
                size="sm"
                onClick={() => setFilterCategory(tab.id as typeof filterCategory)}
                className={`rounded-xl px-4 h-8 text-xs font-bold transition shadow-2xs whitespace-nowrap ${
                  isSelected
                    ? "bg-primary text-primary-foreground hover:bg-primary/90 border-primary"
                    : "bg-white hover:bg-slate-50 text-slate-700 border-border"
                }`}
              >
                {tab.label}
              </Button>
            );
          })}
        </div>

        {/* PRODUCT CARDS GRID (2 OFFICIAL PDS PRODUCTS) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
          {filteredProducts.map((product) => {
            return (
              <Card
                key={product.id}
                className="group p-0 border border-border hover:border-primary/70 hover:shadow-lg transition-all duration-200 rounded-2xl overflow-hidden bg-white flex flex-col justify-between"
              >
                <div>
                  {/* Card Header & Fulfillment Tag (Persis PDS) */}
                  <CardHeader className="p-4 pb-2 border-b border-slate-100 bg-[#FAFCFF] flex flex-row items-center justify-between gap-2">
                    <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[10px] px-2 py-0.5 rounded-xl flex items-center gap-1">
                      <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      <span>{product.pdsDeliveryReady ? "PDS Delivery Ready" : "Ambil di Pangkalan"}</span>
                    </Badge>
                    <span className="text-[10px] font-semibold text-slate-500">
                      SA Bandung
                    </span>
                  </CardHeader>

                  <CardContent className="p-5 space-y-4">
                    {/* Visual Cylinder / Product Image */}
                    <div className="relative w-full h-48 rounded-xl bg-gradient-to-b from-slate-50 to-slate-100/70 border border-slate-200/60 flex items-center justify-center overflow-hidden p-2 group-hover:border-blue-200 transition-colors">
                      {product.image && (
                        <div className="relative w-full h-full flex items-center justify-center transition-transform duration-300 group-hover:scale-105">
                          <Image
                            src={product.image}
                            alt={product.name}
                            fill
                            sizes="(max-width: 640px) 100vw, 50vw"
                            className="object-contain p-2"
                            priority={product.id.includes("bright_gas_5_5")}
                          />
                        </div>
                      )}

                      {/* Trade-In Badge Overlay */}
                      {product.tradeInAvailable && (
                        <div className="absolute top-2 left-2 z-10">
                          <Badge className="bg-[#E6007E] hover:bg-[#C2006A] text-white font-black text-[9px] px-2 py-0.5 rounded-xl flex items-center gap-1 shadow-2xs border-0">
                            <RiExchangeLine className="size-3" />
                            <span>Bisa Trade-In</span>
                          </Badge>
                        </div>
                      )}
                    </div>

                    {/* Product Name & Tagline */}
                    <div>
                      <div className="flex items-center gap-1.5 text-xs text-primary font-bold mb-1">
                        <RiShieldCheckLine className="size-4" />
                        <span>Resmi Pertamina Patra Niaga</span>
                      </div>
                      <h3 className="text-xl font-black text-slate-900 group-hover:text-primary transition-colors">
                        {product.name}
                      </h3>
                      <p className="text-xs text-muted-foreground mt-0.5 font-medium">
                        {product.tagline}
                      </p>
                    </div>

                    {/* Official Price Section (Harga Acuan Refill PDS 135) */}
                    <div className="bg-[#F8FAFC] border border-slate-200/80 rounded-xl p-3 space-y-1.5">
                      <div className="flex items-baseline justify-between">
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                          Harga Acuan Refill PDS
                        </span>
                        <span className="text-xs text-muted-foreground">/ isi ulang</span>
                      </div>
                      <div className="flex items-baseline gap-2">
                        <span className="text-2xl font-black text-primary tracking-tight">
                          {product.priceRef}
                        </span>
                      </div>

                      {product.perdanaPrice && (
                        <div className="pt-1.5 border-t border-slate-200/60 flex items-center justify-between text-[11px]">
                          <span className="text-slate-500">Tabung Perdana (Baru + Isi):</span>
                          <span className="font-bold text-slate-800">{product.perdanaPrice}</span>
                        </div>
                      )}
                    </div>

                    {/* Trade-In Info Box */}
                    {product.tradeInAvailable && product.tradeInText && (
                      <div className="bg-pink-50/70 border border-pink-200 rounded-xl p-2.5 text-[11px] text-pink-900 flex items-start gap-2">
                        <RiExchangeLine className="size-4 shrink-0 text-[#E6007E] mt-0.5" />
                        <span className="leading-tight font-medium">
                          <strong>Opsi Tukar Tambah:</strong> {product.tradeInText}
                        </span>
                      </div>
                    )}

                    {/* Security Specs Checklist */}
                    <ul className="space-y-1.5 text-[11px] text-slate-600 font-medium">
                      {product.specs.slice(0, 4).map((spec, sIdx) => (
                        <li key={sIdx} className="flex items-center gap-1.5">
                          <RiCheckLine className="size-3.5 text-[#12B76A] shrink-0" />
                          <span className="truncate">{spec}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </div>

                {/* Card Action Footer */}
                <CardFooter className="p-5 pt-0">
                  <a
                    href="#peta-interaktif"
                    className={cn(
                      buttonVariants({ variant: "default" }),
                      "w-full rounded-xl text-xs font-bold py-2.5 h-auto shadow-sm gap-1.5"
                    )}
                  >
                    <RiMapPin2Line className="size-3.5 text-white" />
                    <span>Cek Agen & Stok di Peta</span>
                    <RiArrowRightLine className="size-3.5 ml-auto text-white/70" />
                  </a>
                </CardFooter>
              </Card>
            );
          })}
        </div>

        {/* PDS 135 OFFICIAL SAFETY & VERIFICATION CALLOUT BANNER */}
        <Card className="p-6 border border-blue-200 bg-gradient-to-r from-blue-50/70 via-white to-pink-50/50 rounded-2xl shadow-xs">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-8 space-y-2">
              <div className="flex items-center gap-2">
                <Badge className="bg-[#D92D20] text-white text-[10px] font-black uppercase px-2 py-0.5 border-0 rounded-xs">
                  Penting & Wajib Diketahui
                </Badge>
                <span className="text-xs font-bold text-slate-700">Keaslian Tabung Bright Gas PDS</span>
              </div>
              <h3 className="text-lg font-black text-slate-900">
                Pastikan Tabung Bright Gas Dilengkapi Segel Hologram QR & Katup Ganda DSVS
              </h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Seluruh tabung yang disalurkan melalui mitra pangkalan resmi Pertamina Delivery Service memiliki segel barcode hologram resmi yang dapat dipindai untuk melacak keaslian isi dan asal pangkalan, menjamin isi pas dan bebas dari pengoplosan.
              </p>
            </div>

            <div className="md:col-span-4 flex flex-col sm:flex-row md:flex-col gap-2.5 justify-center">
              <a
                href="#peta-interaktif"
                className={cn(
                  buttonVariants({ variant: "default" }),
                  "rounded-xl text-xs font-bold py-2.5 px-4 h-auto shadow-sm"
                )}
              >
                <RiMapPin2Line className="size-4 mr-1.5" />
                <span>Cari Jaringan Agen Resmi Terdekat</span>
              </a>
              <a
                href="#"
                className={cn(
                  buttonVariants({ variant: "outline" }),
                  "rounded-xl border-slate-300 hover:border-[#D92D20] text-[#D92D20] hover:text-[#D92D20] text-xs font-bold py-2.5 px-4 h-auto"
                )}
              >
                <RiPhoneFill className="size-4 mr-1.5 text-[#D92D20]" />
                <span>Laporkan / Aduan ke CC</span>
              </a>
            </div>
          </div>
        </Card>
      </div>
    </section>
  );
}
