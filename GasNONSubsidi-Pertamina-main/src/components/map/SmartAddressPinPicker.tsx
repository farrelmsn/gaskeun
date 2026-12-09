"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { LocationPickerMap } from "./LocationPickerMap";
import {
  reverseGeocodeCoordinates,
  searchLocationCandidates,
  isWithinBandungRayaTerritory,
} from "@/lib/geocodingService";
import type { LocationCandidate } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  RiMapPin2Line,
  RiCompass3Line,
  RiSearchLine,
  RiLoader4Line,
  RiAlertLine,
  RiCheckboxCircleLine,
  RiFocus3Line,
} from "react-icons/ri";

export interface SmartAddressPinPickerProps {
  variant?: "agen" | "outlet";
  address: string;
  onAddressChange: (address: string) => void;
  latitude: string | number;
  onLatitudeChange: (lat: string) => void;
  longitude: string | number;
  onLongitudeChange: (lng: string) => void;
  kecamatan: string;
  onKecamatanChange: (kecamatan: string) => void;
  kelurahan?: string;
  onKelurahanChange?: (kelurahan: string) => void;
  kotaKabupaten?: string;
  onKotaKabupatenChange?: (kota: string) => void;
  kodePos?: string;
  onKodePosChange?: (kodePos: string) => void;
  onRegionDetected?: (region: string, rawCity: string) => void;
  onValidationChange?: (isValid: boolean) => void;
  mapHeight?: string;
  compact?: boolean;
}

export function SmartAddressPinPicker({
  variant = "agen",
  address,
  onAddressChange,
  latitude,
  onLatitudeChange,
  longitude,
  onLongitudeChange,
  kecamatan,
  onKecamatanChange,
  kelurahan = "",
  onKelurahanChange,
  kotaKabupaten = "Kota Bandung",
  onKotaKabupatenChange,
  kodePos = "",
  onKodePosChange,
  onRegionDetected,
  onValidationChange,
  mapHeight = "300px",
  compact = false,
}: SmartAddressPinPickerProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [reverseLoading, setReverseLoading] = useState(false);
  const [detectingGps, setDetectingGps] = useState(false);
  const [candidates, setCandidates] = useState<LocationCandidate[]>([]);
  const [statusBanner, setStatusBanner] = useState<{
    type: "ok" | "warn" | "info" | "error";
    text: string;
  } | null>(null);

  // Guards against cyclic geocoding loops
  const lastRevGeocodedAddressRef = useRef(address);
  const lastSearchedQueryRef = useRef("");
  const isSyncingFromInputRef = useRef(false);
  const panTimerRef = useRef<NodeJS.Timeout | null>(null);

  const numLat = Number(latitude) || -6.9175;
  const numLng = Number(longitude) || 107.6191;

  // Called whenever map center movement ends -> updates all form fields
  const handlePinMoved = useCallback(
    async (lat: number, lng: number) => {
      const initiatedByTyping = isSyncingFromInputRef.current;
      isSyncingFromInputRef.current = false;

      const fixedLat = lat.toFixed(6);
      const fixedLng = lng.toFixed(6);
      // shortcut: cegah geocoding loop menimpa input koordinat saat user mengetik/paste angka
      if (!initiatedByTyping) {
        onLatitudeChange(fixedLat);
        onLongitudeChange(fixedLng);
      }

      setReverseLoading(true);
      setStatusBanner({
        type: "info",
        text: `Mendeteksi alamat otomatis dari titik pusat pin (${fixedLat}, ${fixedLng})...`,
      });

      const rev = await reverseGeocodeCoordinates(lat, lng);
      setReverseLoading(false);

      if (!initiatedByTyping) {
        lastRevGeocodedAddressRef.current = rev.alamatLengkap;
        onAddressChange(rev.alamatLengkap);
      }

      // Update all form fields from reverse geocoding
      onKecamatanChange(rev.kecamatan);
      if (onKelurahanChange) onKelurahanChange(rev.kelurahan);
      if (onKotaKabupatenChange) onKotaKabupatenChange(rev.kotaKabupaten);
      if (onKodePosChange) onKodePosChange(rev.kodePos);
      if (onRegionDetected) {
        onRegionDetected(rev.normalizedRegion, rev.kotaKabupaten);
      }

      const isTerritoryValid = isWithinBandungRayaTerritory(lat, lng);
      onValidationChange?.(isTerritoryValid);

      const kecInfo = rev.kecamatan ? ` — Kec. ${rev.kecamatan}` : "";
      const kelInfo = rev.kelurahan ? `, Kel. ${rev.kelurahan}` : "";
      setStatusBanner({
        type: "ok",
        text: `Titik pin tengah terkunci di: ${rev.kotaKabupaten}${kecInfo}${kelInfo}. Koordinat: (${fixedLat}, ${fixedLng})`,
      });
    },
    [
      onAddressChange,
      onKecamatanChange,
      onKelurahanChange,
      onKotaKabupatenChange,
      onKodePosChange,
      onLatitudeChange,
      onLongitudeChange,
      onRegionDetected,
      onValidationChange,
    ]
  );

  const handleResetToBandung = useCallback(() => {
    const defaultLat = -6.9175;
    const defaultLng = 107.6191;
    onLatitudeChange(defaultLat.toFixed(6));
    onLongitudeChange(defaultLng.toFixed(6));
    onValidationChange?.(true);
    void handlePinMoved(defaultLat, defaultLng);
  }, [handlePinMoved, onLatitudeChange, onLongitudeChange, onValidationChange]);

  // Initial validation check on mount / coordinate change
  useEffect(() => {
    const lat = Number(latitude);
    const lng = Number(longitude);
    if (!isNaN(lat) && !isNaN(lng)) {
      const valid = isWithinBandungRayaTerritory(lat, lng);
      onValidationChange?.(valid);
      if (!valid) {
        setStatusBanner({
          type: "ok",
          text: `Titik koordinat (${lat.toFixed(5)}, ${lng.toFixed(5)}) terkunci.`,
        });
      }
    }
  }, [latitude, longitude, onValidationChange]);

  // Debounced listener when map center moves
  const handleLocationSelectFromMap = useCallback(
    (lat: number, lng: number) => {
      onLatitudeChange(lat.toFixed(6));
      onLongitudeChange(lng.toFixed(6));

      if (panTimerRef.current) {
        clearTimeout(panTimerRef.current);
      }
      panTimerRef.current = setTimeout(() => {
        void handlePinMoved(lat, lng);
      }, 300);
    },
    [handlePinMoved, onLatitudeChange, onLongitudeChange]
  );

  // Forward geocode: sync typed address text or search query to map position
  const handleSyncAddressToMap = useCallback(
    async (rawQuery?: string) => {
      const queryToSearch = (rawQuery ?? address ?? searchQuery).trim();

      const isPlaceholder =
        queryToSearch.startsWith("Titik Peta (") ||
        queryToSearch.startsWith("Titik Koordinat (") ||
        queryToSearch.startsWith("Koordinat (") ||
        queryToSearch.startsWith("Alamat titik peta");

      if (!queryToSearch || queryToSearch.length < 3 || isPlaceholder) {
        return;
      }

      setSearching(true);
      setCandidates([]);
      setStatusBanner({
        type: "info",
        text: `Mencari titik lokasi untuk "${queryToSearch}"...`,
      });

      const found = await searchLocationCandidates({
        address: queryToSearch,
        kelurahan,
        kecamatan,
        kotaKab: kotaKabupaten,
        provinsi: "Jawa Barat",
        maxCandidates: 4,
      });

      setSearching(false);

      if (found.length === 0) {
        setStatusBanner({
          type: "warn",
          text: `Titik spesifik "${queryToSearch}" belum ditemukan. Anda dapat langsung menggeser peta di bawah agar pin tengah berada di posisi yang tepat.`,
        });
        return;
      }

      const best = found[0];
      isSyncingFromInputRef.current = true;
      lastRevGeocodedAddressRef.current = queryToSearch;

      const newLat = best.latitude.toFixed(6);
      const newLng = best.longitude.toFixed(6);
      onLatitudeChange(newLat);
      onLongitudeChange(newLng);

      // If user searched from search box and address was empty/placeholder, sync address input
      if (searchQuery && (!address || isPlaceholder)) {
        onAddressChange(best.display_name);
      }

      onValidationChange?.(true);

      setStatusBanner({
        type: "ok",
        text: `Peta diarahkan ke: ${best.display_name}`,
      });
    },
    [
      address,
      searchQuery,
      kelurahan,
      kecamatan,
      kotaKabupaten,
      onLatitudeChange,
      onLongitudeChange,
      onAddressChange,
      onValidationChange,
    ]
  );

  // Debounce 700ms: automatically search and move map when user types or changes the form
  useEffect(() => {
    const trimmedAddress = address.trim();
    const trimmedSearch = searchQuery.trim();

    const isPlaceholder = (str: string) =>
      str.startsWith("Titik Peta (") ||
      str.startsWith("Titik Koordinat (") ||
      str.startsWith("Koordinat (") ||
      str.startsWith("Alamat titik peta");

    const targetQuery = trimmedSearch || trimmedAddress;

    if (!targetQuery || targetQuery.length < 3 || isPlaceholder(targetQuery)) {
      return;
    }

    // Do not re-search if address was just produced by a map drag
    if (
      trimmedAddress &&
      trimmedAddress === lastRevGeocodedAddressRef.current.trim() &&
      !trimmedSearch
    ) {
      return;
    }

    if (targetQuery === lastSearchedQueryRef.current) {
      return;
    }

    const timer = setTimeout(() => {
      // Jika input koordinat sedang aktif/valid diketik, jangan timpa dengan search teks
      const curLat = parseFloat(String(latitude));
      const curLng = parseFloat(String(longitude));
      if (isSyncingFromInputRef.current && Number.isFinite(curLat) && Number.isFinite(curLng)) {
        return;
      }
      lastSearchedQueryRef.current = targetQuery;
      void handleSyncAddressToMap(targetQuery);
    }, 700);

    return () => clearTimeout(timer);
  }, [
    address,
    searchQuery,
    kecamatan,
    kelurahan,
    kotaKabupaten,
    handleSyncAddressToMap,
  ]);

  const handleDetectGps = () => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setStatusBanner({
        type: "warn",
        text: "Perangkat/browser Anda tidak mendukung fitur Geolocation GPS.",
      });
      return;
    }

    setDetectingGps(true);
    setStatusBanner({
      type: "info",
      text: "Membaca koordinat GPS dari perangkat Anda...",
    });

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        setDetectingGps(false);
        await handlePinMoved(pos.coords.latitude, pos.coords.longitude);
      },
      (err) => {
        setDetectingGps(false);
        setStatusBanner({
          type: "warn",
          text: `Gagal membaca GPS (${err.message}). Geser peta secara manual untuk menentukan titik lokasi.`,
        });
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <div className="rounded-2xl border border-[#EAECF0] bg-slate-50/70 p-3 sm:p-4 space-y-3">
      {/* Header & Quick Action Buttons */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#1D2939]">
            <RiMapPin2Line
              className={`size-4 ${
                variant === "agen" ? "text-[#0037B8]" : "text-[#D92D20]"
              }`}
            />
            <span>
              {variant === "agen"
                ? "Lokasi Gudang / Kantor Agen"
                : "Titik Lokasi Pangkalan"}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
            Pin tetap berada di tengah peta. Geser peta atau ketik formulir alamat untuk memperbarui titik koordinat otomatis.
          </p>
        </div>

        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={handleDetectGps}
          disabled={detectingGps || reverseLoading}
          className="w-full sm:w-auto h-8 px-2.5 rounded-xl border-[#EAECF0] bg-white text-[11px] font-semibold text-slate-700 hover:bg-slate-50 shrink-0"
        >
          {detectingGps ? (
            <RiLoader4Line className="size-3.5 mr-1 text-[#0037B8] animate-spin" />
          ) : (
            <RiCompass3Line className="size-3.5 mr-1 text-[#0037B8]" />
          )}
          Gunakan Titik GPS Saya
        </Button>
      </div>

      {/* Quick Search Bar with 700ms Auto Debounce */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        <div className="relative flex-1 min-w-0">
          <RiSearchLine className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                void handleSyncAddressToMap(searchQuery);
              }
            }}
            placeholder="Cari jalan / gedung / kelurahan..."
            className="pl-9 h-9 text-xs bg-white rounded-xl shadow-xs"
          />
        </div>
        <Button
          type="button"
          size="sm"
          onClick={() => void handleSyncAddressToMap(searchQuery)}
          disabled={searching || reverseLoading}
          className="h-9 px-3 sm:px-3.5 bg-[#0037B8] hover:bg-[#002c94] text-white text-xs font-bold rounded-xl shrink-0"
        >
          {searching ? (
            <RiLoader4Line className="size-3.5 mr-1 animate-spin" />
          ) : (
            <RiSearchLine className="size-3.5 mr-1" />
          )}
          <span className="hidden sm:inline">Cari di Peta</span>
          <span className="sm:hidden">Cari</span>
        </Button>
      </div>

      {/* Candidate Selection Dropdown */}
      {candidates.length > 1 && (
        <div className="bg-white rounded-xl border border-blue-200 p-2.5 space-y-1.5 shadow-sm">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#0037B8]">
            Pilih Titik Hasil Pencarian:
          </div>
          <div className="grid grid-cols-1 gap-1">
            {candidates.map((c, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setCandidates([]);
                  isSyncingFromInputRef.current = true;
                  lastRevGeocodedAddressRef.current = c.display_name;
                  onLatitudeChange(c.latitude.toFixed(6));
                  onLongitudeChange(c.longitude.toFixed(6));
                  onAddressChange(c.display_name);
                  onValidationChange?.(true);
                  setStatusBanner({
                    type: "ok",
                    text: `Peta diarahkan ke: ${c.display_name}`,
                  });
                }}
                className="text-left text-[11px] px-2.5 py-1.5 rounded-lg hover:bg-blue-50 text-slate-700 font-medium transition truncate flex items-center gap-1.5"
              >
                <span className="text-[#0037B8]">📍</span>
                <span className="truncate">{c.display_name}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Interactive Map with Fixed Center Pin */}
      <LocationPickerMap
        latitude={numLat}
        longitude={numLng}
        height={mapHeight}
        zoom={16}
        variant={variant}
        onLocationSelect={handleLocationSelectFromMap}
      />

      {/* Status Feedback Banner */}
      {statusBanner && (
        <div
          className={`px-3 py-2 rounded-xl border text-[11px] font-semibold flex items-center justify-between gap-2 flex-wrap ${
            statusBanner.type === "error"
              ? "bg-red-50 border-red-200 text-red-800"
              : statusBanner.type === "ok"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : statusBanner.type === "warn"
              ? "bg-amber-50 border-amber-200 text-amber-800"
              : "bg-blue-50 border-blue-200 text-[#0037B8]"
          }`}
        >
          <div className="flex items-center gap-2">
            {reverseLoading || searching ? (
              <RiLoader4Line className="size-4 shrink-0 animate-spin" />
            ) : (
              <RiCheckboxCircleLine className="size-4 shrink-0 text-emerald-600" />
            )}
            <span>{statusBanner.text}</span>
          </div>
        </div>
      )}

      {/* Input Form Fields (Bidirectionally synced with the map) */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-1">
        <div className="sm:col-span-12 space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-1">
            <Label className="text-xs font-bold text-slate-700">
              Alamat Lengkap Jalan & Nomor / Patokan Lokasi
            </Label>
            <button
              type="button"
              onClick={() => void handleSyncAddressToMap(address)}
              disabled={searching || !address.trim()}
              className="text-[11px] font-bold text-[#0037B8] hover:underline flex items-center gap-1"
              title="Arahkan peta langsung ke alamat ini"
            >
              <RiFocus3Line className="size-3.5" />
              <span className="hidden sm:inline">Arahkan Peta ke Alamat Ini</span>
              <span className="sm:hidden">Arahkan Peta</span>
            </button>
          </div>
          <div className="relative">
            <Input
              required
              value={address}
              onChange={(e) => onAddressChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void handleSyncAddressToMap(address);
                }
              }}
              onBlur={() => {
                if (
                  address.trim() &&
                  address.trim() !== lastRevGeocodedAddressRef.current.trim() &&
                  address.trim().length >= 4
                ) {
                  void handleSyncAddressToMap(address);
                }
              }}
              placeholder="Contoh: Jl. Ir. H. Juanda No. 142 (Samping Bank Mandiri), Dago, Coblong"
              className="h-9.5 text-xs bg-white rounded-xl pr-20 sm:pr-24 shadow-xs"
            />
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => void handleSyncAddressToMap(address)}
              disabled={searching || !address.trim()}
              className="absolute right-1 top-1/2 -translate-y-1/2 h-7.5 px-2 text-[11px] text-[#0037B8] font-bold hover:bg-blue-50 rounded-lg"
            >
              {searching ? (
                <RiLoader4Line className="size-3.5 animate-spin" />
              ) : (
                <>
                  <span className="hidden sm:inline">📍 Geser Peta</span>
                  <span className="sm:hidden">📍 Geser</span>
                </>
              )}
            </Button>
          </div>
          <p className="text-[10px] text-slate-400">
            Ketik formulir di atas (otomatis mencari setelah 700ms), atau tekan Enter / tombol &ldquo;Geser Peta&rdquo; untuk langsung mengarahkan titik tengah.
          </p>
        </div>

        <div
          className={
            compact ? "sm:col-span-6 space-y-1" : "sm:col-span-4 space-y-1"
          }
        >
          <Label className="text-xs font-bold text-slate-700">Kecamatan</Label>
          <Input
            required
            value={kecamatan}
            onChange={(e) => onKecamatanChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                void handleSyncAddressToMap(`${address}, Kec. ${kecamatan}`);
              }
            }}
            placeholder="Contoh: Coblong"
            className="h-9 text-xs bg-white rounded-xl shadow-xs"
          />
        </div>

        {!compact && (
          <div className="sm:col-span-4 space-y-1">
            <Label className="text-xs font-bold text-slate-700">
              Kelurahan / Desa
            </Label>
            <Input
              value={kelurahan}
              onChange={(e) => onKelurahanChange?.(e.target.value)}
              placeholder="Contoh: Dago"
              className="h-9 text-xs bg-white rounded-xl shadow-xs"
            />
          </div>
        )}

        {!compact && (
          <div className="sm:col-span-4 space-y-1">
            <Label className="text-xs font-bold text-slate-700">Kode Pos</Label>
            <Input
              value={kodePos}
              onChange={(e) => onKodePosChange?.(e.target.value)}
              placeholder="Contoh: 40135"
              className="h-9 text-xs bg-white rounded-xl shadow-xs"
            />
          </div>
        )}

        <div className="sm:col-span-12 pt-0.5">
          <Label className="text-[11px] font-bold text-slate-600 block mb-1">
            Koordinat Titik Tengah Pin (Lat, Lng)
          </Label>
          <div className="grid grid-cols-2 gap-2">
            <div className="flex items-center rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 shadow-2xs">
              <span className="text-[10px] font-bold text-slate-400 mr-2 uppercase">
                Lat
              </span>
              <Input
                type="text"
                value={latitude}
                onChange={(e) => {
                  onLatitudeChange(e.target.value);
                  const lat = parseFloat(e.target.value.replace(/,/g, "."));
                  const lng = parseFloat(String(longitude).replace(/,/g, "."));
                  if (Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90) {
                    isSyncingFromInputRef.current = true;
                    void handlePinMoved(lat, lng);
                  }
                }}
                placeholder="-6.9175"
                className="h-6 border-0 p-0 text-xs font-mono font-medium focus-visible:ring-0 shadow-none"
              />
            </div>
            <div className="flex items-center rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 shadow-2xs">
              <span className="text-[10px] font-bold text-slate-400 mr-2 uppercase">
                Lng
              </span>
              <Input
                type="text"
                value={longitude}
                onChange={(e) => {
                  onLongitudeChange(e.target.value);
                  const lat = parseFloat(String(latitude).replace(/,/g, "."));
                  const lng = parseFloat(e.target.value.replace(/,/g, "."));
                  if (Number.isFinite(lat) && Number.isFinite(lng) && lng >= -180 && lng <= 180) {
                    isSyncingFromInputRef.current = true;
                    void handlePinMoved(lat, lng);
                  }
                }}
                placeholder="107.6191"
                className="h-6 border-0 p-0 text-xs font-mono font-medium focus-visible:ring-0 shadow-none"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
