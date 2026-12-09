"use client";

import React, { useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  RiHome4Line,
  RiArrowRightSLine,
  RiUser3Line,
  RiMapPin2Line,
  RiInformationLine,
  RiFileTextLine,
  RiShieldCheckLine,
  RiLogoutBoxRLine,
  RiArrowDownSLine,
  RiArrowUpSLine,
  RiCheckLine,
  RiAddLine,
  RiEditLine,
  RiDeleteBinLine,
  RiPhoneLine,
  RiMailLine,
  RiMapPinRangeLine,
  RiQuestionLine,
  RiShieldUserLine,
  RiTruckLine,
  RiNotification3Line,
  RiShoppingBag3Line,
  RiRefreshLine,
  RiCrosshair2Line,
} from "react-icons/ri";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PhoneInput } from "@/components/ui/phone-input";
import { toast } from "@/components/ui/toast";
import { LocationPickerMap } from "@/components/map/LocationPickerMap";
import { reverseGeocodeCoordinates } from "@/lib/geocodingService";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { supabase } from "@/lib/supabaseClient";
import {
  getConsumerLocations,
  fetchConsumerLocationsFromDb,
  saveConsumerLocation,
  saveConsumerLocationToDb,
  deleteConsumerLocation,
  deleteConsumerLocationFromDb,
  setPrimaryConsumerLocation,
  setPrimaryConsumerLocationInDb,
  updateUserAccountInDb,
  fetchConsumerOrdersForCustomer,
} from "@/lib/supabaseService";
import type { ConsumerLocationItem, ConsumerOrder } from "@/types";

export type CustomerTab =
  | "info-akun"
  | "riwayat-pesanan"
  | "pengaturan-alamat"
  | "bantuan"
  | "syarat-ketentuan"
  | "kebijakan-privasi";

interface CustomerPortalProps {
  initialTab?: CustomerTab;
  userId?: string;
  userEmail?: string;
  userName?: string;
  userPhone?: string;
  onOpenNotifications?: () => void;
}

const FAQ_ITEMS = [
  {
    id: "faq-1",
    question: "Apa itu PDS ?",
    answer:
      "Pertamina Delivery Service adalah layanan pesan antar resmi dari PT Pertamina Patra Niaga yang melayani pemesanan produk LPG Non-Subsidi (Bright Gas 5,5 Kg, 12 Kg, Canister 220 gr, dan Elpiji 50 Kg) langsung ke alamat rumah, kantor, atau tempat usaha Anda melalui kurir pangkalan resmi terdekat.",
  },
  {
    id: "faq-2",
    question: "Bagaimana jika belum punya akun PDS?",
    answer:
      "Anda dapat mendaftar akun Konsumen secara mudah melalui menu Daftar di portal ini atau langsung menggunakan akun MyPertamina yang sudah terdaftar. Cukup masukkan nama lengkap, nomor WhatsApp aktif, dan alamat pengantaran Anda.",
  },
  {
    id: "faq-3",
    question: "Bagaimana cara berbelanja di PDS?",
    answer:
      "Pilih pangkalan resmi terdekat dari alamat tujuan Anda pada etalase homepage atau halaman pencarian, periksa stok fisik tabung dan harga jual yang tersedia secara realtime, lalu klik tombol 'Tanya outlet' untuk menghubungi WhatsApp resmi Pangkalan.",
  },
  {
    id: "faq-4",
    question: "Apa yang di lakukan setelah Login?",
    answer:
      "Setelah berhasil masuk, Anda dapat melengkapi informasi akun pada menu Info Akun, mengatur alamat dan titik lokasi pengiriman di menu Pengaturan Alamat, serta menikmati kemudahan pemesanan Bright Gas ke pangkalan binaan resmi Pertamina di sekitar Anda.",
  },
  {
    id: "faq-5",
    question: "Bagaimana cara berbelanja untuk dikirimkan ke alamat lain?",
    answer:
      "Buka menu 'Pengaturan Alamat' pada portal akun Anda, klik tombol '+ Tambah Alamat Baru', isi detail alamat pengantaran tujuan (misalnya rumah orang tua atau cabang usaha), lalu pilih alamat tersebut saat mencari merchant pangkalan terdekat.",
  },
  {
    id: "faq-6",
    question:
      "Apakah ketika saya memilih layanan pengantaran barang ke alamat bisa dilakukan dengan pengiriman yang terjadwal?",
    answer:
      "Ya. Layanan pengantaran PDS mendukung pengantaran langsung pada hari yang sama (same-day delivery) maupun pengantaran terjadwal. Anda dapat mendiskusikan jam pengantaran yang diinginkan langsung dengan kurir pangkalan melalui chat WhatsApp resmi pangkalan saat konfirmasi pesanan.",
  },
  {
    id: "faq-7",
    question:
      "Bagaimana jika pesanan yang dikirim toko belum di terima konsumen?",
    answer:
      "Jika pesanan belum sampai sesuai estimasi waktu yang disepakati, Anda dapat langsung memeriksa status pengantaran melalui chat WhatsApp pangkalan yang bertugas, atau menghubungi Pertamina Contact Center bebas pulsa dengan menyebutkan nama pemesan dan pangkalan tujuan.",
  },
];

export function CustomerAccountPortal({
  initialTab = "bantuan",
  userId,
  userEmail = "",
  userName = "Pelanggan Setia",
  userPhone = "",
  onOpenNotifications,
}: CustomerPortalProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<CustomerTab>(initialTab);
  const [openFaqId, setOpenFaqId] = useState<string | null>("faq-1");

  // Profile Form States
  const [profileName, setProfileName] = useState(userName || "Pelanggan Setia");
  const [profileEmail, setProfileEmail] = useState(userEmail || "");
  const [profilePhone, setProfilePhone] = useState(userPhone || "");
  const [isSavedSuccess, setIsSavedSuccess] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Addresses State (ERD ConsumerLocation)
  const consumerId = userEmail || userId || "default-consumer";
  const [addresses, setAddresses] = useState<ConsumerLocationItem[]>([]);
  const [editingLocationId, setEditingLocationId] = useState<string | null>(null);
  const [addressToDelete, setAddressToDelete] = useState<ConsumerLocationItem | null>(null);

  // Address Modal States
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [addrLabel, setAddrLabel] = useState("");
  const [addrRecipient, setAddrRecipient] = useState("");
  const [addrPhone, setAddrPhone] = useState("");
  const [addrFullAddress, setAddrFullAddress] = useState("");
  const [addrSubdistrict, setAddrSubdistrict] = useState("Coblong");
  const [addrCity, setAddrCity] = useState("Kota Bandung");
  const [addrNotes, setAddrNotes] = useState("");
  const [addrLat, setAddrLat] = useState<number | null>(null);
  const [addrLng, setAddrLng] = useState<number | null>(null);
  const [locatingGps, setLocatingGps] = useState(false);

  const geocodeTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const syncAddressFromMap = React.useCallback((lat: number, lng: number) => {
    setAddrLat(lat);
    setAddrLng(lng);

    if (geocodeTimeoutRef.current) {
      clearTimeout(geocodeTimeoutRef.current);
    }

    geocodeTimeoutRef.current = setTimeout(async () => {
      try {
        const res = await reverseGeocodeCoordinates(lat, lng);
        if (res) {
          if (res.alamatLengkap || res.namaJalan) {
            setAddrFullAddress(res.alamatLengkap || res.namaJalan);
          }
          if (res.kecamatan) {
            setAddrSubdistrict(res.kecamatan);
          }
          if (res.kotaKabupaten) {
            setAddrCity(res.kotaKabupaten);
          }
        }
      } catch (err) {
        console.warn("Reverse geocode sync error:", err);
      }
    }, 450);
  }, []);

  const handlePinCurrentLocation = () => {
    if (typeof window === "undefined" || !navigator.geolocation) {
      toast.error("GPS Tidak Didukung", "Browser tidak mendukung pendeteksian lokasi GPS.");
      return;
    }
    setLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocatingGps(false);
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setAddrLat(lat);
        setAddrLng(lng);
        toast.success(
          "SmartPin Berhasil Disematkan",
          `Titik koordinat (${lat.toFixed(4)}, ${lng.toFixed(4)}) terpasang.`
        );

        reverseGeocodeCoordinates(lat, lng)
          .then((res) => {
            if (res) {
              if (res.alamatLengkap || res.namaJalan) {
                setAddrFullAddress(res.alamatLengkap || res.namaJalan);
              }
              if (res.kecamatan) {
                setAddrSubdistrict(res.kecamatan);
              }
              if (res.kotaKabupaten) {
                setAddrCity(res.kotaKabupaten);
              }
            }
          })
          .catch(() => null);
      },
      (err) => {
        setLocatingGps(false);
        toast.error("Gagal Mengambil Lokasi GPS", err.message || "Pastikan izin lokasi peramban diaktifkan.");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  // Orders State (Riwayat Pesanan)
  const [orders, setOrders] = useState<ConsumerOrder[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  const loadOrders = React.useCallback(async () => {
    setLoadingOrders(true);
    try {
      const data = await fetchConsumerOrdersForCustomer({
        userId,
        phone: profilePhone || userPhone,
        name: profileName || userName,
        email: profileEmail || userEmail,
      });
      setOrders(data);
    } catch (err) {
      console.warn("Failed fetching customer orders:", err);
    } finally {
      setLoadingOrders(false);
    }
  }, [userId, profilePhone, userPhone, profileName, userName, profileEmail, userEmail]);

  React.useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  React.useEffect(() => {
    const channel = supabase
      .channel("customer-portal-orders")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "consumer_orders" },
        () => {
          loadOrders();
        }
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [loadOrders]);

  // Keep state in sync with incoming props / auth session
  React.useEffect(() => {
    if (userName && userName !== "Budi Santoso") setProfileName(userName);
    if (userEmail) setProfileEmail(userEmail);
    if (userPhone && userPhone !== "081223344556") setProfilePhone(userPhone);
  }, [userName, userEmail, userPhone]);

  // Fetch real-time locations from database
  React.useEffect(() => {
    let isMounted = true;
    const loadLocations = async () => {
      const initial = getConsumerLocations(consumerId);
      if (isMounted) setAddresses(initial);
      const dbLocations = await fetchConsumerLocationsFromDb(consumerId, userId);
      if (isMounted && dbLocations) {
        setAddresses(dbLocations);
      }
    };
    loadLocations();

    const handleSync = () => {
      loadLocations();
    };

    if (typeof window !== "undefined") {
      window.addEventListener("dalva_location_changed", handleSync);
    }
    return () => {
      isMounted = false;
      if (typeof window !== "undefined") {
        window.removeEventListener("dalva_location_changed", handleSync);
      }
    };
  }, [consumerId, userId]);

  const handleToggleFaq = (id: string) => {
    setOpenFaqId((prev) => (prev === id ? null : id));
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingProfile(true);
    try {
      if (userId) {
        await updateUserAccountInDb({
          id: userId,
          nama_lengkap: profileName.trim(),
          email: profileEmail.trim(),
          no_telepon: profilePhone.trim(),
          role: "Konsumen",
          is_active: true,
        });

        // Also update Supabase auth metadata if available
        await supabase.auth.updateUser({
          data: {
            nama_lengkap: profileName.trim(),
            full_name: profileName.trim(),
            phone: profilePhone.trim(),
            no_telepon: profilePhone.trim(),
          },
        }).catch(() => null);
      }
      setIsSavedSuccess(true);
      toast.success("Profil Konsumen Disimpan", "Biodata akun dan kontak WhatsApp berhasil diperbarui.");
      setTimeout(() => setIsSavedSuccess(false), 3000);
    } catch (err: any) {
      toast.error("Gagal Menyimpan Profil", err?.message || "Terjadi kesalahan sistem.");
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleOpenAddAddress = () => {
    setEditingLocationId(null);
    setAddrLabel("");
    setAddrRecipient(profileName);
    setAddrPhone(profilePhone);
    setAddrFullAddress("");
    setAddrSubdistrict("Coblong");
    setAddrCity("Kota Bandung");
    setAddrNotes("");
    setAddrLat(null);
    setAddrLng(null);
    setShowAddressModal(true);
  };

  const handleOpenEditAddress = (addr: ConsumerLocationItem) => {
    setEditingLocationId(addr.location_id);
    setAddrLabel(addr.label);
    setAddrRecipient(addr.recipient_name || profileName);
    setAddrPhone(addr.phone || profilePhone);
    setAddrFullAddress(addr.address);
    setAddrSubdistrict(addr.kecamatan || "Coblong");
    setAddrCity(addr.kota_kabupaten || "Kota Bandung");
    setAddrNotes(addr.notes || "");
    setAddrLat(addr.latitude ? Number(addr.latitude) : null);
    setAddrLng(addr.longitude ? Number(addr.longitude) : null);
    setShowAddressModal(true);
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addrLabel.trim() || !addrFullAddress.trim()) return;

    const isEdit = Boolean(editingLocationId);
    const existing = isEdit ? addresses.find((a) => a.location_id === editingLocationId) : null;
    const updated = await saveConsumerLocationToDb({
      location_id: editingLocationId || undefined,
      consumer_id: consumerId,
      user_id: userId,
      label: addrLabel.trim(),
      address: addrFullAddress.trim(),
      kecamatan: addrSubdistrict.trim() || "Coblong",
      kota_kabupaten: addrCity.trim() || "Kota Bandung",
      latitude: addrLat ?? (existing?.latitude ? Number(existing.latitude) : -6.8852),
      longitude: addrLng ?? (existing?.longitude ? Number(existing.longitude) : 107.6135),
      recipient_name: addrRecipient.trim() || profileName,
      phone: addrPhone.trim() || profilePhone,
      notes: addrNotes.trim(),
    });

    setAddresses(updated);
    setShowAddressModal(false);
    if (isEdit) {
      toast.success("Alamat Berhasil Diperbarui", `Alamat "${addrLabel}" telah diperbarui.`);
    } else {
      toast.success("Alamat Baru Ditambahkan", `Alamat label "${addrLabel}" berhasil disimpan.`);
    }
  };

  const handleSetPrimaryAddress = async (id: string) => {
    const updated = await setPrimaryConsumerLocationInDb(id, consumerId, userId);
    setAddresses(updated);
    toast.success("Alamat Utama Berhasil Diubah", "Alamat ini dijadikan tujuan default saat pesan antar.");
  };

  const handleConfirmDeleteAddress = async () => {
    if (!addressToDelete) return;
    const remaining = await deleteConsumerLocationFromDb(addressToDelete.location_id, consumerId, userId);
    setAddresses(remaining);
    toast.success("Alamat Berhasil Dihapus", `Alamat "${addressToDelete.label}" telah dihapus.`);
    setAddressToDelete(null);
  };

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      if (typeof window !== "undefined") {
        window.localStorage.removeItem("supabase.auth.token");
        window.localStorage.removeItem("dalva_user_session");
      }
    } catch {}
    router.push("/");
  };

  const navItems = [
    {
      id: "info-akun" as const,
      label: "Info Akun",
      icon: RiUser3Line,
      isAction: false,
    },
    {
      id: "riwayat-pesanan" as const,
      label: "Riwayat Pesanan",
      icon: RiShoppingBag3Line,
      isAction: false,
    },
    {
      id: "pengaturan-alamat" as const,
      label: "Pengaturan Alamat",
      icon: RiMapPin2Line,
      isAction: false,
    },
    ...(onOpenNotifications
      ? [
          {
            id: "notifikasi" as const,
            label: "Kotak Notifikasi",
            icon: RiNotification3Line,
            isAction: true,
          },
        ]
      : []),
    {
      id: "bantuan" as const,
      label: "Bantuan",
      icon: RiInformationLine,
      isAction: false,
    },
    {
      id: "syarat-ketentuan" as const,
      label: "Syarat Ketentuan",
      icon: RiFileTextLine,
      isAction: false,
    },
    {
      id: "kebijakan-privasi" as const,
      label: "Kebijakan Privasi",
      icon: RiShieldCheckLine,
      isAction: false,
    },
  ];

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* 1. BREADCRUMB NAVIGATION (Persis pds.mypertamina.id) */}
      <nav className="flex items-center gap-2 text-xs text-slate-500 mb-6">
        <Link
          href="/"
          className="flex items-center gap-1 hover:text-primary transition"
          aria-label="Kembali ke Beranda"
        >
          <RiHome4Line className="size-4 text-slate-400" />
        </Link>
        <RiArrowRightSLine className="size-3.5 text-slate-300" />
        <span className="font-semibold text-slate-700 capitalize">
          {activeTab === "info-akun" && "Info Akun"}
          {activeTab === "riwayat-pesanan" && "Riwayat Pesanan"}
          {activeTab === "pengaturan-alamat" && "Pengaturan Alamat"}
          {activeTab === "bantuan" && "Bantuan"}
          {activeTab === "syarat-ketentuan" && "Syarat Ketentuan"}
          {activeTab === "kebijakan-privasi" && "Kebijakan Privasi"}
        </span>
      </nav>

      {/* 2. MAIN LAYOUT: LEFT SIDEBAR & RIGHT CONTENT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT SIDEBAR MENU CARD */}
        <aside className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
          <div className="p-3 sm:p-4 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.isAction && onOpenNotifications) {
                      onOpenNotifications();
                    } else {
                      setActiveTab(item.id as CustomerTab);
                    }
                  }}
                  className={`w-full flex items-center justify-between p-3.5 rounded-xl text-xs sm:text-sm font-bold transition-all text-left cursor-pointer ${
                    isActive
                      ? "bg-blue-50/70 text-primary border border-blue-100/80 shadow-2xs"
                      : "text-slate-700 hover:bg-slate-50 hover:text-slate-900 border border-transparent"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Icon
                      className={`size-4.5 shrink-0 ${
                        isActive ? "text-primary" : "text-slate-500"
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </div>
                  <RiArrowRightSLine
                    className={`size-4 shrink-0 transition-transform ${
                      isActive ? "text-primary translate-x-0.5" : "text-slate-400"
                    }`}
                  />
                </button>
              );
            })}

            {/* Logout Row in Red */}
            <div className="pt-2 mt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center justify-between p-3.5 rounded-xl text-xs sm:text-sm font-bold text-[#D92D20] hover:bg-red-50/60 transition-all text-left cursor-pointer border border-transparent"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <RiLogoutBoxRLine className="size-4.5 shrink-0 text-[#D92D20]" />
                  <span>Logout</span>
                </div>
                <RiArrowRightSLine className="size-4 text-red-400 shrink-0" />
              </button>
            </div>
          </div>
        </aside>

        {/* RIGHT CONTENT CARD */}
        <section className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-5 sm:p-8">
          {/* TAB 1: BANTUAN (PERSIS 1:1 SCREENSHOT PDS) */}
          {activeTab === "bantuan" && (
            <div className="space-y-6">
              <div>
                <h1 className="text-xl sm:text-2xl font-black text-[#111827] tracking-tight">
                  Bantuan
                </h1>
                <p className="text-xs sm:text-sm font-bold text-slate-700 mt-3">
                  Pertanyaan yang sering dicari
                </p>
              </div>

              {/* Accordion List */}
              <div className="space-y-3">
                {FAQ_ITEMS.map((faq) => {
                  const isOpen = openFaqId === faq.id;
                  return (
                    <div
                      key={faq.id}
                      className="border border-slate-200/90 rounded-2xl overflow-hidden transition-all bg-white hover:border-slate-300"
                    >
                      <button
                        type="button"
                        onClick={() => handleToggleFaq(faq.id)}
                        className="w-full flex items-center justify-between p-4 sm:p-5 text-left text-xs sm:text-sm font-bold text-slate-800 hover:text-primary transition gap-3 cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="size-6 rounded-full bg-slate-100 flex items-center justify-center shrink-0 text-slate-500 font-bold text-xs">
                            ?
                          </div>
                          <span className="leading-snug">{faq.question}</span>
                        </div>
                        {isOpen ? (
                          <RiArrowUpSLine className="size-4.5 text-slate-400 shrink-0" />
                        ) : (
                          <RiArrowDownSLine className="size-4.5 text-slate-400 shrink-0" />
                        )}
                      </button>

                      {isOpen && (
                        <div className="px-5 pb-5 pt-1 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100 bg-slate-50/50">
                          <p>{faq.answer}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Bottom Support Banner */}
              <div className="mt-8 p-4 rounded-xl bg-blue-50/60 border border-blue-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="size-10 rounded-full bg-blue-100 text-primary flex items-center justify-center shrink-0">
                    <RiPhoneLine className="size-5" />
                  </div>
                  <div>
                    <h4 className="text-xs sm:text-sm font-bold text-slate-900">
                      Butuh Bantuan Lebih Lanjut?
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Hubungi pangkalan resmi terdekat.
                    </p>
                  </div>
                </div>
                {/* <a
                  href="tel:135"
                  className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-[#0037B8] text-white text-xs font-bold hover:bg-[#002D9C] transition shrink-0"
                >
                  Panggil 135
                </a> */}
              </div>
            </div>
          )}

          {/* TAB: RIWAYAT PESANAN */}
          {activeTab === "riwayat-pesanan" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <h1 className="text-xl sm:text-2xl font-black text-[#111827] tracking-tight">
                    Riwayat Pesanan
                  </h1>
                  <p className="text-xs text-slate-500 mt-1">
                    Pantau status pengantaran dan arsip pemesanan Bright Gas Anda.
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={loadOrders}
                  disabled={loadingOrders}
                  className="rounded-xl text-xs font-bold gap-1.5 h-9 text-slate-600 hover:text-slate-900 border-slate-200"
                >
                  <RiRefreshLine className={`size-3.5 ${loadingOrders ? "animate-spin text-primary" : ""}`} />
                  <span className="hidden sm:inline">Segarkan</span>
                </Button>
              </div>

              {loadingOrders && orders.length === 0 ? (
                <div className="p-12 text-center text-xs font-medium text-slate-400 animate-pulse">
                  Memuat riwayat pesanan...
                </div>
              ) : orders.length === 0 ? (
                <div className="p-8 sm:p-12 text-center rounded-2xl bg-slate-50 border border-dashed border-slate-200 space-y-3">
                  <div className="size-14 rounded-full bg-blue-50 text-[#0037B8] flex items-center justify-center mx-auto">
                    <RiShoppingBag3Line className="size-7" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800 text-sm sm:text-base">Belum Ada Pesanan</h3>
                    <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                      Anda belum memiliki riwayat pemesanan LPG Non-Subsidi. Pesan Bright Gas ke pangkalan resmi sekarang!
                    </p>
                  </div>
                  <div className="pt-1">
                    <Link href="/search">
                      <Button size="sm" className="bg-[#0037B8] hover:bg-[#00247D] text-white text-xs font-bold rounded-xl h-9 px-5">
                        Pesan Bright Gas
                      </Button>
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="space-y-3.5">
                  {orders.map((ord) => {
                    const isPending = ord.status === "Inquiry";
                    const isFinished = ord.status === "Selesai";
                    const isCancelled = ord.status === "Dibatalkan";

                    return (
                      <div
                        key={ord.id}
                        className="p-4 sm:p-5 rounded-2xl border border-slate-200/90 bg-white hover:border-slate-300 transition-all shadow-2xs space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                          <div className="flex items-center gap-2 text-xs">
                            <span className="font-mono text-slate-500 text-[11px]">
                              {new Date(ord.created_at).toLocaleString("id-ID", {
                                dateStyle: "medium",
                                timeStyle: "short",
                              })}
                            </span>
                            <span className="text-slate-300">•</span>
                            <span className="font-bold text-slate-700">
                              {ord.nama_outlet || "Pangkalan Bright Gas"}
                            </span>
                          </div>
                          <div>
                            {isFinished ? (
                              <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[11px] font-bold">
                                Selesai
                              </Badge>
                            ) : isCancelled ? (
                              <Badge className="bg-rose-50 text-rose-700 border-rose-200 text-[11px] font-bold">
                                Dibatalkan
                              </Badge>
                            ) : (
                              <Badge className="bg-amber-50 text-amber-700 border-amber-200 text-[11px] font-bold">
                                Sedang Diproses Kurir
                              </Badge>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div>
                            <div className="font-extrabold text-sm sm:text-base text-slate-900">
                              {ord.nama_produk}
                            </div>
                            <div className="text-xs text-slate-500 mt-0.5">
                              Jumlah: <span className="font-bold text-slate-700">{ord.jumlah} Tabung</span>
                              {ord.keterangan_tukar && (
                                <span className="ml-2 font-medium text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md text-[10px]">
                                  {ord.keterangan_tukar}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="text-left sm:text-right">
                            {ord.total_bayar ? (
                              <div className="font-mono font-bold text-sm text-[#0037B8]">
                                Rp {ord.total_bayar.toLocaleString("id-ID")}
                              </div>
                            ) : null}
                            <div className="text-[11px] text-slate-500 font-medium">
                              Metode: {ord.metode_pembayaran || "COD"}
                            </div>
                          </div>
                        </div>

                        {(ord.alamat_antar || ord.cleanCatatan) && (
                          <div className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-100 flex items-start gap-2">
                            <RiMapPin2Line className="size-3.5 text-slate-400 mt-0.5 shrink-0" />
                            <span className="line-clamp-2">
                              {ord.alamat_antar || ord.cleanCatatan}
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: INFO AKUN */}
          {activeTab === "info-akun" && (
            <div className="space-y-6">
              <div className="border-b border-slate-100 pb-4">
                <h1 className="text-xl sm:text-2xl font-black text-[#111827] tracking-tight">
                  Info Akun
                </h1>
                <p className="text-xs text-slate-500 mt-1">
                  Kelola data pribadi dan informasi akun Pertamina Delivery Service Anda.
                </p>
              </div>

              {/* Account Status Card */}
              <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
                <div className="flex items-center gap-3.5">
                  <div className="size-12 rounded-full bg-primary/10 text-primary flex items-center justify-center font-black text-base shrink-0">
                    {profileName.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-extrabold text-sm sm:text-base text-slate-900">
                        {profileName}
                      </h3>
                      <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] font-bold">
                        Konsumen Terverifikasi
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">{profileEmail}</p>
                  </div>
                </div>
              </div>

              {/* Profile Edit Form */}
              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="profName" className="text-xs font-bold text-slate-700">
                    Nama Lengkap
                  </Label>
                  <Input
                    id="profName"
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    required
                    className="h-10 text-xs sm:text-sm rounded-xl"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="profEmail" className="text-xs font-bold text-slate-700">
                      Alamat Email
                    </Label>
                    <div className="relative">
                      <RiMailLine className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                      <Input
                        id="profEmail"
                        type="email"
                        value={profileEmail}
                        disabled
                        className="pl-10 h-10 text-xs sm:text-sm rounded-xl bg-slate-50 text-slate-500 cursor-not-allowed"
                      />
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Email akun autentikasi Supabase (terkunci demi keamanan login).
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="profPhone" className="text-xs font-bold text-slate-700">
                      Nomor WhatsApp / Handphone
                    </Label>
                    <PhoneInput
                      id="profPhone"
                      defaultCountry="ID"
                      value={profilePhone}
                      onChange={(val) => setProfilePhone(val)}
                      placeholder="812 3456 7890"
                    />
                    <p className="text-[11px] text-slate-400">
                      Digunakan oleh pangkalan resmi untuk konfirmasi pengantaran tabung.
                    </p>
                  </div>
                </div>

                {isSavedSuccess && (
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 flex items-center gap-2">
                    <RiCheckLine className="size-4 text-emerald-600" />
                    <span>Perubahan profil berhasil disimpan dan disinkronkan ke database!</span>
                  </div>
                )}

                <div className="pt-3">
                  <Button
                    type="submit"
                    disabled={isSavingProfile}
                    className="h-10 px-6 rounded-xl text-xs font-bold bg-[#0037B8] hover:bg-[#002D9C] text-white shadow-xs cursor-pointer disabled:opacity-50"
                  >
                    {isSavingProfile ? "Menyimpan..." : "Simpan Perubahan"}
                  </Button>
                </div>
              </form>
            </div>
          )}

          {/* TAB 3: PENGATURAN ALAMAT */}
          {activeTab === "pengaturan-alamat" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between flex-wrap gap-2 border-b border-slate-100 pb-4">
                <div>
                  <h1 className="text-xl sm:text-2xl font-black text-[#111827] tracking-tight">
                    Pengaturan Alamat
                  </h1>
                  <p className="text-xs text-slate-500 mt-1">
                    Kelola daftar alamat tujuan pengantaran Bright Gas Anda di wilayah Bandung Raya.
                  </p>
                </div>

                <Button
                  type="button"
                  onClick={handleOpenAddAddress}
                  className="rounded-xl h-9 px-4 text-xs font-bold bg-primary hover:bg-primary/90 text-primary-foreground gap-1.5 shadow-2xs cursor-pointer"
                >
                  <RiAddLine className="size-4" />
                  <span>Tambah Alamat</span>
                </Button>
              </div>

              {/* List of Addresses */}
              {addresses.length === 0 ? (
                <div className="p-8 rounded-2xl border border-dashed border-slate-300 bg-slate-50/50 flex flex-col items-center justify-center text-center space-y-3">
                  <div className="size-12 rounded-2xl bg-blue-50 text-[#0037B8] flex items-center justify-center">
                    <RiMapPinRangeLine className="size-6" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-extrabold text-sm text-slate-800">
                      Belum Ada Alamat Pengantaran
                    </h3>
                    <p className="text-xs text-slate-500 max-w-sm">
                      Daftarkan alamat rumah atau tempat usaha Anda untuk mulai memesan Bright Gas ke pangkalan terdekat secara realtime.
                    </p>
                  </div>
                  <Button
                    type="button"
                    onClick={handleOpenAddAddress}
                    className="h-9 px-4 rounded-xl text-xs font-bold bg-[#0037B8] hover:bg-[#002D9C] text-white shadow-2xs gap-1.5 cursor-pointer"
                  >
                    <RiAddLine className="size-4" />
                    <span>Tambah Alamat Pertama</span>
                  </Button>
                </div>
              ) : (
                <div className="space-y-3.5">
                  {addresses.map((addr) => (
                    <div
                      key={addr.location_id}
                      className={`p-4 sm:p-5 rounded-2xl border transition-all ${
                        addr.is_primary
                          ? "border-[#0037B8] bg-blue-50/20 shadow-2xs"
                          : "border-slate-200 hover:border-slate-300 bg-white"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-extrabold text-sm text-slate-900">
                              {addr.label}
                            </span>
                            {addr.is_primary && (
                              <Badge className="bg-primary/10 text-primary border-primary/20 text-[10px] font-bold">
                                Alamat Utama
                              </Badge>
                            )}
                          </div>

                          <div className="text-xs font-semibold text-slate-700">
                            {addr.recipient_name || profileName} ({addr.phone || profilePhone})
                          </div>

                          <p className="text-xs text-slate-600 leading-relaxed max-w-xl">
                            {addr.address}{addr.kecamatan ? `, Kec. ${addr.kecamatan}` : ""}{addr.kota_kabupaten ? `, ${addr.kota_kabupaten}` : ""}
                          </p>

                          {addr.notes && (
                            <p className="text-[11px] text-slate-400 italic">
                              Catatan: {addr.notes}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {!addr.is_primary && (
                            <button
                              type="button"
                              onClick={() => handleSetPrimaryAddress(addr.location_id)}
                              className="text-xs font-bold text-primary hover:underline cursor-pointer"
                            >
                              Jadikan Utama
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleOpenEditAddress(addr)}
                            className="size-8 rounded-lg text-slate-400 hover:text-[#0037B8] hover:bg-blue-50 flex items-center justify-center transition cursor-pointer"
                            aria-label="Ubah alamat"
                            title="Ubah Alamat"
                          >
                            <RiEditLine className="size-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setAddressToDelete(addr)}
                            className="size-8 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 flex items-center justify-center transition cursor-pointer"
                            aria-label="Hapus alamat"
                            title="Hapus Alamat"
                          >
                            <RiDeleteBinLine className="size-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Add / Edit Address Modal Form */}
              {showAddressModal && (
                <div className="p-3.5 sm:p-5 rounded-xl sm:rounded-2xl border border-primary/30 bg-blue-50/30 space-y-4">
                  <div className="flex items-center justify-between border-b border-blue-100 pb-2">
                    <h3 className="font-bold text-xs sm:text-sm text-slate-900">
                      {editingLocationId ? "Form Ubah Alamat Pengiriman" : "Form Tambah Alamat Pengiriman"}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setShowAddressModal(false)}
                      className="text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
                    >
                      Batal
                    </button>
                  </div>

                  <form onSubmit={handleSaveAddress} className="space-y-3.5">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
                      <div className="space-y-1">
                        <Label className="text-xs font-bold text-slate-700">
                          Label Alamat
                        </Label>
                        <Input
                          value={addrLabel}
                          onChange={(e) => setAddrLabel(e.target.value)}
                          placeholder="Rumah, Kantor..."
                          required
                          className="h-9 text-xs rounded-xl bg-white"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs font-bold text-slate-700">
                          Kecamatan
                        </Label>
                        <Input
                          value={addrSubdistrict}
                          onChange={(e) => setAddrSubdistrict(e.target.value)}
                          placeholder="Cidahu / Coblong"
                          required
                          className="h-9 text-xs rounded-xl bg-white"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs font-bold text-slate-700">
                          Kota / Kabupaten
                        </Label>
                        <Input
                          value={addrCity}
                          onChange={(e) => setAddrCity(e.target.value)}
                          placeholder="Kuningan / Bandung"
                          required
                          className="h-9 text-xs rounded-xl bg-white"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                      <div className="space-y-1">
                        <Label className="text-xs font-bold text-slate-700">
                          Nama Penerima
                        </Label>
                        <Input
                          value={addrRecipient}
                          onChange={(e) => setAddrRecipient(e.target.value)}
                          placeholder="Nama Penerima"
                          className="h-9 text-xs rounded-xl bg-white"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs font-bold text-slate-700">
                          No. Handphone Penerima
                        </Label>
                        <PhoneInput
                          defaultCountry="ID"
                          value={addrPhone}
                          onChange={(val) => setAddrPhone(val)}
                          placeholder="812 3456 7890"
                        />
                      </div>
                    </div>

                    {/* Interactive Map & SmartPin Section */}
                    <div className="space-y-2">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 p-2.5 rounded-xl border border-blue-200 bg-white/90">
                        <div className="flex items-center gap-2 min-w-0">
                          <RiCrosshair2Line className="size-4 text-[#0037B8] shrink-0" />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-800">SmartPin Lokasi Pengantaran</p>
                            <p className="text-[11px] text-slate-500 font-mono truncate">
                              {addrLat && addrLng
                                ? `Titik: ${addrLat.toFixed(5)}, ${addrLng.toFixed(5)}`
                                : "Belum ditentukan (gunakan peta atau klik GPS)"}
                            </p>
                          </div>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={handlePinCurrentLocation}
                          disabled={locatingGps}
                          className="h-8 text-xs font-bold rounded-xl border-blue-300 text-[#0037B8] hover:bg-blue-50 bg-white shrink-0 w-full sm:w-auto"
                        >
                          {locatingGps ? "Mencari GPS..." : addrLat ? "Perbarui via GPS" : "Ambil GPS Saya"}
                        </Button>
                      </div>

                      {/* Leaflet Dynamic Interactive Map */}
                      <div className="w-full rounded-xl overflow-hidden shadow-2xs relative">
                        <LocationPickerMap
                          latitude={addrLat ?? -6.9175}
                          longitude={addrLng ?? 107.6191}
                          onLocationSelect={syncAddressFromMap}
                          height="240px"
                          zoom={addrLat ? 16 : 13}
                          variant="consumer"
                          tooltipText="Geser atau sentuh peta untuk memposisikan pin tepat di lokasi rumah Anda"
                        />
                      </div>
                      <p className="text-[11px] text-slate-500">
                        💡 Geser dan arahkan pin peta tepat ke atap rumah / gerbang penerima untuk mempermudah kurir PDS.
                      </p>
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs font-bold text-slate-700">
                        Alamat Lengkap (Jalan, No. Rumah, RT/RW, Patokan)
                      </Label>
                      <Input
                        value={addrFullAddress}
                        onChange={(e) => setAddrFullAddress(e.target.value)}
                        placeholder="Jl. Ciumbuleuit No. 10..."
                        required
                        className="h-9 text-xs rounded-xl bg-white"
                      />
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs font-bold text-slate-700">
                        Catatan Kurir (Opsional)
                      </Label>
                      <Input
                        value={addrNotes}
                        onChange={(e) => setAddrNotes(e.target.value)}
                        placeholder="Pagar putih, titip satpam"
                        className="h-9 text-xs rounded-xl bg-white"
                      />
                    </div>

                    <div className="pt-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setShowAddressModal(false)}
                        className="h-10 sm:h-9 px-4 rounded-xl text-xs w-full sm:w-auto"
                      >
                        Batal
                      </Button>
                      <Button
                        type="submit"
                        className="h-10 sm:h-9 px-5 rounded-xl text-xs font-bold bg-[#0037B8] hover:bg-[#002D9C] text-white w-full sm:w-auto"
                      >
                        {editingLocationId ? "Simpan Perubahan" : "Simpan Alamat"}
                      </Button>
                    </div>
                  </form>
                </div>
              )}

              {/* Confirm Delete Address AlertDialog */}
              <AlertDialog open={Boolean(addressToDelete)} onOpenChange={(open) => !open && setAddressToDelete(null)}>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Hapus Alamat Pengiriman</AlertDialogTitle>
                    <AlertDialogDescription>
                      Apakah Anda yakin ingin menghapus alamat &quot;{addressToDelete?.label}&quot; ({addressToDelete?.address})? Tindakan ini tidak dapat dibatalkan.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel onClick={() => setAddressToDelete(null)}>Batal</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={handleConfirmDeleteAddress}
                      className="bg-red-600 hover:bg-red-700 text-white"
                    >
                      Ya, Hapus Alamat
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          )}

          {/* TAB 4: SYARAT KETENTUAN */}
          {activeTab === "syarat-ketentuan" && (
            <div className="space-y-6">
              <div className="border-b border-slate-100 pb-4">
                <h1 className="text-xl sm:text-2xl font-black text-[#111827] tracking-tight">
                  Syarat & Ketentuan Layanan
                </h1>
                <p className="text-xs text-slate-500 mt-1">
                  Ketentuan resmi pemesanan dan distribusi LPG Non-Subsidi Pertamina Delivery Service.
                </p>
              </div>

              <div className="space-y-4 text-xs sm:text-sm text-slate-700 leading-relaxed">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                  <h3 className="font-extrabold text-slate-900">1. Ketentuan Umum Pemesanan</h3>
                  <p>
                    Layanan Pertamina Delivery Service disediakan oleh PT Pertamina Patra Niaga melalui kemitraan agen dan pangkalan resmi terdaftar di Sales Area Retail Bandung. Seluruh pesanan Bright Gas yang masuk diverifikasi keaslian tabung dan segel resminya.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                  <h3 className="font-extrabold text-slate-900">2. Standar Keamanan & Segel DSVS</h3>
                  <p>
                    Semua tabung Bright Gas 5,5 Kg dan 12 Kg dilengkapi dengan katup pengaman ganda (Double Spindle Valve System) serta segel barcode hologram resmi. Konsumen berhak menolak tabung apabila segel hologram rusak atau tidak tersegel dengan baik.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                  <h3 className="font-extrabold text-slate-900">3. Program Trade-In (Tukar Tabung)</h3>
                  <p>
                    Konsumen dapat melakukan trade-in tabung 3 Kg (subsidi) menjadi tabung Bright Gas 5,5 Kg non-subsidi sesuai kebijakan kuota yang berlaku di pangkalan resmi binaan Pertamina.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                  <h3 className="font-extrabold text-slate-900">4. Waktu Operasional & Pengantaran</h3>
                  <p>
                    Jam operasional pengantaran pangkalan resmi umumnya berlangsung antara pukul 07.00 - 20.00 WIB. Pengantaran di luar jam operasional dapat dijadwalkan untuk hari berikutnya.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: KEBIJAKAN PRIVASI */}
          {activeTab === "kebijakan-privasi" && (
            <div className="space-y-6">
              <div className="border-b border-slate-100 pb-4">
                <h1 className="text-xl sm:text-2xl font-black text-[#111827] tracking-tight">
                  Kebijakan Privasi
                </h1>
                <p className="text-xs text-slate-500 mt-1">
                  Kebijakan pelindungan data pribadi konsumen Pertamina Delivery Service.
                </p>
              </div>

              <div className="space-y-4 text-xs sm:text-sm text-slate-700 leading-relaxed">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                  <h3 className="font-extrabold text-slate-900">1. Data yang Kami Kumpulkan</h3>
                  <p>
                    Kami mengumpulkan informasi yang Anda berikan secara sukarela seperti nama lengkap, nomor telepon/WhatsApp, alamat rumah/tempat pengantaran, dan titik koordinat untuk keperluan navigasi kurir pangkalan resmi.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                  <h3 className="font-extrabold text-slate-900">2. Penggunaan Informasi</h3>
                  <p>
                    Informasi pengantaran hanya digunakan secara eksklusif untuk memproses pengiriman tabung Bright Gas ke alamat tujuan, koordinasi status pesanan kurir, serta rekapitulasi pelaporan resmi distribusi Sales Area Retail Bandung.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                  <h3 className="font-extrabold text-slate-900">3. Keamanan Informasi Konsumen</h3>
                  <p>
                    Sistem kami menerapkan enkripsi standar industri untuk menjaga data pribadi Anda dari akses tidak sah. Kami tidak menjual atau menyewakan data pribadi konsumen kepada pihak ketiga mana pun.
                  </p>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
