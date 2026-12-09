"use client";

import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";
import type { GasEntity } from "@/types";
import { cn } from "@/lib/utils";
import { MdMyLocation } from "react-icons/md";

interface MapViewProps {
	entities: GasEntity[];
	selectedEntity: GasEntity | null;
	onSelectEntity: (entity: GasEntity) => void;
	className?: string;
	center?: [number, number];
	zoom?: number;
	userCoords?: { lat: number; lng: number } | null;
}

export function MapView({
	entities,
	selectedEntity,
	onSelectEntity,
	className,
	center = [-6.9175, 107.6191], // Default Kota Bandung center
	zoom = 11,
	userCoords = null,
}: MapViewProps) {
	const mapContainerRef = useRef<HTMLDivElement>(null);
	const mapInstanceRef = useRef<L.Map | null>(null);
	const markersRef = useRef<{ [id: string]: L.Marker }>({});
	const userMarkerRef = useRef<L.Marker | null>(null);
	const userCircleRef = useRef<L.Circle | null>(null);
	const [isMapReady, setIsMapReady] = useState(false);

	// Sync center and zoom props dynamically when changed
	useEffect(() => {
		const map = mapInstanceRef.current;
		if (!map || !isMapReady) return;
		map.setView(center, zoom);
	}, [center[0], center[1], zoom, isMapReady]);

	// Initialize Map
	useEffect(() => {
		if (!mapContainerRef.current || mapInstanceRef.current) return;

		const map = L.map(mapContainerRef.current, {
			center,
			zoom,
			zoomControl: false, // We'll add custom sleek controls
		});

		// Clean OpenStreetMap tiles
		L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
			attribution:
				'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a> contributors | PT Pertamina Patra Niaga',
			maxZoom: 19,
		}).addTo(map);

		mapInstanceRef.current = map;
		setIsMapReady(true);

		return () => {
			map.remove();
			mapInstanceRef.current = null;
		};
	}, []);

	// Update Markers when entities change
	useEffect(() => {
		const map = mapInstanceRef.current;
		if (!map || !isMapReady) return;

		// Clear old markers
		Object.values(markersRef.current).forEach((marker) => marker.remove());
		markersRef.current = {};

		entities.forEach((entity) => {
			const isAgen = entity.type === "agen";
			const isSelected = selectedEntity?.id === entity.id;

			// Custom SVG Pin representing Agen (Blue) vs Outlet (Bright Gas Red/Pink)
			const iconHtml = `
        <div class="relative flex items-center justify-center transition-all duration-300 ${
									isSelected ? "scale-125 z-50" : "scale-100 hover:scale-110"
								}">
          <div class="size-10 rounded-full flex items-center justify-center shadow-lg border-2 ${
											isAgen
												? "bg-[#0037B8] border-white text-white shadow-blue-900/30"
												: "bg-[#D92D20] border-white text-white shadow-red-900/30"
										}">
            ${
							isAgen
								? `<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01M16 6h.01M8 10h.01M16 10h.01M8 14h.01M16 14h.01"/></svg>`
								: `<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 7V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v3"/><rect x="5" y="7" width="14" height="13" rx="3.5"/><line x1="12" y1="4" x2="12" y2="7"/><line x1="8" y1="13.5" x2="16" y2="13.5"/></svg>`
						}
          </div>
          <span class="absolute -bottom-1 size-2 rotate-45 ${
											isAgen ? "bg-[#0037B8]" : "bg-[#D92D20]"
										}"></span>
          ${
											isSelected
												? `<span class="absolute -inset-1 rounded-full animate-ping opacity-75 ${
														isAgen ? "bg-blue-400" : "bg-red-400"
													}"></span>`
												: ""
										}
        </div>
      `;

			const customIcon = L.divIcon({
				html: iconHtml,
				className: "custom-leaflet-marker",
				iconSize: [40, 40],
				iconAnchor: [20, 38],
				popupAnchor: [0, -38],
			});

			const marker = L.marker([entity.latitude, entity.longitude], {
				icon: customIcon,
				title: entity.name,
			});

			// Construct Popup Content with Rich Pertamina Info
			const stockBadgeList = entity.stocks
				.map((s) => {
					let badgeStyle = "bg-emerald-50 text-emerald-700 border-emerald-200";
					let statusText = "Ready";
					if (s.status === "limited") {
						badgeStyle = "bg-amber-50 text-amber-700 border-amber-200";
						statusText = `Sisa ${s.quantity}`;
					} else if (s.status === "out_of_stock") {
						badgeStyle = "bg-red-50 text-red-600 border-red-200";
						statusText = "Habis";
					}
					return `
            <div class="flex items-center justify-between text-xs py-1 border-b border-slate-100 last:border-none">
              <span class="font-medium text-slate-700">${s.productName}</span>
              <span class="px-2 py-0.5 rounded-full border text-[11px] font-semibold ${badgeStyle}">
                ${statusText}
              </span>
            </div>
          `;
				})
				.join("");

			const popupHtml = `
        <div class="p-4 max-w-xs font-sans text-slate-800">
          <div class="flex items-center gap-1.5 mb-1.5">
            <span class="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-md ${
													isAgen ? "bg-blue-100 text-blue-800" : "bg-red-100 text-red-800"
												}">
              ${isAgen ? "AGEN LPG NPSO" : "OUTLET / PANGKALAN"}
            </span>
            ${
													entity.pdsStatus
														? `<span class="px-2 py-0.5 text-[10px] font-semibold rounded-md bg-emerald-100 text-emerald-800">Delivery PDS</span>`
														: ""
												}
          </div>
          <h4 class="font-bold text-sm text-slate-900 leading-snug mb-1">
            ${entity.name}
          </h4>
          <p class="text-xs text-slate-600 mb-2 leading-relaxed">
            ${entity.address}
          </p>

          <div class="bg-slate-50 rounded-lg p-2.5 mb-3 border border-slate-200/80">
            <div class="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
              Ketersediaan Stok Gas:
            </div>
            ${stockBadgeList}
          </div>

          <div class="text-xs text-slate-500 mb-3 flex items-center justify-between">
            <span>Jam Buka: <strong class="text-slate-700">${entity.operatingHours}</strong></span>
            <span class="text-[11px]">Diperbarui: ${entity.lastUpdated}</span>
          </div>

          <div class="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100">
            <a
              href="https://wa.me/${entity.whatsapp}?text=Halo%20${encodeURIComponent(
															entity.name,
														)},%20saya%20ingin%20menanyakan%20ketersediaan%20gas%20Bright%20Gas%20NPSO."
              target="_blank"
              rel="noopener noreferrer"
              class="flex items-center justify-center gap-1.5 px-3 py-2 bg-[#25D366] hover:bg-[#20ba59] text-white text-xs font-semibold rounded-md transition shadow-xs"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.77-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.312.045-.698.082-2.148-.517-1.745-.722-2.883-2.493-2.971-2.608-.088-.116-.713-.951-.713-1.808 0-.857.447-1.28.607-1.455.16-.175.348-.218.465-.218.116 0 .232.002.332.008.106.006.248-.04.388.297.144.348.491 1.2.535 1.288.044.088.073.19.015.305-.058.116-.088.19-.175.292-.088.102-.185.228-.264.306-.088.087-.18.182-.078.358.101.175.449.741.964 1.2.663.591 1.221.774 1.396.861.175.088.277.073.379-.044.102-.116.437-.51.553-.685.116-.175.233-.145.393-.087.16.058 1.017.479 1.192.566.175.088.291.131.334.204.043.072.043.42-.101.825z"/></svg>
              WhatsApp
            </a>
            <a
              href="https://www.google.com/maps/dir/?api=1&destination=${entity.latitude},${entity.longitude}"
              target="_blank"
              rel="noopener noreferrer"
              class="flex items-center justify-center gap-1 px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-md transition shadow-xs"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s-8-4.5-8-11.8A8 8 0 0 1 12 2a8 8 0 0 1 8 8.2c0 7.3-8 11.8-8 11.8z"/><circle cx="12" cy="10" r="3"/></svg>
              Rute Lokasi
            </a>
          </div>
        </div>
      `;

			marker.bindPopup(popupHtml, {
				maxWidth: 320,
				className: "custom-pertamina-popup",
			});

			marker.on("click", () => {
				onSelectEntity(entity);
			});

			marker.addTo(map);
			markersRef.current[entity.id] = marker;
		});
	}, [entities, isMapReady]);

	// Sync selectedEntity to fly to marker and open popup
	useEffect(() => {
		const map = mapInstanceRef.current;
		if (!map || !selectedEntity || !isMapReady) return;

		const marker = markersRef.current[selectedEntity.id];
		if (marker) {
			map.flyTo([selectedEntity.latitude, selectedEntity.longitude], 14, {
				duration: 1.2,
			});
			setTimeout(() => {
				marker.openPopup();
			}, 600);
		}
	}, [selectedEntity, isMapReady]);

	// Render / update live user device location pin
	useEffect(() => {
		const map = mapInstanceRef.current;
		if (!map || !isMapReady) return;

		if (userMarkerRef.current) {
			userMarkerRef.current.remove();
			userMarkerRef.current = null;
		}
		if (userCircleRef.current) {
			userCircleRef.current.remove();
			userCircleRef.current = null;
		}

		if (!userCoords) return;

		const userIconHtml = `
			<div class="relative flex items-center justify-center">
				<span class="absolute -inset-2.5 rounded-full bg-blue-500/35 animate-ping"></span>
				<span class="size-5 rounded-full bg-blue-600 border-2 border-white shadow-lg flex items-center justify-center text-white">
					<span class="size-1.5 rounded-full bg-white"></span>
				</span>
				<span class="absolute -bottom-5 px-1.5 py-0.5 text-[9px] font-bold bg-slate-900/90 text-white rounded shadow-xs whitespace-nowrap pointer-events-none">
					Posisi Anda
				</span>
			</div>
		`;

		const userIcon = L.divIcon({
			html: userIconHtml,
			className: "user-device-location-marker",
			iconSize: [20, 20],
			iconAnchor: [10, 10],
			popupAnchor: [0, -14],
		});

		const userMarker = L.marker([userCoords.lat, userCoords.lng], {
			icon: userIcon,
			zIndexOffset: 1000,
			title: "Posisi Anda (Device)",
		});

		const userPopup = `
			<div class="p-2.5 font-sans text-slate-800 text-xs">
				<div class="font-bold text-blue-700 flex items-center gap-1.5 mb-1">
					<span class="size-2 rounded-full bg-blue-600 animate-pulse"></span>
					Lokasi Anda (Device Terdeteksi)
				</div>
				<p class="text-[11px] text-slate-600 mb-1">
					Koordinat: ${userCoords.lat.toFixed(5)}, ${userCoords.lng.toFixed(5)}
				</p>
				<span class="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 inline-block font-semibold">
					GPS Device Aktif
				</span>
			</div>
		`;
		userMarker.bindPopup(userPopup);
		userMarker.addTo(map);
		userMarkerRef.current = userMarker;

		const circle = L.circle([userCoords.lat, userCoords.lng], {
			radius: 250,
			color: "#2563eb",
			fillColor: "#3b82f6",
			fillOpacity: 0.12,
			weight: 1.5,
		}).addTo(map);
		userCircleRef.current = circle;
	}, [userCoords, isMapReady]);

	// Control handlers
	const handleZoomIn = () => mapInstanceRef.current?.zoomIn();
	const handleZoomOut = () => mapInstanceRef.current?.zoomOut();
	const handleResetView = () => {
		mapInstanceRef.current?.flyTo(center, zoom, { duration: 1 });
	};
	const handleLocateMe = () => {
		if (typeof navigator !== "undefined" && "geolocation" in navigator) {
			navigator.geolocation.getCurrentPosition(
				(pos) => {
					const lat = pos.coords.latitude;
					const lng = pos.coords.longitude;
					mapInstanceRef.current?.flyTo([lat, lng], 14, { duration: 1.2 });
					if (userMarkerRef.current) {
						setTimeout(() => {
							userMarkerRef.current?.openPopup();
						}, 600);
					}
				},
				() => {
					alert("Gagal membaca lokasi perangkat Anda. Pastikan izin lokasi aktif.");
				},
				{ enableHighAccuracy: true, timeout: 8000 }
			);
		}
	};

	return (
		<div
			className={cn(
				"relative isolate z-0 w-full h-[520px] rounded-2xl overflow-hidden border border-[#EAECF0] shadow-md bg-slate-50",
				className,
			)}
		>
			<div ref={mapContainerRef} className="size-full" />

			{/* Sleek Floating Map Controls (shadcn style) */}
			<div className="absolute top-4 right-4 z-[400] flex flex-col gap-2">
				<div className="flex flex-col bg-white/95 backdrop-blur-md rounded-xl border border-[#EAECF0] shadow-sm overflow-hidden">
					<button
						onClick={handleZoomIn}
						aria-label="Zoom in"
						className="p-2.5 text-[#344054] hover:bg-slate-50 transition border-b border-[#EAECF0]"
					>
						<svg
							width="18"
							height="18"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							strokeWidth="2.5"
							strokeLinecap="round"
							strokeLinejoin="round"
						>
							<line x1="12" y1="5" x2="12" y2="19" />
							<line x1="5" y1="12" x2="19" y2="12" />
						</svg>
					</button>
					<button
						onClick={handleZoomOut}
						aria-label="Zoom out"
						className="p-2.5 text-[#344054] hover:bg-slate-50 transition"
					>
						<svg
							width="18"
							height="18"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							strokeWidth="2.5"
							strokeLinecap="round"
							strokeLinejoin="round"
						>
							<line x1="5" y1="12" x2="19" y2="12" />
						</svg>
					</button>
				</div>

				<button
					onClick={handleLocateMe}
					title="Temukan Lokasi Saya"
					className="p-2.5 bg-white/95 backdrop-blur-md rounded-xl border border-[#EAECF0] shadow-sm text-[#344054] hover:bg-slate-50 transition"
				>
					<MdMyLocation />
				</button>

				<button
					onClick={handleResetView}
					title="Fokus Kembali ke Seluruh Wilayah Bandung"
					className="p-2.5 bg-white/95 backdrop-blur-md rounded-xl border border-[#EAECF0] shadow-sm text-[#344054] hover:bg-slate-50 transition"
				>
					<svg
						width="18"
						height="18"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						strokeWidth="2"
						strokeLinecap="round"
						strokeLinejoin="round"
					>
						<circle cx="12" cy="12" r="10" />
						<polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
					</svg>
				</button>
			</div>

			{/* Map Floating Legend (PDS Branding) */}
			<div className="absolute bottom-4 left-4 z-[400] bg-white/95 backdrop-blur-md px-3.5 py-2.5 rounded-xl border border-[#EAECF0] shadow-sm flex flex-wrap items-center gap-3 sm:gap-4 text-xs font-medium max-w-[calc(100%-2rem)]">
				<div className="flex items-center gap-1.5">
					<span className="size-3.5 rounded-full bg-[#0037B8] border border-white inline-block"></span>
					<span className="text-[#344054]">
						Agen Utama ({entities.filter((e) => e.type === "agen").length})
					</span>
				</div>
				<div className="flex items-center gap-1.5">
					<span className="size-3.5 rounded-full bg-[#D92D20] border border-white inline-block"></span>
					<span className="text-[#344054]">
						Outlet ({entities.filter((e) => e.type === "outlet").length})
					</span>
				</div>
				{userCoords && (
					<div className="flex items-center gap-1.5 pl-2 border-l border-[#EAECF0]">
						<span className="size-3 rounded-full bg-blue-600 border border-white animate-pulse"></span>
						<span className="text-blue-700 font-semibold text-[11px]">Posisi Anda (Device)</span>
					</div>
				)}
				<div className="hidden sm:flex items-center gap-1.5 pl-2 border-l border-[#EAECF0]">
					<span className="size-2 rounded-full bg-emerald-500 animate-pulse"></span>
					<span className="text-slate-500 text-[11px]">Real-time Live Stock</span>
				</div>
			</div>
		</div>
	);
}
