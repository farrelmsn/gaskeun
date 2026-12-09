"use client";

import * as React from "react";
import Link from "next/link";
import {
  RiUser3Line,
  RiBuildingLine,
  RiStore2Line,
  RiShieldCheckLine,
  RiMapPin2Line,
  RiPhoneLine,
  RiMailLine,
  RiTimeLine,
  RiLockPasswordLine,
  RiSaveLine,
  RiAddLine,
  RiDeleteBinLine,
  RiCheckDoubleLine,
  RiInformationLine,
  RiKeyLine,
  RiGoogleFill,
  RiMapPinLine,
  RiLockLine,
  RiTruckLine,
} from "react-icons/ri";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { NumberField, NumberFieldDecrement, NumberFieldGroup, NumberFieldIncrement, NumberFieldInput } from "@/components/ui/number-field";
import { PhoneInput } from "@/components/ui/phone-input";
import { toast } from "sonner";
import { SmartAddressPinPicker } from "@/components/map/SmartAddressPinPicker";
import { isWithinBandungRayaTerritory } from "@/lib/geocodingService";
import { supabase } from "@/lib/supabaseClient";
import {
  updateAgentProfileInDb,
  saveOutletProfileInDb,
  updateUserAccountInDb,
  getConsumerLocations,
  saveConsumerLocation,
  deleteConsumerLocation,
  setPrimaryConsumerLocation,
  fetchConsumerLocationsFromDb,
  saveConsumerLocationToDb,
  deleteConsumerLocationFromDb,
  setPrimaryConsumerLocationInDb,
  subscribeToConsumerLocations,
  fetchPertaminaProfileFromDb,
  savePertaminaProfileToDb,
  subscribeToRealtimeSync,
} from "@/lib/supabaseService";
import {
  DEFAULT_DELIVERY_FEE_12,
  DEFAULT_DELIVERY_FEE_55,
  resolveDeliveryFee,
} from "@/lib/deliveryPricing";
import type { MitraAgen, Outlet, ConsumerLocationItem } from "@/types";

export interface ProfileSettingsProps {
  role: "stakeholder" | "agen" | "outlet" | "customer";
  currentUser: {
    id: string;
    email: string;
    name: string;
    dbRole: string;
    phone?: string;
  } | null;
  activeAgent?: MitraAgen | null;
  activeOutlet?: Outlet | null;
  onRefreshData?: () => void;
}

function parseHours(raw?: string) {
  const match = (raw || "").match(/(\d{1,2}:\d{2})\s*[-–]\s*(\d{1,2}:\d{2})/);
  return {
    open: match ? match[1].padStart(5, "0") : "08:00",
    close: match ? match[2].padStart(5, "0") : "17:00",
  };
}

export function ProfileSettingsPage({
  role,
  currentUser,
  activeAgent,
  activeOutlet,
  onRefreshData,
}: ProfileSettingsProps) {
  const [activeTab, setActiveTab] = React.useState<"general" | "operational" | "security">("general");
  const [saving, setSaving] = React.useState(false);

  // Password state (shared across roles)
  const [passwordState, setPasswordState] = React.useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [updatingPassword, setUpdatingPassword] = React.useState(false);
  const [isGoogleUser, setIsGoogleUser] = React.useState(false);

  React.useEffect(() => {
    async function checkProvider() {
      const { data } = await supabase.auth.getSession();
      const user = data?.session?.user;
      if (user) {
        const isGoogle =
          user.app_metadata?.provider === "google" ||
          user.app_metadata?.providers?.includes("google") ||
          user.identities?.some((id) => id.provider === "google");
        setIsGoogleUser(Boolean(isGoogle));
      }
    }
    void checkProvider();
  }, []);

  // PERTAMINA PROFILE STATE (Realtime Database Cloud, Zero Hardcode, Zero LocalStorage)
  const [pertaminaProfile, setPertaminaProfile] = React.useState({
    nama: currentUser?.name || "",
    email: currentUser?.email || "",
    nip: "",
    jabatan: "",
    unitKerja: "",
    telepon: currentUser?.phone || "",
    kantorAlamat: "",
  });
  const [loadingPertamina, setLoadingPertamina] = React.useState(false);

  // AGENT PROFILE STATE
  const initAgHours = parseHours(activeAgent?.jam_operasional);
  const [agentProfile, setAgentProfile] = React.useState({
    namaPerusahaan: activeAgent?.nama_agen || "",
    namaPic: activeAgent?.nama_manager || "",
    email: activeAgent?.email_agen || currentUser?.email || "",
    telepon: activeAgent?.no_hp_manager || "",
    jamBuka: initAgHours.open,
    jamTutup: initAgHours.close,
    alamat: activeAgent?.alamat_lengkap || "",
    latitude: activeAgent?.latitude ? String(activeAgent.latitude) : "",
    longitude: activeAgent?.longitude ? String(activeAgent.longitude) : "",
    kecamatan: activeAgent?.kecamatan || "",
    kapasitasGudang: activeAgent?.kapasitas_gudang_tabung || 0,
  });

  // OUTLET PROFILE STATE
  const [outletProfile, setOutletProfile] = React.useState({
    namaOutlet: activeOutlet?.nama_outlet || "",
    penanggungJawab: activeOutlet?.nama_penanggungjawab || "",
    email: activeOutlet?.email_outlet || currentUser?.email || "",
    telepon: activeOutlet?.no_hp_outlet || "",
    jamBuka: activeOutlet?.jam_buka || "07:00",
    jamTutup: activeOutlet?.jam_tutup || "20:00",
    layananPds: activeOutlet?.pds_active ?? true,
    radiusLayananKm: 3,
    alamat: activeOutlet?.alamat_lengkap || "",
    latitude: activeOutlet?.latitude ? String(activeOutlet.latitude) : "-6.8792",
    longitude: activeOutlet?.longitude ? String(activeOutlet.longitude) : "107.6189",
    kecamatan: activeOutlet?.kecamatan || "Coblong",
    namaBank: activeOutlet?.nama_bank || "",
    nomorRekening: activeOutlet?.nomor_rekening || "",
    atasNamaRekening: activeOutlet?.atas_nama_rekening || "",
    ongkir55: resolveDeliveryFee(activeOutlet?.ongkir_55, DEFAULT_DELIVERY_FEE_55),
    ongkir12: resolveDeliveryFee(activeOutlet?.ongkir_12, DEFAULT_DELIVERY_FEE_12),
  });

  // CONSUMER PROFILE & SAVED ADDRESSES STATE
  const [consumerProfile, setConsumerProfile] = React.useState({
    nama: currentUser?.name || "",
    email: currentUser?.email || "",
    telepon: "",
  });

  const [consumerLocations, setConsumerLocations] = React.useState<ConsumerLocationItem[]>([]);
  const [newLocationAddress, setNewLocationAddress] = React.useState("");
  const [newLocationLabel, setNewLocationLabel] = React.useState("Rumah");
  const [newLocationLat, setNewLocationLat] = React.useState("-6.9147");
  const [newLocationLng, setNewLocationLng] = React.useState("107.6098");
  const [newLocationKec, setNewLocationKec] = React.useState("Coblong");

  // Synchronize when activeAgent or activeOutlet changes
  React.useEffect(() => {
    if (activeAgent) {
      const h = parseHours(activeAgent.jam_operasional);
      setAgentProfile({
        namaPerusahaan: activeAgent.nama_agen || "",
        namaPic: activeAgent.nama_manager || "",
        email: activeAgent.email_agen || "",
        telepon: activeAgent.no_hp_manager || "",
        jamBuka: h.open,
        jamTutup: h.close,
        alamat: activeAgent.alamat_lengkap || activeAgent.nama_jalan || "",
        latitude: activeAgent.latitude != null ? String(activeAgent.latitude) : "",
        longitude: activeAgent.longitude != null ? String(activeAgent.longitude) : "",
        kecamatan: activeAgent.kecamatan || "",
        kapasitasGudang: activeAgent.kapasitas_gudang_tabung || 5000,
      });
    }
  }, [activeAgent]);

  React.useEffect(() => {
    if (activeOutlet) {
      setOutletProfile({
        namaOutlet: activeOutlet.nama_outlet || "",
        penanggungJawab: activeOutlet.nama_penanggungjawab || "",
        email: activeOutlet.email_outlet || "",
        telepon: activeOutlet.no_hp_outlet || "",
        jamBuka: activeOutlet.jam_buka || "07:00",
        jamTutup: activeOutlet.jam_tutup || "20:00",
        layananPds: activeOutlet.pds_active ?? true,
        radiusLayananKm: 3,
        alamat: activeOutlet.alamat_lengkap || activeOutlet.nama_jalan || "",
        latitude: activeOutlet.latitude != null ? String(activeOutlet.latitude) : "",
        longitude: activeOutlet.longitude != null ? String(activeOutlet.longitude) : "",
        kecamatan: activeOutlet.kecamatan || "",
        namaBank: activeOutlet.nama_bank || "",
        nomorRekening: activeOutlet.nomor_rekening || "",
        atasNamaRekening: activeOutlet.atas_nama_rekening || "",
        ongkir55: resolveDeliveryFee(activeOutlet.ongkir_55, DEFAULT_DELIVERY_FEE_55),
        ongkir12: resolveDeliveryFee(activeOutlet.ongkir_12, DEFAULT_DELIVERY_FEE_12),
        });
    }
  }, [activeOutlet]);

  // Load consumer locations from cloud database if customer role
  React.useEffect(() => {
    if (role === "customer" && currentUser?.id) {
      let isMounted = true;
      const loadLocations = async () => {
        const locs = await fetchConsumerLocationsFromDb(currentUser.email || currentUser.id, currentUser.id);
        if (isMounted) setConsumerLocations(locs);
      };
      void loadLocations();

      const unsubscribe = subscribeToConsumerLocations(() => {
        void loadLocations();
      });
      return () => {
        isMounted = false;
        unsubscribe();
      };
    }
  }, [role, currentUser?.id, currentUser?.email]);

  // Load official Pertamina Supervisor profile from cloud database (Realtime, No Hardcode, No LocalStorage)
  React.useEffect(() => {
    if (role === "stakeholder" && (currentUser?.id || currentUser?.email)) {
      let isMounted = true;
      setLoadingPertamina(true);

      const loadPertamina = async () => {
        try {
          const profile = await fetchPertaminaProfileFromDb(
            currentUser?.id,
            currentUser?.email
          );
          if (isMounted && profile) {
            setPertaminaProfile({
              nama: profile.nama_pejabat || currentUser?.name || "",
              email: profile.email_dinas || currentUser?.email || "",
              nip: profile.nip_pegawai || "",
              jabatan: profile.jabatan_struktural || "",
              unitKerja: profile.unit_kerja || "",
              telepon: profile.no_telepon || currentUser?.phone || "",
              kantorAlamat: profile.alamat_kantor || "",
            });
          }
        } catch (err) {
          console.warn("Gagal memuat profil Pertamina dari cloud database:", err);
        } finally {
          if (isMounted) setLoadingPertamina(false);
        }
      };

      void loadPertamina();

      // Realtime listener: auto-update jika biodata diperbarui di tab/sesi lain
      const unsubscribe = subscribeToRealtimeSync((payload) => {
        if (payload.table === "pertamina_profiles" || payload.table === "users") {
          void loadPertamina();
        }
      });

      return () => {
        isMounted = false;
        unsubscribe();
      };
    }
  }, [role, currentUser?.id, currentUser?.email, currentUser?.name, currentUser?.phone]);

  // Save General Profile Handlers
  const handleSavePertamina = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pertaminaProfile.nama.trim()) {
      toast.error("Validasi Gagal", { description: "Nama lengkap pejabat pengawas wajib diisi" });
      return;
    }
    if (!pertaminaProfile.email.trim()) {
      toast.error("Validasi Gagal", { description: "Email dinas resmi wajib diisi" });
      return;
    }
    setSaving(true);
    try {
      const res = await savePertaminaProfileToDb({
        user_id: currentUser?.id,
        nama_pejabat: pertaminaProfile.nama.trim(),
        nip_pegawai: pertaminaProfile.nip.trim(),
        email_dinas: pertaminaProfile.email.trim(),
        no_telepon: pertaminaProfile.telepon.trim(),
        jabatan_struktural: pertaminaProfile.jabatan.trim(),
        unit_kerja: pertaminaProfile.unitKerja.trim(),
        alamat_kantor: pertaminaProfile.kantorAlamat.trim(),
      });

      if (!res.success) {
        throw new Error(res.error || "Gagal menyimpan biodata ke database cloud.");
      }

      toast.success("Biodata Pejabat Pertamina Berhasil Disimpan", {
        description: "Informasi jabatan, NIP, dan kontak telah tersimpan realtime di database.",
      });
      if (onRefreshData) onRefreshData();
    } catch (err: any) {
      toast.error("Gagal menyimpan profil", {
        description: err?.message || "Terjadi kendala saat memperbarui profil.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agentProfile.namaPerusahaan.trim() || !agentProfile.namaPic.trim()) {
      toast.error("Validasi Gagal", { description: "Nama perusahaan dan penanggung jawab wajib diisi" });
      return;
    }
    const aLat = parseFloat(agentProfile.latitude) || -6.9389;
    const aLng = parseFloat(agentProfile.longitude) || 107.6321;
    if (isNaN(aLat) || isNaN(aLng)) {
      toast.error("Validasi Lokasi Gagal", { description: "Titik koordinat agen tidak valid." });
      return;
    }
    setSaving(true);
    try {
      if (activeAgent?.mitra_id) {
        await updateAgentProfileInDb({
          mitraId: activeAgent.mitra_id,
          namaAgen: agentProfile.namaPerusahaan,
          namaManager: agentProfile.namaPic,
          noHpManager: agentProfile.telepon,
          jamOperasional: `${agentProfile.jamBuka} – ${agentProfile.jamTutup} WIB`,
          kapasitasGudang: Number(agentProfile.kapasitasGudang) || 5000,
          namaJalan: agentProfile.alamat,
          kecamatan: agentProfile.kecamatan,
          kelurahan: activeAgent.kelurahan || "Batununggal",
          kotaKab: activeAgent.kota_kab || "Kota Bandung",
          kodePos: activeAgent.kode_pos || "40266",
          alamatLengkap: agentProfile.alamat,
          latitude: aLat,
          longitude: aLng,
        });
      }
      toast.success("Profil Operasional Agen Berhasil Diperbarui", {
        description: "Data titik koordinat gudang dan kontak telah disinkronkan ke jaringan.",
      });
      if (onRefreshData) onRefreshData();
    } catch (err: any) {
      toast.error("Gagal menyimpan profil agen", {
        description: err?.message || "Terjadi kesalahan pada database.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveOutlet = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!outletProfile.namaOutlet.trim() || !outletProfile.penanggungJawab.trim()) {
      toast.error("Validasi Gagal", { description: "Nama pangkalan dan penanggung jawab wajib diisi" });
      return;
    }
    const oLat = parseFloat(outletProfile.latitude) || -6.8792;
    const oLng = parseFloat(outletProfile.longitude) || 107.6189;
    if (isNaN(oLat) || isNaN(oLng)) {
      toast.error("Validasi Lokasi Gagal", { description: "Titik koordinat pangkalan tidak valid." });
      return;
    }
    setSaving(true);
    try {
      if (!activeOutlet?.outlet_id) {
        throw new Error("ID Outlet tidak ditemukan pada sesi aktif. Silakan muat ulang halaman.");
      }

      const res = await saveOutletProfileInDb({
        outletId: activeOutlet.outlet_id,
        namaOutlet: outletProfile.namaOutlet,
        namaPenanggungjawab: outletProfile.penanggungJawab,
        emailOutlet: outletProfile.email,
        noHpOutlet: outletProfile.telepon,
        jamBuka: outletProfile.jamBuka,
        jamTutup: outletProfile.jamTutup,
        pdsActive: outletProfile.layananPds,
        alamatLengkap: outletProfile.alamat,
        kecamatan: outletProfile.kecamatan,
        kelurahan: activeOutlet.kelurahan || "Pakuwon",
        kotaKabupaten: activeOutlet.kota_kabupaten || "Kabupaten Garut",
        kodePos: activeOutlet.kode_pos || "44117",
        latitude: oLat,
        longitude: oLng,
        namaBank: outletProfile.namaBank,
        nomorRekening: outletProfile.nomorRekening,
        atasNamaRekening: outletProfile.atasNamaRekening,
      });

      if (!res.success) {
        throw new Error(res.error || "Gagal memperbarui database outlet.");
      }

      toast.success("Profil Pangkalan Berhasil Disimpan", {
        description: "Data identitas, jam layanan, dan titik lokasi pangkalan telah diperbarui ke database.",
      });
      if (onRefreshData) onRefreshData();
    } catch (err: any) {
      toast.error("Gagal Menyimpan Profil Pangkalan", {
        description: err?.message || "Terjadi kesalahan pada database.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveConsumer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!consumerProfile.nama.trim() || !consumerProfile.telepon.trim()) {
      toast.error("Validasi Gagal", { description: "Nama lengkap dan no WhatsApp wajib diisi" });
      return;
    }
    setSaving(true);
    try {
      if (currentUser?.id) {
        await updateUserAccountInDb({
          id: currentUser.id,
          nama_lengkap: consumerProfile.nama,
          email: consumerProfile.email,
          no_telepon: consumerProfile.telepon,
          role: "Konsumen",
          is_active: true,
        });
      }
      toast.success("Biodata Konsumen Berhasil Diperbarui", {
        description: "Informasi kontak digunakan untuk konfirmasi pengiriman Bright Gas.",
      });
      if (onRefreshData) onRefreshData();
    } catch (err: any) {
      toast.error("Gagal menyimpan biodata konsumen", {
        description: err?.message || "Terjadi kesalahan server.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleAddConsumerLocation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLocationAddress.trim()) {
      toast.error("Validasi Gagal", { description: "Alamat pengiriman wajib diisi" });
      return;
    }
    try {
      const updated = saveConsumerLocation({
        consumer_id: currentUser?.id || "default-consumer",
        label: newLocationLabel || "Rumah",
        address: newLocationAddress,
        latitude: parseFloat(newLocationLat) || -6.9147,
        longitude: parseFloat(newLocationLng) || 107.6098,
        kecamatan: newLocationKec || "Coblong",
        is_primary: consumerLocations.length === 0,
      });
      setConsumerLocations(updated);
      setNewLocationAddress("");
      toast.success("Alamat Baru Berhasil Ditambahkan", {
        description: `Tersimpan sebagai label ${newLocationLabel || "Rumah"}`,
      });
    } catch (err: any) {
      toast.error("Gagal menambahkan alamat", {
        description: err?.message || "Terjadi kesalahan server.",
      });
    }
  };

  const handleDeleteLocation = (locationId: string) => {
    try {
      const updated = deleteConsumerLocation(locationId);
      setConsumerLocations(updated);
      toast.success("Berhasil", { description: "Alamat berhasil dihapus dari daftar akun." });
    } catch {
      toast.error("Gagal", { description: "Tidak dapat menghapus alamat." });
    }
  };

  const handleSetPrimaryLocation = (locationId: string) => {
    try {
      const updated = setPrimaryConsumerLocation(locationId);
      setConsumerLocations(updated);
      toast.success("Alamat Utama Diperbarui", {
        description: "Alamat ini dijadikan tujuan utama saat checkout PDS.",
      });
    } catch {
      toast.error("Gagal", { description: "Tidak dapat mengubah alamat utama." });
    }
  };

  // Password Update
  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordState.currentPassword) {
      toast.error("Validasi Gagal", { description: "Kata sandi lama wajib diisi" });
      return;
    }
    if (passwordState.newPassword.length < 6) {
      toast.error("Validasi Gagal", { description: "Kata sandi baru minimal 6 karakter" });
      return;
    }
    if (passwordState.newPassword !== passwordState.confirmPassword) {
      toast.error("Validasi Gagal", { description: "Konfirmasi kata sandi baru tidak cocok" });
      return;
    }

    setUpdatingPassword(true);
    try {
      const { error } = await supabase.auth.updateUser({
        password: passwordState.newPassword,
      });
      if (error) {
        toast.error("Gagal Memperbarui Sandi", { description: error.message });
      } else {
        setPasswordState({ currentPassword: "", newPassword: "", confirmPassword: "" });
        toast.success("Kata Sandi Berhasil Diperbarui", {
          description: "Kata sandi akun Anda telah berhasil diubah di sistem otentikasi.",
        });
      }
    } catch (err: any) {
      toast.error("Gagal Memperbarui Sandi", {
        description: err?.message || "Terjadi kesalahan sistem.",
      });
    } finally {
      setUpdatingPassword(false);
    }
  };

  const roleTitle = {
    stakeholder: "Pertamina Official HQ",
    agen: "Agen Distribusi Regional",
    outlet: "Pangkalan / Outlet Resmi",
    customer: "Konsumen Bright Gas",
  }[role];

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12 w-full min-w-0">
      {/* Top Header Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs space-y-4 w-full min-w-0">
        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-[#0037B8] to-[#00247D] flex items-center justify-center text-white text-xl sm:text-2xl font-bold shadow-md shadow-blue-500/20 shrink-0">
            {role === "stakeholder" && <RiShieldCheckLine />}
            {role === "agen" && <RiBuildingLine />}
            {role === "outlet" && <RiStore2Line />}
            {role === "customer" && <RiUser3Line />}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
                Pengaturan Akun & Profil
              </h1>
              <Badge variant="outline" className="text-[10px] sm:text-xs font-semibold text-[#0037B8] border-blue-200 bg-blue-50/60 whitespace-nowrap">
                {roleTitle}
              </Badge>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5 line-clamp-2 sm:line-clamp-none">
              Kelola informasi profil, data operasional, titik lokasi GPS, dan keamanan akun Anda.
            </p>
          </div>
        </div>

        {/* Tab Pills - Dedicated full-width horizontal bar */}
        <div className="border-t border-slate-100 pt-3">
          <div className="flex items-center gap-1.5 p-1 bg-slate-100/90 rounded-xl overflow-x-auto no-scrollbar w-full sm:w-fit max-w-full">
            <button
              type="button"
              onClick={() => setActiveTab("general")}
              className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-lg text-xs font-semibold transition whitespace-nowrap cursor-pointer shrink-0 ${
                activeTab === "general"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "hover:text-slate-900 text-slate-600"
              }`}
            >
              <RiUser3Line className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#0037B8] shrink-0" />
              <span>Data Biodata & Profil</span>
            </button>
            {(role === "agen" || role === "outlet" || role === "customer") && (
              <button
                type="button"
                onClick={() => setActiveTab("operational")}
                className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-lg text-xs font-semibold transition whitespace-nowrap cursor-pointer shrink-0 ${
                  activeTab === "operational"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "hover:text-slate-900 text-slate-600"
                }`}
              >
                <RiMapPinLine className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#0037B8] shrink-0" />
                <span>{role === "customer" ? "Alamat Pengiriman" : "Titik Peta & Operasional"}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveTab("security")}
              className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-lg text-xs font-semibold transition whitespace-nowrap cursor-pointer shrink-0 ${
                activeTab === "security"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "hover:text-slate-900 text-slate-600"
              }`}
            >
              <RiLockLine className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#0037B8] shrink-0" />
              <span>Keamanan Akun</span>
            </button>
          </div>
        </div>
      </div>

      {/* TAB 1: GENERAL PROFILE BY ROLE */}
      {activeTab === "general" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 w-full min-w-0">
          <div className="lg:col-span-2 space-y-6 min-w-0">
            {/* PERTAMINA HQ FORM */}
            {role === "stakeholder" && (
              <form onSubmit={handleSavePertamina} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">Biodata Pejabat Pengawas Pertamina</h3>
                    <p className="text-xs text-slate-500">Informasi identitas pengawas Sales Area Retail Pertamina Patra Niaga (Tersinkronisasi Realtime Database).</p>
                  </div>
                  {loadingPertamina && (
                    <span className="text-[11px] text-blue-600 bg-blue-50 px-2 py-0.5 rounded animate-pulse font-medium">
                      Memuat dari cloud...
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="ptm_nama">Nama Lengkap & Gelar</Label>
                    <Input
                      id="ptm_nama"
                      value={pertaminaProfile.nama}
                      onChange={(e) => setPertaminaProfile({ ...pertaminaProfile, nama: e.target.value })}
                      placeholder="Contoh: Ir. Satria Wibowo, M.T."
                      disabled={loadingPertamina || saving}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="ptm_nip">NIP / Employee ID</Label>
                    <Input
                      id="ptm_nip"
                      value={pertaminaProfile.nip}
                      onChange={(e) => setPertaminaProfile({ ...pertaminaProfile, nip: e.target.value })}
                      placeholder="Contoh: 19840512 200812 1 002"
                      disabled={loadingPertamina || saving}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="ptm_email">Email Dinas Pertamina</Label>
                    <Input
                      id="ptm_email"
                      type="email"
                      value={pertaminaProfile.email}
                      onChange={(e) => setPertaminaProfile({ ...pertaminaProfile, email: e.target.value })}
                      placeholder="nama.pejabat@pertamina.com"
                      disabled={loadingPertamina || saving}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="ptm_telepon">No. Telepon / WhatsApp</Label>
                    <PhoneInput
                      id="ptm_telepon"
                      defaultCountry="ID"
                      value={pertaminaProfile.telepon}
                      onChange={(val) => setPertaminaProfile({ ...pertaminaProfile, telepon: val })}
                      placeholder="812 3456 7890"
                      disabled={loadingPertamina || saving}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="ptm_jabatan">Jabatan Struktural</Label>
                  <Input
                    id="ptm_jabatan"
                    value={pertaminaProfile.jabatan}
                    onChange={(e) => setPertaminaProfile({ ...pertaminaProfile, jabatan: e.target.value })}
                    placeholder="Contoh: Sales Area Manager Retail"
                    disabled={loadingPertamina || saving}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="ptm_unit">Unit Kerja / Sales Area</Label>
                  <Input
                    id="ptm_unit"
                    value={pertaminaProfile.unitKerja}
                    onChange={(e) => setPertaminaProfile({ ...pertaminaProfile, unitKerja: e.target.value })}
                    placeholder="Contoh: SAM Retail Bandung Raya & Priangan"
                    disabled={loadingPertamina || saving}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="ptm_alamat">Alamat Kantor Wilayah</Label>
                  <Textarea
                    id="ptm_alamat"
                    rows={2}
                    value={pertaminaProfile.kantorAlamat}
                    onChange={(e) => setPertaminaProfile({ ...pertaminaProfile, kantorAlamat: e.target.value })}
                    placeholder="Alamat kantor resmi Pertamina Patra Niaga regional..."
                    disabled={loadingPertamina || saving}
                  />
                </div>

                <div className="pt-2 flex justify-end">
                  <Button type="submit" disabled={saving || loadingPertamina} className="bg-[#0037B8] hover:bg-[#00247D] text-white">
                    <RiSaveLine className="w-4 h-4 mr-2" />
                    {saving ? "Menyimpan ke Cloud..." : "Simpan Biodata Pengawas"}
                  </Button>
                </div>
              </form>
            )}

            {/* AGENT FORM */}
            {role === "agen" && (
              <form onSubmit={handleSaveAgent} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
                <div>
                  <h3 className="text-base font-bold text-slate-900">Identitas Entitas Perusahaan Agen</h3>
                  <p className="text-xs text-slate-500">Data resmi badan usaha penyalur distributor LPG Non-Subsidi.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="ag_perusahaan">Nama Badan Usaha Agen (PT/CV)</Label>
                    <Input
                      id="ag_perusahaan"
                      value={agentProfile.namaPerusahaan}
                      onChange={(e) => setAgentProfile({ ...agentProfile, namaPerusahaan: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="ag_pic">Nama Penanggung Jawab (PIC / Direktur)</Label>
                    <Input
                      id="ag_pic"
                      value={agentProfile.namaPic}
                      onChange={(e) => setAgentProfile({ ...agentProfile, namaPic: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="ag_email">Email Resmi Perusahaan</Label>
                    <Input
                      id="ag_email"
                      type="email"
                      value={agentProfile.email}
                      onChange={(e) => setAgentProfile({ ...agentProfile, email: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="ag_telp">No. Telepon / Hotline Operasional</Label>
                    <PhoneInput
                      id="ag_telp"
                      defaultCountry="ID"
                      value={agentProfile.telepon}
                      onChange={(val) => setAgentProfile({ ...agentProfile, telepon: val })}
                      placeholder="812 3456 7890"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Jam Operasional Pengiriman</Label>
                    <div className="grid grid-cols-2 gap-2">
                      <Input
                        type="time"
                        value={agentProfile.jamBuka}
                        onChange={(e) => setAgentProfile({ ...agentProfile, jamBuka: e.target.value })}
                        aria-label="Jam Buka Operasional"
                      />
                      <Input
                        type="time"
                        value={agentProfile.jamTutup}
                        onChange={(e) => setAgentProfile({ ...agentProfile, jamTutup: e.target.value })}
                        aria-label="Jam Tutup Operasional"
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="ag_kap">Kapasitas Gudang Induk (Tabung)</Label>
                    <NumberField
                      id="ag_kap"
                      value={agentProfile.kapasitasGudang}
                      onValueChange={(val) => setAgentProfile({ ...agentProfile, kapasitasGudang: val ?? 0 })}
                      min={0}
                      step={10}
                    >
                      <NumberFieldGroup>
                        <NumberFieldInput className="font-mono text-sm" />
                        <NumberFieldDecrement />
                        <NumberFieldIncrement />
                      </NumberFieldGroup>
                    </NumberField>
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <Button type="submit" disabled={saving} className="bg-[#0037B8] hover:bg-[#00247D] text-white">
                    <RiSaveLine className="w-4 h-4 mr-2" />
                    {saving ? "Menyimpan..." : "Simpan Perubahan Agen"}
                  </Button>
                </div>
              </form>
            )}

            {/* OUTLET FORM */}
            {role === "outlet" && (
              <form onSubmit={handleSaveOutlet} className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-sm space-y-5">
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-slate-900">Identitas Pangkalan Resmi</h3>
                  <p className="text-xs text-slate-500">Data pangkalan binaan resmi penyalur Bright Gas kepada konsumen.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="ot_nama" className="text-xs sm:text-sm font-semibold text-slate-800">Nama Pangkalan</Label>
                    <Input
                      id="ot_nama"
                      value={outletProfile.namaOutlet}
                      onChange={(e) => setOutletProfile({ ...outletProfile, namaOutlet: e.target.value })}
                      className="h-10 text-xs sm:text-sm rounded-xl"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="ot_pic" className="text-xs sm:text-sm font-semibold text-slate-800">Penanggung Jawab (Pemilik/Pengelola)</Label>
                    <Input
                      id="ot_pic"
                      value={outletProfile.penanggungJawab}
                      onChange={(e) => setOutletProfile({ ...outletProfile, penanggungJawab: e.target.value })}
                      className="h-10 text-xs sm:text-sm rounded-xl"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="ot_email" className="text-xs sm:text-sm font-semibold text-slate-800">Email Pangkalan</Label>
                    <Input
                      id="ot_email"
                      type="email"
                      value={outletProfile.email}
                      onChange={(e) => setOutletProfile({ ...outletProfile, email: e.target.value })}
                      className="h-10 text-xs sm:text-sm rounded-xl"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="ot_telp" className="text-xs sm:text-sm font-semibold text-slate-800">No. WhatsApp Pesan Antar</Label>
                    <PhoneInput
                      id="ot_telp"
                      defaultCountry="ID"
                      value={outletProfile.telepon}
                      onChange={(val) => setOutletProfile({ ...outletProfile, telepon: val })}
                      placeholder="812 3456 7890"
                    />
                  </div>
                  <div className="space-y-1.5 md:col-span-2">
                    <Label className="text-xs sm:text-sm font-semibold text-slate-800">Jam Layanan Penjualan</Label>
                    <div className="grid grid-cols-2 gap-2 sm:gap-3">
                      <div className="space-y-1">
                        <span className="text-[10px] text-slate-400 font-medium block">Buka</span>
                        <Input
                          type="time"
                          value={outletProfile.jamBuka}
                          onChange={(e) => setOutletProfile({ ...outletProfile, jamBuka: e.target.value })}
                          aria-label="Jam Buka Layanan"
                          className="h-10 text-xs sm:text-sm rounded-xl bg-slate-50/50"
                        />
                      </div>
                      <div className="space-y-1">
                        <span className="text-[10px] text-slate-400 font-medium block">Tutup</span>
                        <Input
                          type="time"
                          value={outletProfile.jamTutup}
                          onChange={(e) => setOutletProfile({ ...outletProfile, jamTutup: e.target.value })}
                          aria-label="Jam Tutup Layanan"
                          className="h-10 text-xs sm:text-sm rounded-xl bg-slate-50/50"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* ITEM 4: PENGATURAN ONGKIR & RADIUS (DIKELOLA TERPUSAT) */}
                <div className="p-3.5 sm:p-4 rounded-xl border border-blue-200/80 bg-blue-50/60 space-y-2">
                  <div className="flex items-start gap-3">
                    <div className="size-8 rounded-lg bg-blue-100 text-[#0037B8] flex items-center justify-center shrink-0 mt-0.5">
                      <RiTruckLine className="size-4" />
                    </div>
                    <div className="space-y-1">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-[#0037B8]">
                        Pengaturan Ongkos Kirim (PDS) & Jangkauan
                      </h4>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        Pengaturan tarif ongkos kirim dan radius maksimal 5.0 km dikelola terpusat langsung melalui menu Operasional di <strong>Dashboard Pangkalan</strong>.
                      </p>
                      <div className="pt-1">
                        <Link
                          href="/dashboard/outlet"
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0037B8] hover:underline"
                        >
                          Buka Dashboard Pangkalan untuk Mengatur Jangkauan & Ongkir &rarr;
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>

                {/* ITEM 5: REKENING BANK PEMBAYARAN PANGKALAN */}
                <div className="p-3.5 sm:p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      Rekening Bank Pembayaran (Opsional)
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Kosongkan jika pangkalan hanya menerima <strong>Bayar Tunai di Tempat (COD)</strong>. Jika diisi, pembeli dapat memilih opsi transfer bank dengan mengunggah bukti pembayaran.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="ot_bank" className="text-xs">Nama Bank</Label>
                      <Input
                        id="ot_bank"
                        value={outletProfile.namaBank}
                        onChange={(e) => setOutletProfile({ ...outletProfile, namaBank: e.target.value })}
                        placeholder="BCA / Mandiri / BRI"
                        className="bg-white h-10 text-xs sm:text-sm rounded-xl"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="ot_norek" className="text-xs">Nomor Rekening</Label>
                      <Input
                        id="ot_norek"
                        value={outletProfile.nomorRekening}
                        onChange={(e) => setOutletProfile({ ...outletProfile, nomorRekening: e.target.value })}
                        placeholder="Contoh: 1234567890"
                        className="bg-white h-10 text-xs sm:text-sm rounded-xl"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="ot_an" className="text-xs">Atas Nama (A/N)</Label>
                      <Input
                        id="ot_an"
                        value={outletProfile.atasNamaRekening}
                        onChange={(e) => setOutletProfile({ ...outletProfile, atasNamaRekening: e.target.value })}
                        placeholder="Nama Pemilik Rekening"
                        className="bg-white h-10 text-xs sm:text-sm rounded-xl"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3.5 bg-blue-50/60 rounded-xl border border-blue-100">
                  <input
                    type="checkbox"
                    id="ot_pds"
                    checked={outletProfile.layananPds}
                    onChange={(e) => setOutletProfile({ ...outletProfile, layananPds: e.target.checked })}
                    className="w-4 h-4 rounded text-[#0037B8] focus:ring-[#0037B8]"
                  />
                  <Label htmlFor="ot_pds" className="text-xs text-slate-700 cursor-pointer">
                    <span className="font-bold text-slate-900 block">Aktifkan Layanan Pertamina Delivery Service (PDS)</span>
                    Pangkalan Anda akan muncul di peta publik pencarian konsumen untuk pemesanan pesan antar ke rumah.
                  </Label>
                </div>

                <div className="pt-2 flex justify-end">
                  <Button type="submit" disabled={saving} className="w-full sm:w-auto h-11 sm:h-10 justify-center bg-[#0037B8] hover:bg-[#00247D] text-white font-bold rounded-xl shadow-xs cursor-pointer">
                    <RiSaveLine className="w-4 h-4 mr-2" />
                    {saving ? "Menyimpan..." : "Simpan Perubahan Pangkalan"}
                  </Button>
                </div>
              </form>
            )}

            {/* CUSTOMER FORM */}
            {role === "customer" && (
              <form onSubmit={handleSaveConsumer} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
                <div>
                  <h3 className="text-base font-bold text-slate-900">Biodata Akun Konsumen</h3>
                  <p className="text-xs text-slate-500">Informasi personal untuk notifikasi status pengiriman tabung gas.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="cs_nama">Nama Lengkap</Label>
                    <Input
                      id="cs_nama"
                      value={consumerProfile.nama}
                      onChange={(e) => setConsumerProfile({ ...consumerProfile, nama: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="cs_telp">Nomor WhatsApp Aktif</Label>
                    <PhoneInput
                      id="cs_telp"
                      defaultCountry="ID"
                      value={consumerProfile.telepon}
                      onChange={(val) => setConsumerProfile({ ...consumerProfile, telepon: val })}
                      placeholder="812 3456 7890"
                    />
                  </div>
                  <div className="space-y-1.5 md:col-span-2">
                    <Label htmlFor="cs_email">Alamat Email</Label>
                    <Input
                      id="cs_email"
                      type="email"
                      value={consumerProfile.email}
                      onChange={(e) => setConsumerProfile({ ...consumerProfile, email: e.target.value })}
                    />
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <Button type="submit" disabled={saving} className="bg-[#0037B8] hover:bg-[#00247D] text-white">
                    <RiSaveLine className="w-4 h-4 mr-2" />
                    {saving ? "Menyimpan..." : "Simpan Biodata Konsumen"}
                  </Button>
                </div>
              </form>
            )}
          </div>

          {/* Quick Info Sidebar Card */}
          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Status Akun & Hak Akses
              </h4>
              {role === "outlet" && activeOutlet?.status_outlet === "Pending_Approval" ? (
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center text-xl shrink-0 font-bold border border-amber-200">
                    <RiTimeLine />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-900">Menunggu Verifikasi Agen</div>
                    <div className="text-xs text-amber-600 font-medium">Status: Menunggu Persetujuan</div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center text-xl shrink-0 font-bold border border-emerald-200">
                    <RiShieldCheckLine />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-900">Akun Terverifikasi</div>
                    <div className="text-xs text-slate-500">Status Sistem: Aktif 100%</div>
                  </div>
                </div>
              )}

              <div className="border-t border-slate-100 pt-3 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2 py-1 text-slate-500">
                  <span className="shrink-0">ID Akun</span>
                  <span className="font-mono font-medium text-slate-800 truncate max-w-[150px] sm:max-w-[180px] text-right" title={currentUser?.id}>
                    {currentUser?.id || "-"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 py-1 text-slate-500">
                  <span className="shrink-0">Role Sistem</span>
                  <span className="font-medium text-slate-800 text-right">{roleTitle}</span>
                </div>
                <div className="flex justify-between py-1 text-slate-500">
                  <span>Sinkronisasi Data</span>
                  <span className="text-emerald-600 font-medium flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block animate-pulse"></span>
                    Realtime Supabase
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-blue-100 bg-blue-50/50 p-4 text-xs text-slate-600 space-y-2">
              <div className="font-bold text-[#0037B8] flex items-center gap-1.5">
                <RiInformationLine className="w-4 h-4" />
                Ketentuan Pembaruan Data
              </div>
              <p className="leading-relaxed">
                Perubahan pada nama dan kontak akan otomatis direfleksikan pada nota digital, laporan penjualan, dan direktori pemetaan publik Pertamina Patra Niaga.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: OPERATIONAL & MAP / ADDRESSES */}
      {activeTab === "operational" && (
        <div className="space-y-6">
          {/* AGENT OPERATIONAL & PIN PICKER */}
          {role === "agen" && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
              <div>
                <h3 className="text-base font-bold text-slate-900">Titik Koordinat & Alamat Gudang Agen</h3>
                <p className="text-xs text-slate-500">
                  Tentukan titik pin peta gudang operasional untuk rute distribusi armada pangkalan binaan.
                </p>
              </div>

              <SmartAddressPinPicker
                variant="agen"
                address={agentProfile.alamat}
                onAddressChange={(val) => setAgentProfile((p) => ({ ...p, alamat: val }))}
                latitude={agentProfile.latitude}
                onLatitudeChange={(lat) => setAgentProfile((p) => ({ ...p, latitude: lat }))}
                longitude={agentProfile.longitude}
                onLongitudeChange={(lng) => setAgentProfile((p) => ({ ...p, longitude: lng }))}
                kecamatan={agentProfile.kecamatan}
                onKecamatanChange={(kec) => setAgentProfile((p) => ({ ...p, kecamatan: kec }))}
                mapHeight="360px"
              />

              <div className="pt-2 flex justify-end">
                <Button onClick={handleSaveAgent} disabled={saving} className="bg-[#0037B8] hover:bg-[#00247D] text-white">
                  <RiSaveLine className="w-4 h-4 mr-2" />
                  {saving ? "Menyimpan Titik..." : "Simpan Lokasi Gudang"}
                </Button>
              </div>
            </div>
          )}

          {/* OUTLET OPERATIONAL & PIN PICKER */}
          {role === "outlet" && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
              <div>
                <h3 className="text-base font-bold text-slate-900">Titik Lokasi & Alamat Fisik Pangkalan</h3>
                <p className="text-xs text-slate-500">
                  Titik pin peta ini akan digunakan oleh konsumen untuk mencari pangkalan terdekat dan mengestimasi rute pengantaran PDS.
                </p>
              </div>

              <SmartAddressPinPicker
                variant="outlet"
                address={outletProfile.alamat}
                onAddressChange={(val) => setOutletProfile((p) => ({ ...p, alamat: val }))}
                latitude={outletProfile.latitude}
                onLatitudeChange={(lat) => setOutletProfile((p) => ({ ...p, latitude: lat }))}
                longitude={outletProfile.longitude}
                onLongitudeChange={(lng) => setOutletProfile((p) => ({ ...p, longitude: lng }))}
                kecamatan={outletProfile.kecamatan}
                onKecamatanChange={(kec) => setOutletProfile((p) => ({ ...p, kecamatan: kec }))}
                mapHeight="360px"
              />

              <div className="pt-2 flex justify-end">
                <Button onClick={handleSaveOutlet} disabled={saving} className="bg-[#0037B8] hover:bg-[#00247D] text-white">
                  <RiSaveLine className="w-4 h-4 mr-2" />
                  {saving ? "Menyimpan Titik..." : "Simpan Lokasi Pangkalan"}
                </Button>
              </div>
            </div>
          )}

          {/* CONSUMER ADDRESS BOOK */}
          {role === "customer" && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 w-full min-w-0">
              <div className="lg:col-span-2 space-y-4 min-w-0">
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">Buku Alamat Pengiriman Tersimpan</h3>
                      <p className="text-xs text-slate-500">Pilih atau tambah alamat pengantaran tabung Bright Gas Anda.</p>
                    </div>
                    <Badge variant="outline" className="text-xs">
                      {consumerLocations.length} Alamat
                    </Badge>
                  </div>

                  {consumerLocations.length === 0 ? (
                    <div className="py-8 text-center border-2 border-dashed border-slate-200 rounded-xl">
                      <RiMapPin2Line className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                      <div className="text-sm font-semibold text-slate-700">Belum Ada Alamat Tersimpan</div>
                      <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                        Tambahkan alamat rumah atau lokasi bisnis Anda untuk memudahkan pemesanan tabung gas.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {consumerLocations.map((loc) => (
                        <div
                          key={loc.location_id}
                          className={`p-4 rounded-xl border transition flex flex-col sm:flex-row sm:items-start justify-between gap-3 ${
                            loc.is_primary
                              ? "border-[#0037B8] bg-blue-50/20 shadow-xs"
                              : "border-slate-200 hover:border-slate-300 bg-white"
                          }`}
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-bold text-slate-900">{loc.label}</span>
                              {loc.is_primary && (
                                <Badge className="bg-[#0037B8] text-white text-[10px] px-2 py-0.5">
                                  Alamat Utama
                                </Badge>
                              )}
                            </div>
                            <p className="text-xs text-slate-600 leading-relaxed">{loc.address}</p>
                            <div className="flex items-center gap-3 text-[11px] text-slate-400 pt-1">
                              <span>Kecamatan: {loc.kecamatan || "Coblong"}</span>
                              <span>• Kota: {loc.kota_kabupaten || "Kota Bandung"}</span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0 pt-2 sm:pt-0">
                            {!loc.is_primary && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleSetPrimaryLocation(loc.location_id)}
                                className="text-xs h-8 text-slate-600 hover:text-[#0037B8]"
                              >
                                Set Utama
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleDeleteLocation(loc.location_id)}
                              className="text-xs h-8 text-rose-500 hover:text-rose-700 hover:bg-rose-50"
                            >
                              <RiDeleteBinLine className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Add Address Form */}
              <div className="space-y-4">
                <form onSubmit={handleAddConsumerLocation} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">Tambah Alamat Baru</h4>
                    <p className="text-xs text-slate-500">Tersimpan di akun Anda untuk pemesanan berikutnya.</p>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="loc_lbl" className="text-xs">Label Alamat</Label>
                    <Input
                      id="loc_lbl"
                      value={newLocationLabel}
                      onChange={(e) => setNewLocationLabel(e.target.value)}
                      placeholder="Rumah / Kantor / Kost / Warung"
                      className="text-xs"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="loc_addr" className="text-xs">Alamat Lengkap</Label>
                    <Textarea
                      id="loc_addr"
                      rows={3}
                      value={newLocationAddress}
                      onChange={(e) => setNewLocationAddress(e.target.value)}
                      placeholder="Nama jalan, nomor rumah, RT/RW, kelurahan"
                      className="text-xs"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="loc_kec" className="text-xs">Kecamatan</Label>
                    <Input
                      id="loc_kec"
                      value={newLocationKec}
                      onChange={(e) => setNewLocationKec(e.target.value)}
                      placeholder="Coblong, Sukasari, dll."
                      className="text-xs"
                    />
                  </div>

                  <Button type="submit" className="w-full bg-[#0037B8] hover:bg-[#00247D] text-white text-xs">
                    <RiAddLine className="w-4 h-4 mr-1.5" />
                    Simpan Alamat Ini
                  </Button>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: ACCOUNT SECURITY & PASSWORD */}
      {activeTab === "security" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 w-full min-w-0">
          {isGoogleUser ? (
            <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4 min-w-0">
              <div className="flex items-center gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 border border-slate-200 text-slate-800">
                  <RiGoogleFill className="w-5 h-5 text-red-500" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Akun Terhubung dengan Google
                  </h3>
                  <p className="text-xs text-slate-500">
                    Autentikasi Single Sign-On (SSO) aktif
                  </p>
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4 text-xs text-slate-600 leading-relaxed space-y-2">
                <p>
                  Akun Anda masuk menggunakan autentikasi akun Google. Pengelolaan kata sandi, pemulihan akun, dan verifikasi keamanan dikelola langsung melalui akun Google Anda.
                </p>
                <p className="text-slate-500">
                  Anda tidak memerlukan pengaturan atau pembaruan kata sandi manual pada portal ini.
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleUpdatePassword} className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-sm space-y-5 min-w-0">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <RiKeyLine className="w-5 h-5 text-[#0037B8]" />
                  Perbarui Kata Sandi Akun
                </h3>
                <p className="text-xs text-slate-500">
                  Gunakan kombinasi minimal 6 karakter dengan huruf dan angka untuk keamanan maksimal.
                </p>
              </div>

              <div className="space-y-4 max-w-md">
                <div className="space-y-1.5">
                  <Label htmlFor="curr_pass">Kata Sandi Saat Ini</Label>
                  <Input
                    id="curr_pass"
                    type="password"
                    value={passwordState.currentPassword}
                    onChange={(e) => setPasswordState({ ...passwordState, currentPassword: e.target.value })}
                    placeholder="••••••••"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="new_pass">Kata Sandi Baru</Label>
                  <Input
                    id="new_pass"
                    type="password"
                    value={passwordState.newPassword}
                    onChange={(e) => setPasswordState({ ...passwordState, newPassword: e.target.value })}
                    placeholder="Minimal 6 karakter"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="conf_pass">Konfirmasi Kata Sandi Baru</Label>
                  <Input
                    id="conf_pass"
                    type="password"
                    value={passwordState.confirmPassword}
                    onChange={(e) => setPasswordState({ ...passwordState, confirmPassword: e.target.value })}
                    placeholder="Ulangi kata sandi baru"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-start">
                <Button type="submit" disabled={updatingPassword} className="bg-[#0037B8] hover:bg-[#00247D] text-white">
                  <RiLockPasswordLine className="w-4 h-4 mr-2" />
                  {updatingPassword ? "Menyimpan Sandi..." : "Perbarui Kata Sandi"}
                </Button>
              </div>
            </form>
          )}

          {/* Security Best Practices */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Tips Keamanan
            </h4>
            <ul className="text-xs text-slate-600 space-y-2.5">
              {isGoogleUser ? (
                <>
                  <li className="flex items-start gap-2">
                    <span className="text-emerald-500 font-bold shrink-0">✓</span>
                    Keamanan akun dilindungi oleh sistem proteksi dan Verifikasi 2 Langkah Google.
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-emerald-500 font-bold shrink-0">✓</span>
                    Pastikan perangkat dan akun Google Anda tetap aman dari akses pihak lain.
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-emerald-500 font-bold shrink-0">✓</span>
                    Selalu tutup sesi (logout) jika mengakses portal dari komputer bersama di kantor agen.
                  </li>
                </>
              ) : (
                <>
                  <li className="flex items-start gap-2">
                    <span className="text-emerald-500 font-bold shrink-0">✓</span>
                    Jangan membagikan kata sandi login kepada pihak lain di luar penanggung jawab pangkalan/agen.
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-emerald-500 font-bold shrink-0">✓</span>
                    Ganti kata sandi secara berkala setiap 90 hari untuk integritas audit kepatuhan Pertamina.
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-emerald-500 font-bold shrink-0">✓</span>
                    Pastikan sesi ditutup (logout) jika mengakses melalui komputer bersama di kantor agen.
                  </li>
                </>
              )}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
