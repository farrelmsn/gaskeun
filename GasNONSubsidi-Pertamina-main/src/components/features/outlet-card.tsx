"use client";

import * as React from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { GasEntity } from "@/types";
import {
	RiMapPin2Line,
	RiTimeLine,
	RiWhatsappLine,
	RiNavigationLine,
	RiCheckboxCircleLine,
	RiAlertLine,
	RiCloseCircleLine,
	RiStore2Line,
	RiBuilding2Line,
	RiInformationLine,
	RiTruckLine,
} from "react-icons/ri";
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
	DialogDescription,
	DialogFooter,
} from "@/components/ui/dialog";

interface OutletCardProps {
	entity: GasEntity;
	isSelected: boolean;
	onSelect: (entity: GasEntity) => void;
	distanceKm?: number;
}

export function OutletCard({ entity, isSelected, onSelect, distanceKm }: OutletCardProps) {
	const [showRouteModal, setShowRouteModal] = React.useState(false);
	const [showAgentModal, setShowAgentModal] = React.useState(false);

	const isAgen = entity.type === "agen";
	const isClosed = entity.isOpenNow === false;
	const resolvedDistance = typeof distanceKm === "number" ? distanceKm : 3.5;
	const estMinutes = Math.round(resolvedDistance * 3 + 12);

	return (
		<div
			onClick={() => onSelect(entity)}
			className={`group relative rounded-xl p-5 border transition-all duration-200 cursor-pointer ${
				isSelected
					? "bg-white border-[#0037B8] shadow-md shadow-blue-500/10 ring-2 ring-[#0037B8]/20 border-l-4 border-l-[#0037B8]"
					: isClosed
					? "bg-slate-50/75 border-slate-200 opacity-90 hover:opacity-100 hover:border-slate-300 hover:shadow-sm"
					: "bg-white border-[#EAECF0] hover:border-slate-300 hover:shadow-sm hover:border-l-4 hover:border-l-[#0037B8]"
			}`}
		>
			<div>
				{/* Header: Type, Region & PDS Badges */}
				<div className="flex flex-wrap items-center justify-between gap-2 mb-3">
					<div className="flex items-center gap-2">
						<span
							className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold tracking-wide uppercase ${
								isAgen
									? "bg-blue-50 text-[#0037B8] border border-blue-200"
									: "bg-red-50 text-[#D92D20] border border-red-200"
							}`}
						>
							{isAgen ? (
								<RiBuilding2Line className="size-3.5" />
							) : (
								<RiStore2Line className="size-3.5" />
							)}
							{isAgen ? "AGEN RESMI" : "OUTLET RESMI"}
						</span>

						{typeof distanceKm === "number" && (
							<span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
								~{distanceKm} km
							</span>
						)}

						<span className="px-2 py-0.5 rounded-md bg-[#F2F4F7] text-[#344054] text-[11px] font-medium border border-[#EAECF0]">
							{entity.region}
						</span>
					</div>

					<div className="flex items-center gap-1.5">
						{isClosed && (
							<span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-xl bg-rose-50 text-rose-700 text-[11px] font-bold border border-rose-200">
								<span className="size-1.5 rounded-full bg-rose-500" />
								Tutup Sementara
							</span>
						)}

						{entity.pdsStatus ? (
							<span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-xl bg-emerald-50 text-[#12B76A] text-[11px] font-bold border border-emerald-200">
								<span className="size-1.5 rounded-full bg-[#12B76A] animate-pulse" />
								Siap Antar
							</span>
						) : (
							<span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-xl bg-slate-100 text-slate-500 text-[11px] font-medium">
								Ambil di Tempat
							</span>
						)}
					</div>
				</div>

				{/* Title and Address */}
				<h3 className="font-bold text-base text-[#1D2939] group-hover:text-[#0037B8] transition-colors leading-snug mb-1">
					{entity.name}
				</h3>

				<div className="flex items-start gap-1.5 text-xs text-slate-500 mb-3 leading-relaxed">
					<RiMapPin2Line className="size-3.5 text-slate-400 shrink-0 mt-0.5" />
					<p className="line-clamp-2">{entity.address}</p>
				</div>

				{/* Associated Agent Info for Outlets */}
				{entity.affiliatedAgentName && (
					<button
						type="button"
						onClick={(e) => {
							e.stopPropagation();
							setShowAgentModal(true);
						}}
						className="w-full mb-3 px-2.5 py-1.5 rounded-lg bg-blue-50/50 hover:bg-blue-50 border border-blue-100/80 text-[11px] text-slate-700 flex items-center justify-between transition cursor-pointer text-left"
						title="Klik untuk melihat informasi lengkap Agen Pembina"
					>
						<span className="flex items-center gap-1.5 text-slate-500 font-medium">
							<RiBuilding2Line className="size-3.5 text-[#0037B8]" />
							Dinaungi Agen:
						</span>
						<span className="font-bold text-[#0037B8] hover:underline flex items-center gap-1 truncate max-w-[200px]">
							{entity.affiliatedAgentName}
							<RiInformationLine className="size-3.5 shrink-0" />
						</span>
					</button>
				)}

				{/* Live Stocks & Selling Price Indicator Chips */}
				<div className="mb-4 space-y-1.5 bg-slate-50 p-3 rounded-xl border border-slate-100">
					<div className="flex items-center justify-between text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
						<span>Stok & Harga Jual</span>
						<span className="text-[10px] font-normal lowercase">
							update: {entity.lastUpdated}
						</span>
					</div>

					<div className="grid grid-cols-2 gap-1.5">
						{entity.stocks.map((stock) => (
							<div
								key={stock.productId}
								className="flex items-center justify-between gap-1 px-2 py-1.5 rounded-lg bg-white border border-slate-200/70 text-xs"
							>
								<div className="min-w-0">
									<div className="font-medium text-slate-700 truncate">
										{stock.productName}
									</div>
									{typeof stock.price === "number" && stock.price > 0 && (
										<div className="text-[10px] font-semibold text-slate-500 font-mono">
											Rp {stock.price.toLocaleString("id-ID")}
										</div>
									)}
								</div>

								{stock.status === "ready" && (
									<span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-emerald-600 shrink-0">
										<RiCheckboxCircleLine className="size-3" />
										Ada
									</span>
								)}
								{stock.status === "limited" && (
									<span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-amber-600 shrink-0">
										<RiAlertLine className="size-3" />
										Sisa {stock.quantity}
									</span>
								)}
								{stock.status === "out_of_stock" && (
									<span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-red-500 shrink-0">
										<RiCloseCircleLine className="size-3" />
										Habis
									</span>
								)}
							</div>
						))}
					</div>
				</div>

				{/* Operating Hours */}
				<div className="flex items-center justify-between text-xs text-slate-500 mb-4">
					<div className="flex items-center gap-1.5">
						<RiTimeLine className="size-3.5 text-slate-400" />
						<span>
							Jam Operasional:{" "}
							<strong className="text-slate-700">
								{entity.operatingHours}
							</strong>
						</span>
					</div>
					{isClosed && (
						<span className="text-[11px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
							Sedang Tutup
						</span>
					)}
				</div>
			</div>

			{/* Action Buttons */}
			<div
				className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100"
				onClick={(e) => e.stopPropagation()}
			>
				<a
					href={`https://wa.me/${entity.whatsapp}?text=${encodeURIComponent(
						isClosed
							? `Halo ${entity.name}, saya melihat informasi di sistem LPG NPSO bahwa pangkalan sedang tutup sementara. Kapan pangkalan buka kembali untuk ketersediaan Bright Gas?`
							: `Halo ${entity.name}, saya melihat informasi di sistem LPG NPSO dan ingin menanyakan stok Bright Gas.`
					)}`}
					target="_blank"
					rel="noopener noreferrer"
					className={cn(
						buttonVariants({ size: "sm" }),
						isClosed
							? "bg-slate-700 hover:bg-slate-800 text-white text-xs font-semibold shadow-xs"
							: "bg-[#25D366] hover:bg-[#1fb355] text-white text-xs font-semibold shadow-xs",
					)}
					title={isClosed ? "Chat WhatsApp (Pangkalan Sedang Tutup)" : "Chat WhatsApp"}
				>
					<RiWhatsappLine className="size-3.5 mr-1" />
					<span className="truncate">{isClosed ? "Tanya Toko" : "WhatsApp"}</span>
				</a>

				<Button
					type="button"
					variant="outline"
					size="sm"
					onClick={() => setShowRouteModal(true)}
					className="text-xs font-semibold hover:border-blue-500 hover:text-[#0037B8] border-slate-200"
					title="Buka Informasi Detail Rute Outlet"
				>
					<RiNavigationLine className="size-3.5 mr-1" />
					<span className="truncate">Rute</span>
				</Button>

				<Button
					type="button"
					variant={isSelected ? "default" : "outline"}
					size="sm"
					onClick={() => onSelect(entity)}
					className={`text-xs font-semibold rounded-md ${
						isSelected ? "bg-[#0037B8] hover:bg-[#002c94] text-white" : ""
					}`}
				>
					<RiMapPin2Line className="size-3.5 mr-1" />
					<span className="truncate">{isSelected ? "Terpilih" : "Lihat Peta"}</span>
				</Button>
			</div>

			{/* DIALOG 1: In-App Detail Rute Outlet (Diagram 10) */}
			<Dialog open={showRouteModal} onOpenChange={setShowRouteModal}>
				<DialogContent className="sm:max-w-md">
					<DialogHeader>
						<DialogTitle className="flex items-center gap-2 text-base text-[#1D2939]">
							<RiNavigationLine className="size-5 text-[#0037B8]" />
							Detail Rute Pengantaran Bright Gas
						</DialogTitle>
						<DialogDescription className="text-xs text-slate-500">
							Estimasi jarak tempuh dan durasi kurir Pertamina Delivery Service (PDS) menuju alamat Anda.
						</DialogDescription>
					</DialogHeader>

					<div className="space-y-3.5 py-2 text-xs">
						<div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2.5">
							<div className="flex items-start gap-2.5">
								<span className="size-2 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
								<div>
									<span className="text-[10px] uppercase font-bold text-slate-400 block">Titik Asal (Konsumen)</span>
									<span className="font-semibold text-slate-800">Lokasi Pengantaran Anda (Bandung Raya)</span>
								</div>
							</div>
							<div className="border-l-2 border-dashed border-slate-300 ml-1 h-3" />
							<div className="flex items-start gap-2.5">
								<span className="size-2 rounded-full bg-[#0037B8] mt-1.5 shrink-0" />
								<div>
									<span className="text-[10px] uppercase font-bold text-slate-400 block">Titik Tujuan ({isAgen ? "Agen" : "Pangkalan"})</span>
									<span className="font-bold text-[#1D2939]">{entity.name}</span>
									<p className="text-[11px] text-slate-500 mt-0.5">{entity.address}</p>
								</div>
							</div>
						</div>

						<div className="grid grid-cols-2 gap-2.5">
							<div className="p-3 rounded-xl bg-blue-50/50 border border-blue-100">
								<span className="text-[10px] uppercase font-bold text-blue-600 block">Jarak Tempuh</span>
								<span className="text-base font-black text-[#0037B8]">~{resolvedDistance.toFixed(1)} km</span>
							</div>
							<div className="p-3 rounded-xl bg-emerald-50/50 border border-emerald-100">
								<span className="text-[10px] uppercase font-bold text-emerald-600 block">Estimasi Kurir</span>
								<span className="text-base font-black text-emerald-700">~{estMinutes} Menit</span>
							</div>
						</div>

						<div className="p-3 rounded-xl bg-slate-50 border border-slate-200/60 text-[11px] text-slate-600 space-y-1">
							<div className="flex justify-between">
								<span>Status Layanan:</span>
								<span className="font-bold text-slate-800">
									{entity.pdsStatus ? "✓ Siap Antar ke Alamat (PDS)" : "Ambil Langsung di Lokasi"}
								</span>
							</div>
							<div className="flex justify-between font-mono text-[10px] text-slate-500">
								<span>Koordinat:</span>
								<span>{entity.latitude.toFixed(5)}, {entity.longitude.toFixed(5)}</span>
							</div>
						</div>
					</div>

					<DialogFooter className="flex-col sm:flex-row gap-2">
						<Button
							type="button"
							variant="outline"
							onClick={() => setShowRouteModal(false)}
							className="text-xs"
						>
							Tutup
						</Button>
						<a
							href={`https://www.google.com/maps/dir/?api=1&destination=${entity.latitude},${entity.longitude}`}
							target="_blank"
							rel="noopener noreferrer"
							className={cn(
								buttonVariants({ size: "default" }),
								"bg-[#0037B8] hover:bg-[#002D9C] text-white text-xs font-bold gap-1.5"
							)}
						>
							<RiNavigationLine className="size-4" />
							Buka di Google Maps
						</a>
					</DialogFooter>
				</DialogContent>
			</Dialog>

			{/* DIALOG 2: Informasi Lengkap Agen Pembina (Diagram 12) */}
			<Dialog open={showAgentModal} onOpenChange={setShowAgentModal}>
				<DialogContent className="sm:max-w-md">
					<DialogHeader>
						<DialogTitle className="flex items-center gap-2 text-base text-[#1D2939]">
							<RiBuilding2Line className="size-5 text-[#0037B8]" />
							Informasi Agen Pembina Resmi
						</DialogTitle>
						<DialogDescription className="text-xs text-slate-500">
							Detail entitas PT Agen Distributor LPG Non-Subsidi Pertamina Patra Niaga yang menaungi pangkalan ini.
						</DialogDescription>
					</DialogHeader>

					<div className="space-y-3 py-2 text-xs">
						<div className="p-3.5 rounded-xl bg-blue-50/40 border border-blue-100 space-y-1">
							<span className="text-[10px] uppercase font-bold text-blue-600 block">Nama Perusahaan Agen</span>
							<h4 className="font-extrabold text-sm text-slate-900">{entity.affiliatedAgentName}</h4>
							<span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 mt-1">
								✓ Mitra Agen Resmi Pertamina Patra Niaga
							</span>
						</div>

						<div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2 text-slate-600">
							<div className="flex justify-between items-center pb-1.5 border-b border-slate-200/60">
								<span className="text-slate-500">Wilayah Operasional:</span>
								<span className="font-semibold text-slate-800">{entity.region}</span>
							</div>
							<div className="flex justify-between items-center pb-1.5 border-b border-slate-200/60">
								<span className="text-slate-500">PIC / Penanggung Jawab:</span>
								<span className="font-semibold text-slate-800">
									{entity.affiliatedAgentManager || "Manajer Operasional Wilayah"}
								</span>
							</div>
							<div className="flex justify-between items-center pb-1.5 border-b border-slate-200/60">
								<span className="text-slate-500">Jam Operasional Gudang:</span>
								<span className="font-semibold text-slate-800">
									{entity.affiliatedAgentHours || "07:00 - 17:00 WIB"}
								</span>
							</div>
							<div className="flex justify-between items-center pb-1.5 border-b border-slate-200/60">
								<span className="text-slate-500">Alamat Gudang Induk:</span>
								<span className="font-semibold text-slate-800 text-right max-w-[200px] truncate">
									{entity.affiliatedAgentAddress || entity.address}
								</span>
							</div>
							<div className="flex justify-between items-center font-mono text-[10px]">
								<span className="text-slate-500 font-sans">Koordinat Gudang:</span>
								<span>
									{(entity.affiliatedAgentLatitude ?? entity.latitude).toFixed(5)}, {(entity.affiliatedAgentLongitude ?? entity.longitude).toFixed(5)}
								</span>
							</div>
						</div>
					</div>

					<DialogFooter className="flex-col sm:flex-row gap-2">
						<Button
							type="button"
							variant="outline"
							onClick={() => setShowAgentModal(false)}
							className="text-xs"
						>
							Tutup
						</Button>
						<a
							href={`https://wa.me/${(entity.affiliatedAgentPhone || entity.whatsapp).replace(/\D/g, "")}?text=${encodeURIComponent(
								`Halo ${entity.affiliatedAgentName}, saya konsumen ingin menanyakan informasi seputar distribusi tabung LPG NPSO dari pangkalan binaan ${entity.name}.`
							)}`}
							target="_blank"
							rel="noopener noreferrer"
							className={cn(
								buttonVariants({ size: "default" }),
								"bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold gap-1.5"
							)}
						>
							<RiWhatsappLine className="size-4" />
							Hubungi Hotline Agen
						</a>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</div>
	);
}
