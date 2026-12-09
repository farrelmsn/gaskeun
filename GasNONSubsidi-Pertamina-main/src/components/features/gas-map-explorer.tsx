"use client";

import { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { fetchLiveGasEntities, subscribeToRealtimeSync, REALTIME_SYNC_CHANNEL } from "@/lib/supabaseService";
import { supabase } from "@/lib/supabaseClient";
import dynamic from "next/dynamic";
import type {
	GasEntity,
	RegionArea,
	EntityCategory,
	GasProductType,
} from "@/types";
import { OutletCard } from "./outlet-card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import {
	RiSearchLine,
	RiTruckLine,
	RiStackLine,
	RiMapPin2Line,
	RiFireFill,
	RiRefreshLine,
	RiStore3Line,
	RiCommunityLine,
	RiCrosshair2Line,
} from "react-icons/ri";

// Dynamically import MapView with SSR disabled to prevent Leaflet window reference errors
const DynamicMapView = dynamic(
	() => import("@/components/ui/map").then((mod) => mod.MapView),
	{
		ssr: false,
		loading: () => (
			<div className="w-full h-[520px] rounded-2xl bg-slate-50 border border-[#EAECF0] flex flex-col items-center justify-center gap-3 animate-pulse">
				<RiMapPin2Line className="size-10 text-slate-300 animate-bounce" />
				<span className="text-sm font-medium text-slate-400">
					Memuat Peta Interaktif Jaringan LPG NPSO...
				</span>
			</div>
		),
	},
);

export function GasMapExplorer() {
	const [entities, setEntities] = useState<GasEntity[]>([]);
	const [selectedEntity, setSelectedEntity] = useState<GasEntity | null>(null);
	const isMountedRef = useRef(true);

	const refreshLiveEntities = useCallback(async () => {
		try {
			const live = await fetchLiveGasEntities();
			if (isMountedRef.current && live) {
				setEntities(live);
				// Synchronize currently selected entity so drawer/inspector has live stock & status
				setSelectedEntity((prev) => {
					if (!prev) return null;
					return live.find((e) => e.id === prev.id) || null;
				});
			}
		} catch (err) {
			console.error("[Realtime Explorer] Failed refreshing live entities:", err);
		}
	}, []);

	useEffect(() => {
		isMountedRef.current = true;
		// 1. Initial live fetch
		refreshLiveEntities();

		// 2. Resilient Realtime Synchronization:
		// Automatically multiplexes Supabase Broadcast, Postgres changes, HTML5 BroadcastChannel,
		// and StorageEvents without tearing down channels on unmount
		const unsubscribe = subscribeToRealtimeSync((payload) => {
			console.log("[Realtime Explorer] Received mutation event:", payload);
			refreshLiveEntities();
		});

		// 3. Window focus revalidation
		const handleFocus = () => refreshLiveEntities();
		window.addEventListener("focus", handleFocus);

		// 4. Document visibilitychange revalidation
		const handleVisibilityChange = () => {
			if (document.visibilityState === "visible") {
				refreshLiveEntities();
			}
		};
		document.addEventListener("visibilitychange", handleVisibilityChange);

		// 5. Heartbeat polling (45 seconds)
		const intervalId = setInterval(() => {
			refreshLiveEntities();
		}, 45000);

		return () => {
			isMountedRef.current = false;
			unsubscribe();
			window.removeEventListener("focus", handleFocus);
			document.removeEventListener("visibilitychange", handleVisibilityChange);
			clearInterval(intervalId);
		};
	}, [refreshLiveEntities]);

	// Filters state
	const [searchQuery, setSearchQuery] = useState("");
	const [selectedRegion, setSelectedRegion] = useState<"all" | RegionArea>(
		"all",
	);
	const [selectedType, setSelectedType] = useState<"all" | EntityCategory>(
		"all",
	);
	const [onlyPdsDelivery, setOnlyPdsDelivery] = useState(false);
	const [productFilter, setProductFilter] = useState<"all" | GasProductType>(
		"all",
	);

	const regions: { id: "all" | RegionArea; label: string }[] = [
		{ id: "all", label: "Semua Wilayah" },
		{ id: "Kota Bandung", label: "Kota Bandung" },
		{ id: "Kabupaten Bandung", label: "Kab. Bandung" },
		{ id: "Kota Cimahi", label: "Kota Cimahi" },
		{ id: "Kabupaten Bandung Barat", label: "Bandung Barat" },
		{ id: "Kabupaten Sumedang", label: "Sumedang" },
		{ id: "Kabupaten Garut", label: "Garut" },
	];

	// Geolocation & Quick Area States
	const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
	const [locatingUser, setLocatingUser] = useState(false);
	const [locationError, setLocationError] = useState<string | null>(null);
	const [isSearchFocused, setIsSearchFocused] = useState(false);

	// Auto-detect user device location on mount if already granted
	useEffect(() => {
		if (typeof window !== "undefined" && navigator?.geolocation) {
			navigator.geolocation.getCurrentPosition(
				(pos) => {
					setUserCoords({
						lat: pos.coords.latitude,
						lng: pos.coords.longitude,
					});
				},
				() => {},
				{ enableHighAccuracy: false, timeout: 6000, maximumAge: 300000 }
			);
		}
	}, []);

	// Popular kecamatan / quick areas (ala J&T Find Drop Point)
	const popularAreas = [
		{ label: "Coblong", region: "Kota Bandung" },
		{ label: "Dago", region: "Kota Bandung" },
		{ label: "Cicendo", region: "Kota Bandung" },
		{ label: "Soreang", region: "Kabupaten Bandung" },
		{ label: "Baleendah", region: "Kabupaten Bandung" },
		{ label: "Jatinangor", region: "Kabupaten Sumedang" },
		{ label: "Tarogong Kidul", region: "Kabupaten Garut" },
	];

	// Calculate distance in KM using Haversine formula
	const getDistanceFromLatLonInKm = (lat1: number, lon1: number, lat2: number, lon2: number) => {
		const R = 6371; // Radius of the earth in km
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
	};

	const handleFindUserLocation = () => {
		if (!navigator.geolocation) {
			setLocationError("Browser Anda tidak mendukung deteksi lokasi (Geolocation).");
			return;
		}
		setLocatingUser(true);
		setLocationError(null);

		navigator.geolocation.getCurrentPosition(
			(pos) => {
				const coords = {
					lat: pos.coords.latitude,
					lng: pos.coords.longitude,
				};
				setUserCoords(coords);
				setLocatingUser(false);
				setSelectedRegion("all"); // show all to sort by proximity
			},
			(err) => {
				setLocatingUser(false);
				setLocationError("Gagal mendeteksi lokasi otomatis. Silakan pilih wilayah di bawah.");
			},
			{ enableHighAccuracy: true, timeout: 8000 }
		);
	};
	// Filtered & Distance-Sorted entities
	const filteredEntities = useMemo(() => {
		const result = entities.filter((item) => {
			// Search query (name, address, subdistrict)
			if (searchQuery.trim()) {
				const query = searchQuery.toLowerCase();
				const matchesName = item.name.toLowerCase().includes(query);
				const matchesAddress = item.address.toLowerCase().includes(query);
				const matchesSubdistrict = item.subdistrict.toLowerCase().includes(query);
				if (!matchesName && !matchesAddress && !matchesSubdistrict) return false;
			}

			// Region filter
			if (selectedRegion !== "all" && item.region !== selectedRegion) {
				return false;
			}

			// Type filter (Agen vs Outlet)
			if (selectedType !== "all" && item.type !== selectedType) {
				return false;
			}

			// PDS status filter
			if (onlyPdsDelivery && !item.pdsStatus) {
				return false;
			}

			// Product availability filter
			if (productFilter !== "all") {
				const stock = item.stocks.find((s) => s.productId === productFilter);
				if (!stock || stock.status === "out_of_stock") return false;
			}

			return true;
		});

		// Sort by distance if user coords are available (ala J&T Find Drop Point nearby)
		if (userCoords) {
			return [...result].sort((a, b) => {
				const distA = getDistanceFromLatLonInKm(userCoords.lat, userCoords.lng, a.latitude, a.longitude);
				const distB = getDistanceFromLatLonInKm(userCoords.lat, userCoords.lng, b.latitude, b.longitude);
				return distA - distB;
			});
		}

		return result;
	}, [
		entities,
		searchQuery,
		selectedRegion,
		selectedType,
		onlyPdsDelivery,
		productFilter,
		userCoords,
	]);

	const handleSelectEntity = (entity: GasEntity) => {
		setSelectedEntity(entity);

		// Smooth scroll to map area if on mobile
		if (typeof window !== "undefined" && window.innerWidth < 1024) {
			const mapElement = document.getElementById("peta-interaktif");
			if (mapElement) {
				mapElement.scrollIntoView({ behavior: "smooth", block: "start" });
			}
		}
	};

	const handleResetFilters = () => {
		setSearchQuery("");
		setSelectedRegion("all");
		setSelectedType("all");
		setOnlyPdsDelivery(false);
		setProductFilter("all");
	};

	return (
		<section
			id="gas-map"
			className="w-full py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto"
		>
			{/* Section Header */}
			<div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
				<div>
					<div className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-red-50 text-[#D92D20] text-xs font-bold uppercase tracking-wider mb-2 border border-red-200">
						<RiFireFill className="size-3.5 fill-[#D92D20]" />
						Sistem Informasi Jaringan Penyalur
					</div>
					<h2 className="text-2xl sm:text-3xl font-extrabold text-[#1D2939] tracking-tight">
						Peta Persebaran & Monitoring Stok Agen-Outlet
					</h2>
					<p className="text-sm sm:text-base text-slate-600 mt-1 max-w-2xl">
						Cari outlet dan agen resmi LPG NPSO (Bright Gas 5.5 kg, 12 kg, Canister
						& Elpiji 50 kg) terdekat di Bandung Raya, Sumedang, dan Garut dengan data
						ketersediaan stok riil.
					</p>
				</div>

				{/* Counter Pill */}
				<div className="flex items-center gap-2 self-start md:self-auto bg-white px-3.5 py-2 rounded-xl border border-[#EAECF0] shadow-xs">
					<span className="size-2.5 rounded-full bg-[#12B76A] animate-pulse" />
					<span className="text-xs font-semibold text-[#344054]">
						Ditemukan:{" "}
						<strong className="text-[#0037B8]">{filteredEntities.length}</strong>{" "}
						Titik Penyalur
					</span>
				</div>
			</div>

			{/* Search, Filter & Quick Options Card (J&T Drop Point Style) */}
			<div className="bg-white rounded-2xl border border-[#EAECF0] p-4 sm:p-5 mb-6 shadow-sm space-y-4">
				{/* Row 1: Search Input & Location Locator */}
				<div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
					<div className="relative md:col-span-8">
						<RiSearchLine className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400 z-10" />
						<Input
							type="text"
							value={searchQuery}
							onFocus={() => setIsSearchFocused(true)}
							onChange={(e) => setSearchQuery(e.target.value)}
							placeholder="Cari kecamatan atau nama outlet resmi (misal: Coblong, Dago, Soreang, Jatinangor)..."
							className="pl-10 pr-16 py-2.5 h-11 bg-[#F9FAFB] border-[#EAECF0] text-sm text-[#1D2939] focus-visible:ring-1 focus-visible:ring-[#0037B8] rounded-xl shadow-xs"
						/>
						{searchQuery && (
							<Button
								type="button"
								variant="ghost"
								size="sm"
								onClick={() => setSearchQuery("")}
								className="absolute right-1.5 top-1/2 -translate-y-1/2 h-8 px-2 text-xs text-slate-400 hover:text-slate-600"
							>
								Hapus
							</Button>
						)}

						{/* Quick Area Dropdown (Popular Areas ala J&T) */}
						{isSearchFocused && !searchQuery && (
							<div
								onMouseDown={(e) => e.preventDefault()}
								className="absolute left-0 right-0 top-12 mt-1 z-30 bg-white rounded-xl border border-[#EAECF0] shadow-lg p-3 space-y-2 animate-in fade-in slide-in-from-top-1"
							>
								<div className="flex items-center justify-between text-xs text-slate-500 font-semibold px-1">
									<span>Pencarian Populer / Wilayah Cepat:</span>
									<button
										type="button"
										onClick={() => setIsSearchFocused(false)}
										className="text-slate-400 hover:text-slate-600"
									>
										Tutup
									</button>
								</div>
								<div className="flex flex-wrap gap-1.5">
									{popularAreas.map((area) => (
										<button
											key={area.label}
											type="button"
											onClick={() => {
												setSearchQuery(area.label);
												setSelectedRegion(area.region as RegionArea);
												setIsSearchFocused(false);
											}}
											className="px-2.5 py-1 text-xs rounded-lg bg-slate-50 border border-slate-200 text-slate-700 hover:bg-blue-50 hover:border-blue-200 hover:text-[#0037B8] transition text-left"
										>
											<strong>{area.label}</strong> ({area.region})
										</button>
									))}
								</div>
							</div>
						)}
					</div>

					{/* Geolocation Button + Delivery Toggle */}
					<div className="md:col-span-4 flex items-center justify-between sm:justify-end gap-2">
						<Button
							type="button"
							variant="outline"
							size="sm"
							onClick={handleFindUserLocation}
							disabled={locatingUser}
							className={`h-11 px-3.5 text-xs font-semibold rounded-xl border transition-all ${
								userCoords
									? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
									: "bg-[#F9FAFB] border-[#EAECF0] text-[#0037B8] hover:bg-blue-50 hover:border-blue-200"
							}`}
							title="Urutkan outlet terdekat dari posisi saya"
						>
							<RiCrosshair2Line className={`size-4 mr-1.5 ${locatingUser ? "animate-spin text-[#0037B8]" : ""}`} />
							<span>{locatingUser ? "Mencari..." : userCoords ? "Dekat Saya ✓" : "Lokasi Saya"}</span>
						</Button>

						<Button
							type="button"
							variant={onlyPdsDelivery ? "default" : "outline"}
							size="sm"
							onClick={() => setOnlyPdsDelivery(!onlyPdsDelivery)}
							className={`h-11 px-3.5 text-xs font-semibold rounded-xl ${
								onlyPdsDelivery
									? "bg-[#0037B8] hover:bg-[#002D9C] text-white border-[#0037B8]"
									: "bg-[#F9FAFB] border-[#EAECF0] text-[#344054] hover:bg-[#F2F4F7]"
							}`}
						>
							<RiTruckLine className="size-4 mr-1.5" />
							<span className="hidden sm:inline">Siap Antar</span>
							<span className="sm:hidden">Siap Antar</span>
						</Button>

						{(searchQuery ||
							selectedRegion !== "all" ||
							selectedType !== "all" ||
							onlyPdsDelivery ||
							userCoords !== null ||
							productFilter !== "all") && (
							<Button
								type="button"
								variant="ghost"
								size="sm"
								onClick={() => {
									handleResetFilters();
									setUserCoords(null);
								}}
								className="h-11 px-2.5 text-xs font-semibold text-slate-500 hover:text-[#D92D20]"
								title="Reset Semua Filter"
							>
								<RiRefreshLine className="size-4" />
							</Button>
						)}
					</div>
				</div>

				{locationError && (
					<p className="text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5">
						{locationError}
					</p>
				)}

				{/* Row 2: Region Tabs & Type Chips */}
				<div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-3 border-t border-[#EAECF0]">
					{/* Region Tabs */}
					<div className="flex flex-wrap items-center gap-1.5">
						<span className="text-xs font-bold text-[#667085] uppercase tracking-wider mr-1 flex items-center gap-1">
							<RiMapPin2Line className="size-3" />
							Wilayah:
						</span>
						{regions.map((reg) => {
							const isSelected = selectedRegion === reg.id;
							return (
								<Button
									key={reg.id}
									type="button"
									variant={isSelected ? "default" : "outline"}
									size="sm"
									onClick={() => setSelectedRegion(reg.id)}
									className={`h-7 px-3 rounded-md text-xs font-semibold transition-all ${
										isSelected
											? "bg-[#0037B8] hover:bg-[#002c94] text-white shadow-2xs"
											: "border-[#EAECF0] text-[#344054] bg-white hover:bg-[#F2F4F7]"
									}`}
								>
									{reg.label}
								</Button>
							);
						})}
					</div>

					{/* Type Filters & Product Availability */}
					<div className="flex flex-wrap items-center gap-2">
						{/* Tipe Penyalur Filter */}
						<div className="flex items-center gap-1 rounded-md bg-[#F2F4F7] p-0.5 text-xs border border-[#EAECF0]">
							<Button
								type="button"
								variant={selectedType === "all" ? "default" : "ghost"}
								size="sm"
								onClick={() => setSelectedType("all")}
								className={`h-7 px-2.5 rounded-sm text-xs font-semibold ${
									selectedType === "all"
										? "bg-white text-[#1D2939] shadow-2xs"
										: "text-[#667085] hover:text-[#1D2939]"
								}`}
							>
								Semua Tipe
							</Button>
							<Button
								type="button"
								variant={selectedType === "agen" ? "default" : "ghost"}
								size="sm"
								onClick={() => setSelectedType("agen")}
								className={`h-7 px-2.5 rounded-sm text-xs font-semibold ${
									selectedType === "agen"
										? "bg-[#0037B8] text-white shadow-2xs"
										: "text-[#667085] hover:text-[#1D2939]"
								}`}
							>
								<RiStore3Line className="size-3 mr-1" />
								Agen ({entities.filter((e) => e.type === "agen").length})
							</Button>
							<Button
								type="button"
								variant={selectedType === "outlet" ? "default" : "ghost"}
								size="sm"
								onClick={() => setSelectedType("outlet")}
								className={`h-7 px-2.5 rounded-sm text-xs font-semibold ${
									selectedType === "outlet"
										? "bg-[#D92D20] text-white shadow-2xs"
										: "text-[#667085] hover:text-[#1D2939]"
								}`}
							>
								<RiCommunityLine className="size-3 mr-1" />
								Outlet ({entities.filter((e) => e.type === "outlet").length})
							</Button>
						</div>

						{/* Product Availability Selector */}
						<div className="w-56">
							<Select
								value={productFilter}
								onValueChange={(val) =>
									setProductFilter(val as "all" | GasProductType)
								}
							>
								<SelectTrigger className="h-8 text-xs bg-[#F9FAFB] border-[#EAECF0] text-[#344054]">
									<SelectValue placeholder="Pilih Varian Gas">
										{productFilter === "all"
											? "Semua Varian Gas"
											: productFilter === "bright_gas_5_5"
											? "Bright Gas 5.5 kg"
											: productFilter === "bright_gas_12"
											? "Bright Gas 12 kg"
											: productFilter === "bright_gas_can_220"
											? "Canister 220g"
											: "Elpiji 50 kg"}
									</SelectValue>
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="all">Semua Varian Gas</SelectItem>
									<SelectItem value="bright_gas_5_5">
										Bright Gas 5.5 kg
									</SelectItem>
									<SelectItem value="bright_gas_12">Bright Gas 12 kg</SelectItem>
									<SelectItem value="bright_gas_can_220">
										Canister 220g
									</SelectItem>
									<SelectItem value="elpiji_50">Elpiji 50 kg</SelectItem>
								</SelectContent>
							</Select>
						</div>
					</div>
				</div>
			</div>

			{/* Split Layout: Interactive Map (Left/Top) & Directory List (Right/Bottom) */}
			<div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
				{/* Map Column */}
				<div id="peta-interaktif" className="lg:col-span-7 lg:sticky lg:top-20 space-y-3">
					<div className="flex items-center justify-between">
						<span className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
							<RiMapPin2Line className="size-4 text-[#0037B8]" />
							Sebaran Titik Penyalur
						</span>
						<span className="text-[11px] text-slate-400">
							{filteredEntities.length} Titik Terplot di Peta
						</span>
					</div>
					<DynamicMapView
						entities={filteredEntities}
						selectedEntity={selectedEntity}
						onSelectEntity={handleSelectEntity}
						userCoords={userCoords}
					/>
				</div>

				{/* Directory Grid Column */}
				<div className="lg:col-span-5 space-y-4">
					<div className="flex items-center justify-between border-b border-[#EAECF0] pb-3">
						<h3 className="text-base font-bold text-[#1D2939] flex items-center gap-2">
							<RiStackLine className="size-4 text-[#0037B8]" />
							Daftar Penyalur Terdaftar
						</h3>
						<span className="text-xs font-bold px-2 py-0.5 rounded-xl bg-blue-50 text-[#0037B8] border border-blue-200">
							{filteredEntities.length} Titik
						</span>
					</div>

					{filteredEntities.length === 0 ? (
						<div className="p-10 text-center rounded-2xl border border-dashed border-[#EAECF0] bg-white">
							<RiMapPin2Line className="size-10 mx-auto text-slate-300 mb-2" />
							<h4 className="font-bold text-xs text-[#1D2939]">
								Tidak ada penyalur yang cocok
							</h4>
							<p className="text-[11px] text-slate-500 max-w-xs mx-auto mt-1 mb-3">
								Sesuaikan kata kunci atau ubah filter wilayah.
							</p>
							<button
								onClick={handleResetFilters}
								className="px-3 py-1.5 bg-[#0037B8] hover:bg-[#002D9C] text-white text-xs font-bold rounded-lg transition shadow-xs"
							>
								Reset Filter
							</button>
						</div>
					) : (
						<div className="space-y-3 max-h-[640px] overflow-y-auto pr-1">
							{filteredEntities.map((entity) => (
								<OutletCard
									key={entity.id}
									entity={entity}
									isSelected={selectedEntity?.id === entity.id}
									onSelect={handleSelectEntity}
									distanceKm={
										userCoords
											? getDistanceFromLatLonInKm(
													userCoords.lat,
													userCoords.lng,
													entity.latitude,
													entity.longitude,
											  )
											: undefined
									}
								/>
							))}
						</div>
					)}
				</div>
			</div>
		</section>
	);
}
