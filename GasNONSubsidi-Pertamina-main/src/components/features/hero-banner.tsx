"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import {
  RiArrowLeftSLine,
  RiArrowRightSLine,
  RiMapPin2Line,
  RiPhoneFill,
} from "react-icons/ri";

interface HeroBannerProps {
  selectedCategory?: string;
  onSelectCategory?: (category: string) => void;
}

export function HeroBanner({
  selectedCategory: controlledCategory,
  onSelectCategory,
}: HeroBannerProps) {
  const [activeSlide, setActiveSlide] = useState(0);
  const [internalCategory, setInternalCategory] = useState("lpg");
  const [isHovered, setIsHovered] = useState(false);

  const selectedCategory = controlledCategory ?? internalCategory;

  const handleCategoryClick = (id: string) => {
    if (onSelectCategory) {
      onSelectCategory(id);
    } else {
      setInternalCategory(id);
    }
  };

  // Official Banners taken directly from https://pds.mypertamina.id
  const bannerSlides = [
    {
      id: "banner-1",
      image: "/images/pds-official-banner-1.png",
      alt: "Pertamina Delivery Service - Layanan Pesan Antar Bright Gas",
      title: "Pesan Antar Bright Gas Resmi Pertamina",
    },
    {
      id: "banner-2",
      image: "/images/pds-official-banner-2.png",
      alt: "Pertamina Delivery Service - Kemudahan Pemesanan MyPertamina",
      title: "Dapatkan Kemudahan PDS Melalui MyPertamina",
    },
  ];

  // Auto-slide effect every 4.5 seconds (paused on hover)
  useEffect(() => {
    if (isHovered) return;
    const interval = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % bannerSlides.length);
    }, 4500);
    return () => clearInterval(interval);
  }, [isHovered, bannerSlides.length]);

  // Exclusive LPG Category Focus (Sales Area Retail Bandung - Bright Gas & Elpiji 50 Kg)
  const categories = [
    { id: "lpg", label: "LPG", icon: "/images/categories/lpg.svg" },
  ];

  return (
    <section className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-2">
      <div className="relative">
        {/* CAROUSEL WRAPPER WITH AUTO-SLIDE & CONTROLS */}
        <div
          className="relative overflow-hidden rounded-2xl shadow-sm bg-slate-900 group aspect-[21/9] sm:aspect-[24/8]"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          {bannerSlides.map((slide, idx) => (
            <div
              key={slide.id}
              className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
                idx === activeSlide ? "opacity-100 z-10" : "opacity-0 z-0 pointer-events-none"
              }`}
            >
              <Image
                src={slide.image}
                alt={slide.alt}
                fill
                priority={idx === 0}
                className="object-cover object-center w-full h-full"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent pointer-events-none" />
            </div>
          ))}

          {/* Quick CTA inside Banner */}
          <div className="absolute bottom-3 left-3 sm:bottom-6 sm:left-8 z-20 flex flex-wrap items-center gap-2 max-w-[calc(100%-1.5rem)]">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold bg-[#D92D20] text-white shadow-sm">
              RESMI SA BANDUNG
            </span>
            <a
              href="#peta-interaktif"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 sm:px-4 sm:py-2 rounded-xl text-[11px] sm:text-xs font-bold bg-white/95 hover:bg-white text-[#0037B8] shadow-md transition"
            >
              <RiMapPin2Line className="size-3.5" />
              <span>Cek Outlet Terdekat</span>
            </a>
            <a
              href="#"
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl text-xs font-bold bg-[#0037B8]/90 hover:bg-[#0037B8] text-white shadow-md transition"
            >
              <RiPhoneFill className="size-3.5" />
              <span>Call Center</span>
            </a>
          </div>

          {/* Navigation Controls */}
          <button
            type="button"
            onClick={() => setActiveSlide((prev) => (prev === 0 ? bannerSlides.length - 1 : prev - 1))}
            className="absolute left-2 top-1/2 -translate-y-1/2 z-20 size-8 sm:size-9 rounded-xl bg-white/70 hover:bg-white text-slate-800 flex items-center justify-center opacity-0 group-hover:opacity-100 transition shadow-sm"
            aria-label="Previous Banner"
          >
            <RiArrowLeftSLine className="size-5" />
          </button>
          <button
            type="button"
            onClick={() => setActiveSlide((prev) => (prev + 1) % bannerSlides.length)}
            className="absolute right-2 top-1/2 -translate-y-1/2 z-20 size-8 sm:size-9 rounded-xl bg-white/70 hover:bg-white text-slate-800 flex items-center justify-center opacity-0 group-hover:opacity-100 transition shadow-sm"
            aria-label="Next Banner"
          >
            <RiArrowRightSLine className="size-5" />
          </button>

          {/* Pagination Indicators */}
          <div className="absolute bottom-3 right-4 z-20 flex items-center gap-1.5">
            {bannerSlides.map((_, dotIdx) => (
              <button
                key={dotIdx}
                type="button"
                onClick={() => setActiveSlide(dotIdx)}
                className={`transition-all rounded-full ${
                  dotIdx === activeSlide ? "w-6 h-1.5 bg-white" : "w-1.5 h-1.5 bg-white/50"
                }`}
                aria-label={`Go to slide ${dotIdx + 1}`}
              />
            ))}
          </div>
        </div>

        {/* EXCLUSIVE LPG CATEGORY BADGE (Persis 1:1 PDS MyPertamina) */}
        <div className="pt-4">
          <div className="flex items-center gap-3 overflow-x-auto pb-2.5">
            {categories.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategoryClick(cat.id)}
                  className={`h-11 sm:h-12 px-4 rounded-xl font-bold text-sm sm:text-base transition-all flex items-center gap-2.5 shrink-0 cursor-pointer ${
                    isSelected
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "bg-[#F2F4F7] text-[#1D2939] hover:bg-[#EAECF0]"
                  }`}
                >
                  <span>{cat.label}</span>
                  {cat.icon && (
                    <div
                      className={`size-7 sm:size-8 rounded-full flex items-center justify-center shrink-0 ${
                        isSelected ? "bg-white/25" : "bg-white shadow-2xs"
                      }`}
                    >
                      <Image
                        src={cat.icon}
                        alt={`category ${cat.label}`}
                        width={20}
                        height={20}
                        className="size-5 object-contain"
                      />
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
