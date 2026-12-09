"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  RiPhoneFill,
  RiMapPin2Line,
  RiSearchLine,
  RiInformationLine,
  RiYoutubeFill,
  RiInstagramFill,
  RiTiktokFill,
  RiDashboardLine,
} from "react-icons/ri";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase, isSupabaseConfigured } from "@/lib/supabaseClient";
import {
  getConsumerLocations,
  setPrimaryConsumerLocation,
} from "@/lib/supabaseService";
import type { ConsumerLocationItem } from "@/types";

export function Navbar() {
  const [mounted, setMounted] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentUser, setCurrentUser] = useState<{ id: string; email: string } | null>(null);
  const [userLocations, setUserLocations] = useState<ConsumerLocationItem[]>([]);
  const [activeLocId, setActiveLocId] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    let isMounted = true;
    setMounted(true);

    if (typeof window !== "undefined") {
      const localToken = localStorage.getItem("dalva_v2_active_session");
      if (localToken && isMounted) {
        setIsLoggedIn(true);
      }
    }

    if (!isSupabaseConfigured) {
      return () => {
        isMounted = false;
      };
    }

    supabase.auth
      .getSession()
      .then(({ data: { session } }) => {
        if (!isMounted) return;
        const user = session?.user;
        setIsLoggedIn(Boolean(user));
        if (user) {
          setCurrentUser({ id: user.id, email: user.email || "" });
        }
      })
      .catch(() => {});

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (!isMounted) return;
        const user = session?.user;
        setIsLoggedIn(Boolean(user));
        if (user) {
          setCurrentUser({ id: user.id, email: user.email || "" });
        } else {
          setCurrentUser(null);
        }
      }
    );

    return () => {
      isMounted = false;
      authListener?.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (isLoggedIn && currentUser?.email) {
      const locs = getConsumerLocations(currentUser.email);
      setUserLocations(locs);
      const primary = locs.find((l) => l.is_primary) || locs[0];
      if (primary) {
        setActiveLocId(primary.location_id);
      }
    }
  }, [isLoggedIn, currentUser?.email]);

  const handleLocationChange = (locId: string | null) => {
    if (!locId || !currentUser?.email) return;
    const updated = setPrimaryConsumerLocation(locId, currentUser.email);
    setUserLocations(updated);
    setActiveLocId(locId);
    const chosen = updated.find((l) => l.location_id === locId);
    if (chosen && typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("dalva_location_changed", { detail: chosen }));
    }
  };

  const router = useRouter();

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const query = searchQuery.trim() || "bright gas";
    router.push(`/search?q=${encodeURIComponent(query)}`);
  };

  return (
    <header className="w-full bg-white border-b border-border sticky top-0 z-50">
      {/* 1. TOP UTILITY BAR - DESKTOP ONLY (Persis PDS MyPertamina) */}
      <div className="hidden md:block border-b border-[#F2F4F7] bg-white text-[11px] sm:text-xs text-muted-foreground py-1 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span>Tentang</span>
            <span className="font-extrabold text-primary">Pertamina Delivery Service</span>
            <span className="text-slate-300">|</span>
            <span className="text-muted-foreground">Sales Area Retail Bandung</span>
          </div>

          <div className="flex items-center gap-3">
            <span className="font-medium text-muted-foreground">Ikuti Kami:</span>
            <div className="flex items-center gap-2.5 text-muted-foreground">
              <a
                href="https://youtube.com/@pertamina"
                target="_blank"
                rel="noreferrer"
                className="hover:text-[#D92D20] transition"
                aria-label="YouTube"
              >
                <RiYoutubeFill className="size-3.5" />
              </a>
              <a
                href="https://instagram.com/pertamina"
                target="_blank"
                rel="noreferrer"
                className="hover:text-pink-600 transition"
                aria-label="Instagram"
              >
                <RiInstagramFill className="size-3.5" />
              </a>
              <a
                href="https://tiktok.com/@pertamina"
                target="_blank"
                rel="noreferrer"
                className="hover:text-black transition"
                aria-label="TikTok"
              >
                <RiTiktokFill className="size-3.5" />
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* 2. MOBILE & TABLET TOP ROW: SEARCH BAR + MASUK BUTTON (Persis 1:1 PDS MyPertamina Mobile/Tab) */}
      <div className="md:hidden px-3.5 sm:px-4 py-2.5 flex items-center gap-2.5 bg-white w-full">
        <form onSubmit={handleSearchSubmit} className="flex-1 min-w-0 relative">
          <Input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari pangkalan atau tabung gas..."
            className="w-full pl-3.5 pr-9 h-10 rounded-xl border-slate-200 bg-white text-xs placeholder:text-slate-400 focus-visible:ring-primary shadow-2xs"
          />
          <button
            type="submit"
            aria-label="Cari"
            className="absolute right-1 top-1/2 -translate-y-1/2 size-8 flex items-center justify-center text-slate-500 hover:text-primary transition cursor-pointer"
          >
            <RiSearchLine className="size-4" />
          </button>
        </form>

        {mounted && isLoggedIn ? (
          <Link
            href="/dashboard"
            className="h-10 px-3.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold flex items-center justify-center shrink-0 shadow-xs transition active:scale-95"
          >
            <RiDashboardLine className="size-4 mr-1" />
            <span>Dashboard</span>
          </Link>
        ) : (
          <Link
            href="/login"
            className="h-10 px-4 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs sm:text-sm font-bold flex items-center justify-center shrink-0 shadow-xs transition active:scale-95"
          >
            Masuk
          </Link>
        )}
      </div>

      {/* 2. DESKTOP MAIN ROW: LOGO, SEARCH, & LOGIN ROW (Persis PDS MyPertamina Desktop) */}
      <div className="hidden md:flex max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 items-center justify-between gap-4">
        {/* Logo and App Name identical to Footer (GASkeun - Sales Area Retail Bandung) */}
        <Link href="/" className="flex items-center gap-2.5 shrink-0 group">
          <Image
            src="/images/logo.png"
            alt="Pertamina Patra Niaga"
            width={180}
            height={50}
            priority
            className="h-10 sm:h-11 w-auto object-contain transition group-hover:opacity-95"
          />
          <div className="flex flex-col border-l border-slate-200 pl-2.5">
            <span className="font-extrabold text-sm sm:text-base tracking-tight text-[#A94064] leading-tight">
              GAS<span className="text-black">keun</span>
            </span>
            <span className="text-[10px] text-[#667085] font-semibold leading-none">
              Sales Area Retail Bandung
            </span>
          </div>
        </Link>

        {/* Big Rounded Search Bar (Persis PDS MyPertamina with shadcn/ui Input) */}
        <form onSubmit={handleSearchSubmit} className="flex-1 max-w-xl mx-4 relative">
          <Input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari pangkalan atau tabung gas..."
            className="w-full pl-5 pr-12 py-2 h-10 rounded-xl border-border focus-visible:ring-primary text-xs sm:text-sm bg-white shadow-2xs"
          />
          <Button
            type="submit"
            size="icon-sm"
            aria-label="Cari"
            className="absolute right-1 top-1/2 -translate-y-1/2 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground shadow-xs"
          >
            <RiSearchLine className="size-4" />
          </Button>
        </form>

        {/* Action: Masuk Pill Button with shadcn/ui Button */}
        <div className="flex items-center gap-2">
          {mounted && isLoggedIn ? (
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs sm:text-sm font-bold shadow-sm h-9 px-5 transition active:scale-95"
            >
              <RiDashboardLine className="size-4 mr-1.5" />
              <span>Dashboard</span>
            </Link>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center justify-center rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs sm:text-sm font-bold shadow-sm h-9 px-6 transition active:scale-95"
            >
              Masuk
            </Link>
          )}
        </div>
      </div>

      {/* 3. SECONDARY NAVIGATION ROW (Persis PDS MyPertamina Mobile & Desktop) */}
      <div className="border-t border-border bg-[#FAFCFF] py-2 px-3.5 sm:px-6 lg:px-8 text-xs font-medium text-muted-foreground w-full">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
          {/* Location / Alamat: Realtime mengikuti profil konsumen saat login (wajib login) */}
          <div className="flex items-center min-w-0">
            {!isLoggedIn ? (
              <>
                {/* Mobile / Tablet: Prompt login untuk pilih lokasi */}
                <div className="md:hidden">
                  <Link
                    href="/login"
                    className="h-8 max-w-[190px] rounded-xl border border-dashed border-slate-300 bg-[#F4F5F7] hover:bg-[#EAECF0] text-xs font-bold text-slate-700 shadow-2xs px-2.5 flex items-center gap-1.5 transition"
                  >
                    <RiMapPin2Line className="size-3.5 text-primary shrink-0" />
                    <span className="truncate">Masuk pilih lokasi</span>
                  </Link>
                </div>

                {/* Desktop: Prompt login untuk pilih lokasi */}
                <div className="hidden md:block">
                  <Link
                    href="/login"
                    className="h-8 rounded-xl border border-dashed border-slate-300 bg-white hover:border-primary text-xs font-semibold text-slate-700 shadow-2xs px-3 flex items-center gap-2 transition"
                  >
                    <RiMapPin2Line className="size-3.5 text-primary shrink-0" />
                    <span className="text-slate-500 font-normal">Lokasi:</span>
                    <span className="text-primary font-bold">Masuk Terlebih Dahulu</span>
                  </Link>
                </div>
              </>
            ) : (
              <>
                {/* Mobile / Tablet: Alamat tersimpan konsumen */}
                <div className="md:hidden">
                  <Select value={activeLocId} onValueChange={handleLocationChange}>
                    <SelectTrigger className="h-8 max-w-[190px] rounded-xl border border-slate-200 bg-[#F4F5F7] hover:bg-[#EAECF0] text-xs font-bold text-[#111827] shadow-2xs px-2.5 sm:px-3 gap-1">
                      <div className="flex items-center gap-1.5 truncate">
                        <RiMapPin2Line className="size-3.5 text-primary shrink-0" />
                        <span className="truncate">
                          {userLocations.find((l) => l.location_id === activeLocId)?.label ||
                            "Pilih Lokasi"}
                        </span>
                      </div>
                    </SelectTrigger>
                    <SelectContent className="rounded-xl border border-border shadow-md">
                      <SelectGroup>
                        {userLocations.map((loc) => (
                          <SelectItem key={loc.location_id} value={loc.location_id}>
                            {loc.label} ({loc.kecamatan})
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </div>

                {/* Desktop: Alamat tersimpan konsumen */}
                <div className="hidden md:block">
                  <Select value={activeLocId} onValueChange={handleLocationChange}>
                    <SelectTrigger className="h-8 rounded-xl border border-slate-300 bg-white hover:border-primary text-xs font-semibold text-[#111827] shadow-2xs px-3 gap-2">
                      <div className="flex items-center gap-1.5">
                        <RiMapPin2Line className="size-3.5 text-primary shrink-0" />
                        <span className="text-slate-500 font-normal">Lokasi Pengantaran:</span>
                        <span className="font-bold text-[#111827]">
                          {userLocations.find((l) => l.location_id === activeLocId)?.label ||
                            "Pilih Alamat"}
                        </span>
                      </div>
                    </SelectTrigger>
                    <SelectContent className="rounded-xl border border-border shadow-md">
                      <SelectGroup>
                        {userLocations.map((loc) => (
                          <SelectItem key={loc.location_id} value={loc.location_id}>
                            {loc.label} — {loc.address} ({loc.kecamatan})
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}
          </div>

          {/* Right Action: Mobile displays 'Bantuan', Desktop displays 'Bantuan' + 'Pertamina Contact Center 135' */}
          <div className="flex items-center gap-4 shrink-0">
            <a
              href="/help" title="Pusat Bantuan & FAQ Pertamina Delivery Service"
              className="flex items-center gap-1 text-xs font-bold text-slate-700 hover:text-primary transition shrink-0"
            >
              <RiInformationLine className="size-3.5 sm:size-4 text-slate-500 shrink-0" />
              <span>Bantuan</span>
            </a>

            {/* <a
              href="tel:135"
              className="hidden md:flex hover:text-primary transition items-center gap-1.5 font-bold text-foreground text-[11px] sm:text-xs shrink-0"
            >
              <RiPhoneFill className="size-3.5 text-[#D92D20]" />
              <span>
                Pertamina Contact Center <strong className="text-primary">135</strong>
              </span>
            </a> */}
          </div>
        </div>
      </div>
    </header>
  );
}
