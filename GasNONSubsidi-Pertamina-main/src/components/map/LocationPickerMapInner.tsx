"use client";

import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";
import type { Map as LeafletMap, Marker as LeafletMarker } from "leaflet";
export interface LocationPickerMapProps {
  latitude: number;
  longitude: number;
  onLocationSelect?: (lat: number, lng: number) => void;
  height?: string;
  zoom?: number;
  tooltipText?: string;
  interactive?: boolean;
  variant?: "outlet" | "agen" | "consumer";
  guideText?: string;
}

export const LocationPickerMapInner: React.FC<LocationPickerMapProps> = ({
  latitude,
  longitude,
  onLocationSelect,
  height = "320px",
  zoom = 16,
  tooltipText,
  interactive = true,
  variant = "outlet",
  guideText,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const onLocationSelectRef = useRef(onLocationSelect);
  const interactiveRef = useRef(interactive);
  const isInternalMoveRef = useRef(false);
  const lastReportedCoordsRef = useRef({ lat: latitude, lng: longitude });

  const [isMoving, setIsMoving] = useState(false);
  const isAgen = variant === "agen";

  useEffect(() => {
    onLocationSelectRef.current = onLocationSelect;
  }, [onLocationSelect]);

  useEffect(() => {
    interactiveRef.current = interactive;
  }, [interactive]);

  useEffect(() => {
    if (typeof window === "undefined" || !mapContainerRef.current) return;

    const initialLat = Number.isFinite(latitude) ? latitude : -6.9175;
    const initialLng = Number.isFinite(longitude) ? longitude : 107.6191;

    const map = L.map(mapContainerRef.current, {
      center: [initialLat, initialLng],
      zoom,
      minZoom: 6,
      zoomControl: true,
      dragging: interactive,
      touchZoom: interactive,
      scrollWheelZoom: interactive,
      doubleClickZoom: interactive,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors | PT Pertamina Patra Niaga",
      maxZoom: 19,
    }).addTo(map);

    map.on("movestart", () => {
      setIsMoving(true);
    });

    map.on("moveend", () => {
      setIsMoving(false);
      if (!interactiveRef.current) return;
      const center = map.getCenter();
      const lat = Number(center.lat.toFixed(6));
      const lng = Number(center.lng.toFixed(6));

      const dist =
        Math.abs(lastReportedCoordsRef.current.lat - lat) +
        Math.abs(lastReportedCoordsRef.current.lng - lng);

      if (dist > 0.00002) {
        lastReportedCoordsRef.current = { lat, lng };
        isInternalMoveRef.current = true;
        if (onLocationSelectRef.current) {
          onLocationSelectRef.current(lat, lng);
        }
      }
    });

    map.on("click", (e: L.LeafletMouseEvent) => {
      if (!interactiveRef.current) return;
      map.panTo(e.latlng, { animate: true, duration: 0.35 });
    });

    mapInstanceRef.current = map;

    const timer1 = setTimeout(() => {
      map.invalidateSize();
    }, 100);
    const timer2 = setTimeout(() => {
      map.invalidateSize();
    }, 400);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Update map view when external latitude / longitude changes (e.g. from address input or search)
  useEffect(() => {
    if (!mapInstanceRef.current) return;
    mapInstanceRef.current.invalidateSize();
    if (isInternalMoveRef.current) {
      isInternalMoveRef.current = false;
      return;
    }
    const center = mapInstanceRef.current.getCenter();
    const dist =
      Math.abs(center.lat - latitude) + Math.abs(center.lng - longitude);
    if (dist > 0.00005) {
      lastReportedCoordsRef.current = { lat: latitude, lng: longitude };
      mapInstanceRef.current.setView(
        [latitude, longitude],
        mapInstanceRef.current.getZoom() || zoom,
        { animate: true }
      );
    }
  }, [latitude, longitude, zoom]);

  const isConsumer = variant === "consumer";
  const pinThemeColor = isAgen || isConsumer ? "#0037B8" : "#D92D20";
  const resolvedGuideText =
    guideText ||
    (isConsumer
      ? "Geser peta untuk mengarahkan pin tengah ke titik lokasi rumah / pengantaran"
      : "Geser peta untuk mengarahkan pin tengah ke titik lokasi usaha");

  return (
    <div
      className="relative w-full rounded-xl overflow-hidden border border-[#EAECF0] shadow-xs select-none"
      style={{ height: height || "280px" }}
    >
      {/* Leaflet Map Canvas */}
      <div ref={mapContainerRef} style={{ width: "100%", height: "100%" }} />

      {/* Target Crosshair on Map Surface */}
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[480] size-4 rounded-full border border-slate-900/30 flex items-center justify-center"
      >
        <span className="size-1 rounded-full bg-slate-900/60" />
      </div>

      {/* Ground Shadow */}
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[490] rounded-full transition-all duration-200"
        style={{
          width: isMoving ? "10px" : "16px",
          height: isMoving ? "5px" : "7px",
          backgroundColor: "rgba(15, 23, 42, 0.4)",
          filter: "blur(1px)",
          opacity: isMoving ? 0.35 : 0.7,
        }}
      />

      {/* Fixed Center Pin Drop Point (Pin stays dead-center, map moves underneath) */}
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 z-[500] flex flex-col items-center"
        style={{
          transform: isMoving
            ? "translate(-50%, calc(-100% - 10px)) scale(1.06)"
            : "translate(-50%, -100%) scale(1)",
          transition: isMoving
            ? "transform 140ms cubic-bezier(0.2, 0, 0, 1)"
            : "transform 240ms cubic-bezier(0.34, 1.56, 0.64, 1)",
        }}
      >
        {/* Floating Tooltip Pill */}
        <div
          className={`px-2.5 py-1 rounded-full text-[11px] font-bold shadow-md flex items-center gap-1.5 whitespace-nowrap mb-1.5 transition-colors duration-150 ${
            isMoving
              ? "bg-slate-900 text-white"
              : "bg-white/95 text-slate-800 border border-slate-200 backdrop-blur-xs"
          }`}
        >
          <span
            className={`size-2 rounded-full ${
              isAgen ? "bg-[#0037B8]" : "bg-[#D92D20]"
            } ${isMoving ? "animate-ping" : ""}`}
          />
          <span>{isMoving ? "Menentukan titik pusat..." : "📍 Titik Pusat Terkunci"}</span>
        </div>

        {/* Pin Marker with Icon */}
        <div className="relative flex flex-col items-center">
          <div
            className="size-10 rounded-full flex items-center justify-center text-white border-2 border-white shadow-xl"
            style={{ backgroundColor: pinThemeColor }}
          >
            {isConsumer ? (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M3 9.5L12 3l9 6.5V20a1 1 0 0 1-1 1h-5v-6h-4v6H4a1 1 0 0 1-1-1V9.5z" />
              </svg>
            ) : isAgen ? (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="4" y="2" width="16" height="20" rx="2" />
                <path d="M9 22v-4h6v4" />
                <path d="M8 6h.01M16 6h.01M8 10h.01M16 10h.01M8 14h.01M16 14h.01" />
              </svg>
            ) : (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M9 7V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v3" />
                <rect x="5" y="7" width="14" height="13" rx="3.5" />
                <line x1="12" y1="4" x2="12" y2="7" />
                <line x1="8" y1="13.5" x2="16" y2="13.5" />
              </svg>
            )}
          </div>
          {/* Needle pointing down to exact center (50%, 50%) */}
          <div
            className="w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[8px] -mt-[1px]"
            style={{ borderTopColor: pinThemeColor }}
          />
        </div>
      </div>

      {/* Guide Info Overlay at Bottom */}
      <div className="pointer-events-none absolute bottom-2.5 left-2.5 z-[400] bg-white/95 backdrop-blur-xs px-2.5 py-1 rounded-lg border border-[#EAECF0] shadow-2xs text-[11px] font-semibold text-slate-700 flex items-center gap-1.5">
        <span
          className={`size-2 rounded-full ${
            isAgen || isConsumer ? "bg-[#0037B8]" : "bg-[#D92D20]"
          } animate-pulse`}
        />
        <span>{resolvedGuideText}</span>
      </div>
    </div>
  );
};

export default LocationPickerMapInner;
