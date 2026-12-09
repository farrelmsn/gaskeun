"use client";

import React, { useState, useEffect, useMemo, Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  RiGoogleFill,
  RiMailLine,
  RiLockPasswordLine,
  RiEyeLine,
  RiEyeOffLine,
  RiArrowLeftLine,
  RiShieldCheckLine,
  RiPhoneLine,
  RiCheckDoubleLine,
  RiMapPin2Line,
  RiErrorWarningLine,
  RiUser3Line,
  RiStore3Line,
  RiBuildingLine,
} from "react-icons/ri";
import { Button } from "@/components/ui/button";
import { SmartAddressPinPicker } from "@/components/map/SmartAddressPinPicker";
import { isWithinBandungRayaTerritory } from "@/lib/geocodingService";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PhoneInput } from "@/components/ui/phone-input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/lib/supabaseClient";
import {
  fetchAllRegionalAgents,
  registerPendingOutletInDb,
  createAgentInDb,
  createUserAccountInDb,
  createSystemNotification,
} from "@/lib/supabaseService";
import type { MitraAgen } from "@/types";

type RegisterRole = "outlet" | "agen" | "konsumen";

const REGION_OPTIONS = [
  "Kota Bandung",
  "Kabupaten Bandung",
  "Kota Cimahi",
  "Kabupaten Bandung Barat",
  "Kabupaten Sumedang",
  "Kabupaten Garut",
];

function matchAgentToRegion(agent: MitraAgen, selectedRegion: string): boolean {
  const kota = (agent.kota_kab || "").toLowerCase();
  const keagenan = (agent.keagenan || "").toLowerCase();
  const target = selectedRegion.toLowerCase();

  if (target.includes("bandung barat") || target.includes("cimahi")) {
    return (
      kota.includes("cimahi") ||
      kota.includes("bandung barat") ||
      keagenan.includes("bandung barat") ||
      keagenan.includes("cimahi")
    );
  }
  if (target.includes("sumedang") || target.includes("garut")) {
    return (
      kota.includes("sumedang") ||
      kota.includes("garut") ||
      keagenan.includes("sumedang") ||
      keagenan.includes("garut")
    );
  }
  if (target === "kabupaten bandung") {
    return kota.includes("kabupaten bandung") || keagenan.includes("kab. bandung");
  }
  return kota === "kota bandung";
}

function RegisterContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [registerRole, setRegisterRole] = useState<RegisterRole>("outlet");
  const [formStep, setFormStep] = useState<1 | 2>(1);
  const [isGoogleAuthed, setIsGoogleAuthed] = useState(false);
  const [isCheckingSession, setIsCheckingSession] = useState(true);

  // Form states
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Registration specific states
  const [agents, setAgents] = useState<MitraAgen[]>([]);
  const [pangkalanName, setPangkalanName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [phone, setPhone] = useState("");
  const [region, setRegion] = useState("Kota Bandung");
  const [selectedAgentId, setSelectedAgentId] = useState("");
  const [address, setAddress] = useState("");
  const [kecamatan, setKecamatan] = useState("");
  const [kelurahan, setKelurahan] = useState("");
  const [kodePos, setKodePos] = useState("");
  const [pinLat, setPinLat] = useState<string>("-6.917464");
  const [pinLng, setPinLng] = useState<string>("107.619122");
  const [sppbeInduk, setSppbeInduk] = useState("SPPBE Padalarang");
  const [regSuccess, setRegSuccess] = useState(false);

  // Handle URL query parameters & check session
  useEffect(() => {
    const viaGoogle = searchParams.get("registered_via") === "google";
    const roleParam = searchParams.get("role");

    if (roleParam === "konsumen" || roleParam === "customer") {
      setRegisterRole("konsumen");
    } else if (roleParam === "agen" || roleParam === "agent") {
      setRegisterRole("agen");
    } else {
      setRegisterRole("outlet");
    }

    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (session?.user) {
        const u = session.user;

        // Ambil profil user saat ini dari Supabase Database (Single Source of Truth)
        const { data: userProfile } = await supabase
          .from("users")
          .select("role, nama_lengkap, no_telepon")
          .eq("id", u.id)
          .maybeSingle();

        // Cek apakah agen sudah terdaftar resmi di tabel mitra
        const { data: existingMitra } = await supabase
          .from("mitra")
          .select("mitra_id, status")
          .or(`user_id.eq.${u.id},email_agen.eq.${u.email}`)
          .limit(1);

        if (existingMitra && existingMitra.length > 0) {
          router.replace("/dashboard/agen");
          return;
        }

        // Cek apakah outlet sudah terdaftar resmi di tabel outlet
        const { data: existingOutlets } = await supabase
          .from("outlet")
          .select("outlet_id, status_outlet")
          .or(`user_id.eq.${u.id},email_outlet.eq.${u.email}`)
          .limit(1);

        if (existingOutlets && existingOutlets.length > 0) {
          router.replace("/dashboard/outlet");
          return;
        }

        // Hanya arahkan ke dashboard konsumen jika memang pengguna mendaftar sebagai konsumen murni
        const currentRole = (userProfile?.role || "").toLowerCase();
        if (currentRole === "konsumen" && roleParam === "konsumen") {
          router.replace("/dashboard/konsumen");
          return;
        }

        // Jika terautentikasi (via Google atau sesi auth), isi data identitas secara otomatis
        setIsGoogleAuthed(true);
        if (u.email) setEmail(u.email);
        const name =
          u.user_metadata?.full_name ||
          u.user_metadata?.name ||
          u.user_metadata?.nama_lengkap ||
          userProfile?.nama_lengkap;
        if (name) setOwnerName(name);
        const resolvedPhone = u.user_metadata?.phone || userProfile?.no_telepon;
        if (resolvedPhone) setPhone(resolvedPhone);
      }
      setIsCheckingSession(false);
    });
  }, [searchParams, router]);

  // Load regional agents
  useEffect(() => {
    fetchAllRegionalAgents().then((list) => {
      if (list.length > 0) {
        setAgents(list);
      }
    });
  }, []);

  // Filter agents by selected region dynamically
  const filteredRegionalAgents = useMemo(() => {
    if (agents.length === 0) return [];
    const matched = agents.filter((a) => matchAgentToRegion(a, region));
    return matched.length > 0 ? matched : agents;
  }, [agents, region]);

  // Keep selectedAgentId synced when region changes
  useEffect(() => {
    if (filteredRegionalAgents.length > 0) {
      const exists = filteredRegionalAgents.some(
        (a) => String(a.mitra_id) === selectedAgentId
      );
      if (!exists) {
        setSelectedAgentId(String(filteredRegionalAgents[0].mitra_id));
      }
    }
  }, [filteredRegionalAgents, selectedAgentId]);

  const selectedAgentObj = useMemo(
    () =>
      agents.find((a) => String(a.mitra_id) === selectedAgentId) ||
      filteredRegionalAgents[0],
    [agents, filteredRegionalAgents, selectedAgentId]
  );

  const handleNextOutletStep = (e: React.MouseEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!pangkalanName.trim()) {
      setErrorMsg("Nama Outlet wajib diisi.");
      return;
    }
    if (!ownerName.trim()) {
      setErrorMsg("Nama Pemilik / PIC wajib diisi.");
      return;
    }
    if (!phone.trim()) {
      setErrorMsg("Nomor WhatsApp wajib diisi untuk koordinasi operasional.");
      return;
    }
    if (!email.trim()) {
      setErrorMsg("Alamat email wajib diisi.");
      return;
    }
    if (!isGoogleAuthed && (!password || password.length < 6)) {
      setErrorMsg("Kata Sandi minimal 6 karakter.");
      return;
    }
    if (!selectedAgentObj) {
      setErrorMsg("Pilih Agen Pembina Regional yang aktif di wilayah ini.");
      return;
    }

    setFormStep(2);
  };

  const handleNextAgentStep = (e: React.MouseEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!pangkalanName.trim()) {
      setErrorMsg("Nama Perusahaan Agen (PT / CV) wajib diisi.");
      return;
    }
    if (!ownerName.trim()) {
      setErrorMsg("Nama Penanggung Jawab / Manajer Area wajib diisi.");
      return;
    }
    if (!phone.trim()) {
      setErrorMsg("Nomor WhatsApp PIC agen wajib diisi.");
      return;
    }
    if (!email.trim()) {
      setErrorMsg("Alamat email resmi keagenan wajib diisi.");
      return;
    }
    if (!isGoogleAuthed && (!password || password.length < 6)) {
      setErrorMsg("Kata Sandi agen minimal 6 karakter.");
      return;
    }

    setFormStep(2);
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsLoading(true);

    try {
      // 1. Registrasi Akun Konsumen
      if (registerRole === "konsumen") {
        if (!ownerName.trim() || !phone.trim() || !email.trim()) {
          setErrorMsg("Mohon lengkapi Nama Lengkap, Nomor WhatsApp, dan Email.");
          setIsLoading(false);
          return;
        }

        if (!isGoogleAuthed && (!password.trim() || password.length < 6)) {
          setErrorMsg("Kata sandi minimal 6 karakter.");
          setIsLoading(false);
          return;
        }

        if (isGoogleAuthed) {
          const {
            data: { session },
          } = await supabase.auth.getSession();
          if (session?.user) {
            const { error: upsertErr } = await supabase.from("users").upsert({
              id: session.user.id,
              email: session.user.email,
              nama_lengkap: ownerName.trim(),
              no_telepon: phone.trim(),
              alamat_lengkap: address.trim() || region,
              kota_kabupaten: region,
              role: "Konsumen",
              is_active: true,
            });
            if (upsertErr) {
              setErrorMsg(upsertErr.message);
              setIsLoading(false);
              return;
            }
            router.replace("/dashboard/konsumen");
            return;
          }
        }

        const { error: signUpErr } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              nama_lengkap: ownerName.trim(),
              no_telepon: phone.trim(),
              alamat_lengkap: address.trim() || region,
              kota_kabupaten: region,
              role: "Konsumen",
            },
          },
        });

        if (signUpErr) {
          const isAlreadyExists =
            signUpErr.message.toLowerCase().includes("already registered") ||
            signUpErr.message.toLowerCase().includes("already exists") ||
            signUpErr.message.toLowerCase().includes("user already") ||
            (signUpErr as any).status === 422;

          if (isAlreadyExists) {
            const { error: signInErr } = await supabase.auth.signInWithPassword({
              email: email.trim(),
              password,
            });
            if (!signInErr) {
              router.replace("/dashboard/konsumen");
              return;
            }
            setErrorMsg(
              "Email ini sudah terdaftar sebagai akun Konsumen. Silakan masuk menggunakan kata sandi Anda melalui halaman Login."
            );
            setIsLoading(false);
            return;
          }

          setErrorMsg(signUpErr.message);
          setIsLoading(false);
          return;
        }

        setIsLoading(false);
        setRegSuccess(true);
        return;
      }

      // 2. Registrasi Mitra Agen Distributor
      if (registerRole === "agen") {
        if (!pangkalanName.trim() || !ownerName.trim() || !phone.trim() || !email.trim()) {
          setErrorMsg("Mohon lengkapi profil legal PT/CV pada Langkah 1 terlebih dahulu.");
          setFormStep(1);
          setIsLoading(false);
          return;
        }

        if (!isGoogleAuthed && (!password || password.length < 6)) {
          setErrorMsg("Kata sandi agen minimal 6 karakter.");
          setFormStep(1);
          setIsLoading(false);
          return;
        }

        if (!address.trim()) {
          setErrorMsg("Alamat depo gudang keagenan pada Langkah 2 wajib diisi.");
          setFormStep(2);
          setIsLoading(false);
          return;
        }

        const kode = `AGN-${region.slice(0, 3).toUpperCase()}-${Math.floor(
          100 + Math.random() * 899
        )}`;

        let agentUserId: string | null = null;
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (isGoogleAuthed && session?.user?.id) {
          agentUserId = session.user.id;
        } else {
          const { data: signUpData, error: signUpErr } = await supabase.auth.signUp({
            email: email.trim(),
            password,
            options: {
              data: {
                nama_lengkap: ownerName.trim(),
                no_telepon: phone.trim(),
                role: "Agent",
              },
            },
          });

          if (signUpErr) {
            const isAlreadyExists =
              signUpErr.message.toLowerCase().includes("already registered") ||
              signUpErr.message.toLowerCase().includes("already exists") ||
              signUpErr.message.toLowerCase().includes("user already") ||
              (signUpErr as any).status === 422;

            if (isAlreadyExists) {
              // Sign in to reclaim the user id and complete the registration
              const { data: signInData, error: signInErr } = await supabase.auth.signInWithPassword({
                email: email.trim(),
                password,
              });

              if (!signInErr && signInData?.user?.id) {
                agentUserId = signInData.user.id;
              } else {
                // Check if user is already an active agent in public.mitra
                const { data: existingMitra } = await supabase
                  .from("mitra")
                  .select("mitra_id, nama_agen, status")
                  .eq("email_agen", email.trim())
                  .maybeSingle();

                if (existingMitra) {
                  setErrorMsg(
                    `Email ${email.trim()} sudah terdaftar sebagai Mitra Agen (${existingMitra.nama_agen}). Silakan masuk melalui halaman login.`
                  );
                  setIsLoading(false);
                  return;
                }

                setErrorMsg(
                  "Email ini sudah terdaftar di sistem. Mohon gunakan kata sandi yang sesuai untuk menyelesaikan pendaftaran, atau masuk melalui halaman Login."
                );
                setIsLoading(false);
                return;
              }
            } else {
              setErrorMsg(signUpErr.message);
              setIsLoading(false);
              return;
            }
          } else {
            agentUserId = signUpData.user?.id || null;
          }
        }

        const safeAddress = address.trim() || `Jl. Raya Utama, ${region}`;
        const { data: createdAgent, error: agentErr } = await createAgentInDb({
          nama_agen: pangkalanName.trim(),
          kode_agen: kode,
          kota_kab: region,
          keagenan: `Agen Resmi LPG Non-Subsidi Wilayah ${region}`,
          sold_to: `SLD-${Math.floor(1000 + Math.random() * 8999)}`,
          nama_manager: ownerName.trim(),
          no_hp_manager: phone.trim(),
          email_agen: email.trim(),
          kapasitas_gudang_tabung: 1500,
          kuota_bulanan_tabung: 8000,
          sppbe_asal: sppbeInduk || "SPPBE Padalarang",
          nama_jalan: safeAddress,
          alamat_lengkap: safeAddress,
          kecamatan: kecamatan.trim() || region,
          kelurahan: kelurahan.trim() || region,
          kode_pos: kodePos.trim() || "40111",
          provinsi: "JAWA BARAT",
          latitude: parseFloat(pinLat) || -6.9175,
          longitude: parseFloat(pinLng) || 107.6191,
          status: "Baru",
          user_id: agentUserId,
        });

        if (agentErr) {
          setErrorMsg(agentErr);
          setIsLoading(false);
          return;
        }

        await createUserAccountInDb({
          id: agentUserId || undefined,
          nama_lengkap: ownerName.trim(),
          email: email.trim(),
          no_telepon: phone.trim(),
          role: "Agent",
          linked_mitra_id: createdAgent?.mitra_id,
          is_active: true,
        });

        try {
          await createSystemNotification({
            recipient_role: "Pertamina",
            sender_name: ownerName.trim(),
            sender_role: "Agent",
            category: "Keagenan Regional",
            title: `Pendaftaran Agen Baru: ${pangkalanName.trim()}`,
            message: `PT/CV "${pangkalanName.trim()}" (${region}) telah mengajukan kemitraan keagenan baru dan menunggu persetujuan verifikasi Anda.`,
            action_nav: "regional-agents",
            action_label: "Tinjau Kemitraan",
            detail_metadata: {
              mitra_id: createdAgent?.mitra_id,
              nama_agen: pangkalanName.trim(),
              nama_manager: ownerName.trim(),
              no_hp_manager: phone.trim(),
              kota_kab: region,
            },
          });
        } catch {}

        setIsLoading(false);
        setRegSuccess(true);
        return;
      }

      // 3. Registrasi Mitra Outlet
      if (!pangkalanName.trim() || !ownerName.trim() || !phone.trim()) {
        setErrorMsg("Mohon lengkapi data usaha pada Langkah 1 terlebih dahulu.");
        setFormStep(1);
        setIsLoading(false);
        return;
      }

      if (!address.trim()) {
        setErrorMsg("Alamat fisik lokasi outlet wajib diisi lengkap.");
        setIsLoading(false);
        return;
      }

      const numLat = parseFloat(pinLat);
      const numLng = parseFloat(pinLng);

      if (!isNaN(numLat) && !isNaN(numLng) && (numLat < -90 || numLat > 90 || numLng < -180 || numLng > 180)) {
        setErrorMsg("Titik lokasi koordinat outlet tidak valid.");
        setIsLoading(false);
        return;
      }

      const { data: { session } } = await supabase.auth.getSession();
      let createdUserId: string | null = session?.user?.id || null;

      if (!isGoogleAuthed) {
        if (!password || password.length < 6) {
          setErrorMsg("Kata Sandi outlet minimal 6 karakter.");
          setFormStep(1);
          setIsLoading(false);
          return;
        }

        const { data: signUpData, error: signUpErr } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              nama_lengkap: ownerName.trim(),
              no_telepon: phone.trim(),
              role: "Outlet",
            },
          },
        });

        if (signUpErr) {
          const isAlreadyExists =
            signUpErr.message.toLowerCase().includes("already registered") ||
            signUpErr.message.toLowerCase().includes("already exists") ||
            signUpErr.message.toLowerCase().includes("user already") ||
            (signUpErr as any).status === 422;

          if (isAlreadyExists) {
            const { data: signInData, error: signInErr } = await supabase.auth.signInWithPassword({
              email: email.trim(),
              password,
            });

            if (!signInErr && signInData?.user?.id) {
              createdUserId = signInData.user.id;
            } else {
              const { data: existingOutlet } = await supabase
                .from("outlet")
                .select("outlet_id, nama_outlet, status_outlet")
                .eq("email_outlet", email.trim())
                .maybeSingle();

              if (existingOutlet) {
                setErrorMsg(
                  `Email ${email.trim()} sudah terdaftar sebagai Pangkalan (${existingOutlet.nama_outlet}). Silakan masuk melalui halaman login.`
                );
                setIsLoading(false);
                return;
              }

              setErrorMsg(
                "Email ini sudah terdaftar di sistem. Mohon gunakan kata sandi yang sesuai untuk melanjutkan pendaftaran, atau masuk melalui halaman Login."
              );
              setIsLoading(false);
              return;
            }
          } else {
            setErrorMsg(signUpErr.message);
            setIsLoading(false);
            return;
          }
        } else {
          createdUserId = signUpData.user?.id || null;
        }
      }

      const agentId = selectedAgentObj
        ? Number(selectedAgentObj.mitra_id)
        : Number(selectedAgentId) || 1;

      const regResult = await registerPendingOutletInDb({
        userId: createdUserId || "",
        email: email.trim(),
        namaOutlet: pangkalanName.trim(),
        namaPemilik: ownerName.trim(),
        noHp: phone.trim(),
        kotaKabupaten: region,
        kecamatan: kecamatan.trim() || region,
        alamatLengkap: address.trim(),
        mitraId: agentId,
        latitude: isNaN(numLat) ? undefined : numLat,
        longitude: isNaN(numLng) ? undefined : numLng,
      });

      if (!regResult.success) {
        setErrorMsg(regResult.error || "Gagal menyimpan berkas outlet. Silakan coba kembali.");
        setIsLoading(false);
        return;
      }

      setIsLoading(false);
      setRegSuccess(true);
    } catch (err: any) {
      setErrorMsg(err?.message || "Terjadi kendala saat memproses pendaftaran.");
      setIsLoading(false);
    }
  };

  const handleGoogleAuthForRegister = async () => {
    setErrorMsg(null);
    setIsLoading(true);

    try {
      const origin = typeof window !== "undefined" ? window.location.origin : "";
      const redirectUrl = `${origin}/auth/callback?intent=${encodeURIComponent(registerRole)}`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: redirectUrl,
          queryParams: {
            access_type: "offline",
            prompt: "consent",
            intent: registerRole,
          },
        },
      });

      if (error) {
        setErrorMsg(error.message);
        setIsLoading(false);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || "Koneksi Google OAuth gagal.");
      setIsLoading(false);
    }
  };

  if (isCheckingSession) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-4">
        <div className="bg-white p-6 rounded-2xl border border-[#EAECF0] shadow-xs flex flex-col items-center space-y-3 max-w-sm w-full text-center">
          <div className="size-9 border-2 border-[#0037B8] border-t-transparent rounded-full animate-spin" />
          <p className="text-xs font-semibold text-slate-700">Menyiapkan Formulir Pendaftaran...</p>
        </div>
      </div>
    );
  }

  return (
    <div suppressHydrationWarning className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center py-6 sm:py-10 px-3 sm:px-6 lg:px-8">
      {/* Back to Home */}
      <div className="w-full max-w-xl mx-auto mb-3 px-1 sm:px-0">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#0037B8] transition"
        >
          <RiArrowLeftLine className="size-4" />
          Kembali ke Beranda
        </Link>
      </div>

      <div className="w-full max-w-xl mx-auto">
        <div className="bg-white py-6 px-3.5 sm:py-8 sm:px-8 rounded-2xl border border-[#EAECF0] shadow-sm space-y-5">
          {/* Header & Logo */}
          <div className="text-center space-y-2">
            <Link href="/" className="inline-block">
              <Image
                src="/images/logo.png"
                alt="Pertamina Logo"
                width={180}
                height={48}
                className="mx-auto h-25 w-auto object-contain"
              />
            </Link>
            <h1 className="text-xl font-extrabold text-[#1D2939] tracking-tight">
              {registerRole === "outlet"
                ? "Pendaftaran Outlet Baru"
                : registerRole === "agen"
                ? "Pendaftaran Mitra Agen Baru"
                : "Pendaftaran Akun Konsumen"}
            </h1>
            <p className="text-xs text-[#667085]">
              {registerRole === "outlet"
                ? "Khusus pendaftaran Outlet / Sub-Penyalur LPG Non-Subsidi di bawah pengawasan Agen Regional"
                : registerRole === "agen"
                ? "Khusus pendaftaran Badan Usaha Agen Resmi LPG Non-Subsidi di wilayah kerja Sales Area Bandung"
                : "Daftar akun konsumen untuk mengelola profil, alamat pengiriman, dan pemesanan Bright Gas"}
            </p>
          </div>

          {/* Role Segment Tabs */}
          <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => {
                setRegisterRole("outlet");
                setFormStep(1);
                setRegSuccess(false);
                setErrorMsg(null);
                const url = new URL(window.location.href);
                url.searchParams.set("role", "outlet");
                window.history.replaceState(null, "", url.toString());
              }}
              className={`py-2 text-xs font-bold rounded-lg transition ${
                registerRole === "outlet"
                  ? "bg-white text-[#0037B8] shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Mitra Outlet
            </button>
            <button
              type="button"
              onClick={() => {
                setRegisterRole("agen");
                setFormStep(1);
                setRegSuccess(false);
                setErrorMsg(null);
                const url = new URL(window.location.href);
                url.searchParams.set("role", "agen");
                window.history.replaceState(null, "", url.toString());
              }}
              className={`py-2 text-xs font-bold rounded-lg transition ${
                registerRole === "agen"
                  ? "bg-white text-[#0037B8] shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Mitra Agen
            </button>
            <button
              type="button"
              onClick={() => {
                setRegisterRole("konsumen");
                setFormStep(1);
                setRegSuccess(false);
                setErrorMsg(null);
                const url = new URL(window.location.href);
                url.searchParams.set("role", "konsumen");
                window.history.replaceState(null, "", url.toString());
              }}
              className={`py-2 text-xs font-bold rounded-lg transition ${
                registerRole === "konsumen"
                  ? "bg-white text-[#0037B8] shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Konsumen
            </button>
          </div>

          {/* Stepper Progress Bar for Outlet & Agen */}
          {(registerRole === "outlet" || registerRole === "agen") && !regSuccess && (
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className={formStep === 1 ? "text-[#0037B8]" : "text-slate-400"}>
                  {registerRole === "outlet" ? "1. Data Diri & Akun" : "1. Profil Legal PT/CV & PIC"}
                </span>
                <span className={formStep === 2 ? "text-[#0037B8]" : "text-slate-400"}>
                  {registerRole === "outlet" ? "2. Lokasi & Alamat" : "2. Depo Gudang & Pin GPS"}
                </span>
              </div>
              <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full bg-[#0037B8] transition-all duration-300 ${
                    formStep === 1 ? "w-1/2" : "w-full"
                  }`}
                />
              </div>
            </div>
          )}

          {/* Registration Success Banner */}
          {regSuccess ? (
            <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-3">
              <div className="size-12 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
                <RiCheckDoubleLine className="size-6" />
              </div>
              <h2 className="text-base font-bold text-emerald-950">
                {registerRole === "outlet"
                  ? "Pengajuan Outlet Berhasil Terkirim!"
                  : registerRole === "agen"
                  ? "Pengajuan Kemitraan Agen Berhasil!"
                  : "Pendaftaran Akun Konsumen Berhasil!"}
              </h2>
              <p className="text-xs text-emerald-800 leading-relaxed max-w-md mx-auto">
                {registerRole === "outlet"
                  ? `Data outlet "${pangkalanName}" telah masuk ke sistem dan menunggu verifikasi serta persetujuan alokasi tabung dari Agen Pembina Regional (${selectedAgentObj?.nama_agen || "Agen Regional"}).`
                  : registerRole === "agen"
                  ? `Data keagenan "${pangkalanName}" berhasil diajukan dan sedang dalam antrean verifikasi Pertamina Sales Area Bandung. Setelah disetujui, akun manajer Anda akan otomatis aktif penuh.`
                  : "Akun konsumen Anda telah berhasil dibuat. Silakan masuk menggunakan email dan kata sandi yang telah Anda daftarkan."}
              </p>
              <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-2">
                <Button
                  type="button"
                  onClick={() => router.push("/login")}
                  className="w-full sm:w-auto h-9 bg-[#0037B8] hover:bg-[#002D9C] text-white font-bold text-xs rounded-xl px-6"
                >
                  Ke Halaman Masuk
                </Button>
                {registerRole === "outlet" && isGoogleAuthed && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => router.push("/dashboard/outlet")}
                    className="w-full sm:w-auto h-9 border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs rounded-xl px-5"
                  >
                    Buka Status Dashboard
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <>
              {/* Google OAuth Option (Only if not already authenticated & Step 1) */}
              {!isGoogleAuthed && formStep === 1 && (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isLoading}
                    onClick={handleGoogleAuthForRegister}
                    className="w-full h-10 border-[#EAECF0] bg-white hover:bg-[#F9FAFB] text-[#344054] font-semibold text-xs rounded-xl transition shadow-2xs flex items-center justify-center gap-2.5 cursor-pointer"
                  >
                    <RiGoogleFill className="size-4.5 text-[#EA4335]" />
                    <span>Daftar Cepat dengan Google</span>
                  </Button>

                  <div className="relative flex py-1 items-center">
                    <div className="flex-grow border-t border-[#EAECF0]" />
                    <span className="shrink mx-3 text-[11px] font-bold text-[#98A2B3] uppercase tracking-wider">
                      Atau Isi Formulir Lengkap
                    </span>
                    <div className="flex-grow border-t border-[#EAECF0]" />
                  </div>
                </>
              )}

              {/* Error Alert */}
              {errorMsg && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-start gap-2">
                  <RiErrorWarningLine className="size-4 text-red-500 shrink-0 mt-0.5" />
                  <span className="flex-1 leading-snug">{errorMsg}</span>
                </div>
              )}

              <form onSubmit={handleRegisterSubmit} className="space-y-4">
                {/* KONSUMEN REGISTRATION FIELDS */}
                {registerRole === "konsumen" && (
                  <>
                    <div className="space-y-1">
                      <Label htmlFor="consumerName" className="text-xs font-bold text-slate-700">
                        Nama Lengkap
                      </Label>
                      <div className="relative">
                        <RiUser3Line className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                        <Input
                          id="consumerName"
                          required
                          value={ownerName}
                          onChange={(e) => setOwnerName(e.target.value)}
                          placeholder="Nama lengkap sesuai KTP"
                          className="pl-9.5 h-9.5 bg-[#F9FAFB] border-[#EAECF0] rounded-xl text-xs text-[#1D2939]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label htmlFor="consumerPhone" className="text-xs font-bold text-slate-700">
                          Nomor WhatsApp
                        </Label>
                        <PhoneInput
                          id="consumerPhone"
                          defaultCountry="ID"
                          value={phone}
                          onChange={(val) => setPhone(val)}
                          placeholder="812 3456 7890"
                        />
                      </div>

                      <div className="space-y-1">
                        <Label htmlFor="consumerRegion" className="text-xs font-bold text-slate-700">
                          Kota / Kabupaten
                        </Label>
                        <Select value={region} onValueChange={(val) => { if (val) setRegion(val); }}>
                          <SelectTrigger
                            id="consumerRegion"
                            className="w-full h-9.5 bg-[#F9FAFB] border-[#EAECF0] rounded-xl text-xs text-[#1D2939]"
                          >
                            <SelectValue placeholder="Pilih Kota/Kabupaten">
                              {region}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            {REGION_OPTIONS.map((reg) => (
                              <SelectItem key={reg} value={reg} className="text-xs">
                                {reg}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor="consumerAddress" className="text-xs font-bold text-slate-700">
                        Alamat Pengiriman (Domisili)
                      </Label>
                      <div className="relative">
                        <RiMapPin2Line className="absolute left-3 top-3 size-4 text-slate-400" />
                        <textarea
                          id="consumerAddress"
                          rows={2}
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          placeholder="Jl. Sukajadi No. 123, Kelurahan, Kecamatan"
                          className="w-full pl-9.5 pr-3 py-2 bg-[#F9FAFB] border border-[#EAECF0] rounded-xl text-xs text-[#1D2939] focus:outline-none focus:ring-1 focus:ring-[#0037B8]"
                        />
                      </div>
                    </div>
                  </>
                )}

                {/* OUTLET REGISTRATION FIELDS */}
                {registerRole === "outlet" && (
                  <>
                    {/* STEP 1: DATA DIRI & AKUN */}
                    {formStep === 1 && (
                      <>
                        <div className="space-y-1">
                          <Label htmlFor="outletName" className="text-xs font-bold text-slate-700">
                            Nama Outlet
                          </Label>
                          <div className="relative">
                            <RiStore3Line className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                            <Input
                              id="outletName"
                              required
                              value={pangkalanName}
                              onChange={(e) => setPangkalanName(e.target.value)}
                              placeholder="Cth: Outlet Berkah Mandiri"
                              className="pl-9.5 h-9.5 bg-[#F9FAFB] border-[#EAECF0] rounded-xl text-xs text-[#1D2939]"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <Label htmlFor="ownerName" className="text-xs font-bold text-slate-700">
                              Nama Pemilik / PIC
                            </Label>
                            <div className="relative">
                              <RiUser3Line className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                              <Input
                                id="ownerName"
                                required
                                value={ownerName}
                                onChange={(e) => setOwnerName(e.target.value)}
                                placeholder="Nama sesuai identitas"
                                className="pl-9.5 h-9.5 bg-[#F9FAFB] border-[#EAECF0] rounded-xl text-xs text-[#1D2939]"
                              />
                            </div>
                          </div>

                          <div className="space-y-1">
                            <Label htmlFor="phone" className="text-xs font-bold text-slate-700">
                              No. WhatsApp / Telepon
                            </Label>
                            <PhoneInput
                              id="phone"
                              defaultCountry="ID"
                              value={phone}
                              onChange={(val) => setPhone(val)}
                              placeholder="812 3456 7890"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <Label htmlFor="region" className="text-xs font-bold text-slate-700">
                              Wilayah Operasi
                            </Label>
                            <Select value={region} onValueChange={(val) => { if (val) setRegion(val); }}>
                              <SelectTrigger
                                id="region"
                                className="w-full h-9.5 bg-[#F9FAFB] border-[#EAECF0] rounded-xl text-xs text-[#1D2939]"
                              >
                                <SelectValue placeholder="Pilih Wilayah Operasi">
                                  {region}
                                </SelectValue>
                              </SelectTrigger>
                              <SelectContent>
                                {REGION_OPTIONS.map((reg) => (
                                  <SelectItem key={reg} value={reg} className="text-xs">
                                    {reg}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="space-y-1">
                            <Label htmlFor="agentSelect" className="text-xs font-bold text-slate-700">
                              Agen Pembina Regional
                            </Label>
                            <Select
                              value={selectedAgentId}
                              onValueChange={(val) => { if (val) setSelectedAgentId(val); }}
                            >
                              <SelectTrigger
                                id="agentSelect"
                                className="w-full h-9.5 bg-[#F9FAFB] border-[#EAECF0] rounded-xl text-xs text-[#1D2939]"
                              >
                                <SelectValue placeholder="Pilih Agen Pembina">
                                  {selectedAgentObj ? `${selectedAgentObj.nama_agen} (${selectedAgentObj.kota_kab})` : undefined}
                                </SelectValue>
                              </SelectTrigger>
                              <SelectContent>
                                {filteredRegionalAgents.map((ag) => (
                                  <SelectItem
                                    key={ag.mitra_id}
                                    value={String(ag.mitra_id)}
                                    className="text-xs"
                                  >
                                    {ag.nama_agen} ({ag.kota_kab})
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                      </>
                    )}

                    {/* STEP 2: LOKASI & ALAMAT */}
                    {formStep === 2 && (
                      <>
                        <SmartAddressPinPicker
                          variant="outlet"
                          compact
                          mapHeight="240px"
                          address={address}
                          onAddressChange={setAddress}
                          kecamatan={kecamatan}
                          onKecamatanChange={setKecamatan}
                          kelurahan={kelurahan}
                          onKelurahanChange={setKelurahan}
                          kotaKabupaten={region}
                          onKotaKabupatenChange={setRegion}
                          kodePos={kodePos}
                          onKodePosChange={setKodePos}
                          latitude={pinLat}
                          onLatitudeChange={setPinLat}
                          longitude={pinLng}
                          onLongitudeChange={setPinLng}
                          onRegionDetected={(detected) => setRegion(detected)}
                        />

                        <p className="text-[11px] text-slate-500 italic bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                          * Catatan: Akun outlet baru memerlukan verifikasi dan
                          persetujuan alokasi tabung dari Agen Pembina Regional (
                          <strong className="text-slate-700">
                            {selectedAgentObj?.nama_agen || "Agen Regional"}
                          </strong>
                          ) sebelum status aktif di Peta Publik.
                        </p>
                      </>
                    )}
                  </>
                )}

                {/* AGEN REGISTRATION FIELDS (2-STEP STEPPER) */}
                {registerRole === "agen" && (
                  <>
                    {/* STEP 1: PROFIL LEGAL PT/CV & PIC */}
                    {formStep === 1 && (
                      <>
                        <div className="space-y-1">
                          <Label htmlFor="agentCompanyName" className="text-xs font-bold text-slate-700">
                            Nama Badan Usaha Agen (PT / CV)
                          </Label>
                          <div className="relative">
                            <RiBuildingLine className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                            <Input
                              id="agentCompanyName"
                              required
                              value={pangkalanName}
                              onChange={(e) => setPangkalanName(e.target.value)}
                              placeholder="Cth: PT Gasindo Sarana Utama"
                              className="pl-9.5 h-9.5 bg-[#F9FAFB] border-[#EAECF0] rounded-xl text-xs text-[#1D2939]"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <Label htmlFor="agentManagerName" className="text-xs font-bold text-slate-700">
                              Nama Penanggung Jawab / Manajer
                            </Label>
                            <div className="relative">
                              <RiUser3Line className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                              <Input
                                id="agentManagerName"
                                required
                                value={ownerName}
                                onChange={(e) => setOwnerName(e.target.value)}
                                placeholder="Nama sesuai KTP penanggung jawab"
                                className="pl-9.5 h-9.5 bg-[#F9FAFB] border-[#EAECF0] rounded-xl text-xs text-[#1D2939]"
                              />
                            </div>
                          </div>

                          <div className="space-y-1">
                            <Label htmlFor="agentPhone" className="text-xs font-bold text-slate-700">
                              No. WhatsApp PIC Agen
                            </Label>
                            <PhoneInput
                              id="agentPhone"
                              defaultCountry="ID"
                              value={phone}
                              onChange={(val) => setPhone(val)}
                              placeholder="812 3456 7890"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <Label htmlFor="agentRegion" className="text-xs font-bold text-slate-700">
                              Wilayah Kerja Keagenan
                            </Label>
                            <Select value={region} onValueChange={(val) => { if (val) setRegion(val); }}>
                              <SelectTrigger
                                id="agentRegion"
                                className="w-full h-9.5 bg-[#F9FAFB] border-[#EAECF0] rounded-xl text-xs text-[#1D2939]"
                              >
                                <SelectValue placeholder="Pilih Wilayah Operasi">
                                  {region}
                                </SelectValue>
                              </SelectTrigger>
                              <SelectContent>
                                {REGION_OPTIONS.map((reg) => (
                                  <SelectItem key={reg} value={reg} className="text-xs">
                                    {reg}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="space-y-1">
                            <Label htmlFor="agentSppbe" className="text-xs font-bold text-slate-700">
                              SPPBE Pasokan Induk
                            </Label>
                            <Input
                              id="agentSppbe"
                              value={sppbeInduk}
                              onChange={(e) => setSppbeInduk(e.target.value)}
                              placeholder="Cth: SPPBE Padalarang"
                              className="h-9.5 bg-[#F9FAFB] border-[#EAECF0] rounded-xl text-xs text-[#1D2939]"
                            />
                          </div>
                        </div>
                      </>
                    )}

                    {/* STEP 2: ALAMAT DEPO GUDANG & PIN GPS */}
                    {formStep === 2 && (
                      <>
                        <SmartAddressPinPicker
                          variant="agen"
                          compact
                          mapHeight="240px"
                          address={address}
                          onAddressChange={setAddress}
                          kecamatan={kecamatan}
                          onKecamatanChange={setKecamatan}
                          kelurahan={kelurahan}
                          onKelurahanChange={setKelurahan}
                          kotaKabupaten={region}
                          onKotaKabupatenChange={setRegion}
                          kodePos={kodePos}
                          onKodePosChange={setKodePos}
                          latitude={pinLat}
                          onLatitudeChange={setPinLat}
                          longitude={pinLng}
                          onLongitudeChange={setPinLng}
                          onRegionDetected={(detected) => setRegion(detected)}
                        />

                        <p className="text-[11px] text-slate-500 italic bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                          * Catatan: Pengajuan keagenan baru akan diverifikasi langsung oleh Manajemen Pertamina Sales Area Bandung. Setelah disetujui, akun portal keagenan Anda akan otomatis berstatus aktif.
                        </p>
                      </>
                    )}
                  </>
                )}

                {/* Email & Password Fields (Only in Step 1 or Consumer) */}
                {!((registerRole === "outlet" || registerRole === "agen") && formStep === 2) && (
                  <>
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="email" className="text-xs font-bold text-slate-700">
                          Alamat Email Resmi
                        </Label>
                        {isGoogleAuthed && (
                          <span className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md font-semibold border border-emerald-200">
                            Terverifikasi Akun Google
                          </span>
                        )}
                      </div>
                      <div className="relative">
                        <RiMailLine className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                        <Input
                          id="email"
                          type="email"
                          required
                          disabled={isGoogleAuthed}
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder={
                            registerRole === "konsumen"
                              ? "email.konsumen@gmail.com"
                              : registerRole === "agen"
                              ? "keagenan@ptgas.co.id"
                              : "nama@outlet.id"
                          }
                          className="pl-9.5 h-9.5 bg-[#F9FAFB] border-[#EAECF0] rounded-xl text-xs text-[#1D2939] disabled:opacity-75"
                        />
                      </div>
                    </div>

                    {!isGoogleAuthed && (
                      <div className="space-y-1">
                        <Label htmlFor="password" className="text-xs font-bold text-slate-700">
                          Kata Sandi
                        </Label>
                        <div className="relative">
                          <RiLockPasswordLine className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                          <Input
                            id="password"
                            type={showPassword ? "text" : "password"}
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Minimal 6 karakter"
                            className="pl-9.5 pr-9.5 h-9.5 bg-[#F9FAFB] border-[#EAECF0] rounded-xl text-xs text-[#1D2939]"
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-1 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 h-7 w-7 p-0"
                          >
                            {showPassword ? (
                              <RiEyeOffLine className="size-3.5" />
                            ) : (
                              <RiEyeLine className="size-3.5" />
                            )}
                          </Button>
                        </div>
                      </div>
                    )}
                  </>
                )}

                {/* Action Buttons */}
                {registerRole === "outlet" ? (
                  formStep === 1 ? (
                    <Button
                      type="button"
                      onClick={handleNextOutletStep}
                      className="w-full h-10 bg-[#0037B8] hover:bg-[#002D9C] text-white font-bold text-xs rounded-xl transition shadow-xs mt-3 cursor-pointer"
                    >
                      Lanjut ke Informasi Lokasi & Alamat →
                    </Button>
                  ) : (
                    <div className="flex flex-col-reverse sm:grid sm:grid-cols-2 gap-2.5 mt-3">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setFormStep(1)}
                        className="w-full h-10 border-[#EAECF0] bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer"
                      >
                        ← Kembali ke Data Diri
                      </Button>
                      <Button
                        type="submit"
                        disabled={isLoading}
                        className="w-full h-10 bg-[#0037B8] hover:bg-[#002D9C] text-white font-bold text-xs rounded-xl transition shadow-xs cursor-pointer"
                      >
                        {isLoading ? "Memproses..." : "Kirim Pendaftaran Outlet"}
                      </Button>
                    </div>
                  )
                ) : registerRole === "agen" ? (
                  formStep === 1 ? (
                    <Button
                      type="button"
                      onClick={handleNextAgentStep}
                      className="w-full h-10 bg-[#0037B8] hover:bg-[#002D9C] text-white font-bold text-xs rounded-xl transition shadow-xs mt-3 cursor-pointer"
                    >
                      Lanjut ke Alamat Depo & Titik Peta GPS →
                    </Button>
                  ) : (
                    <div className="flex flex-col-reverse sm:grid sm:grid-cols-2 gap-2.5 mt-3">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setFormStep(1)}
                        className="w-full h-10 border-[#EAECF0] bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer"
                      >
                        ← Kembali ke Profil PT/CV
                      </Button>
                      <Button
                        type="submit"
                        disabled={isLoading}
                        className="w-full h-10 bg-[#0037B8] hover:bg-[#002D9C] text-white font-bold text-xs rounded-xl transition shadow-xs cursor-pointer"
                      >
                        {isLoading ? "Memproses..." : "Kirim Pendaftaran Agen"}
                      </Button>
                    </div>
                  )
                ) : (
                  <Button
                    type="submit"
                    disabled={isLoading}
                    className="w-full h-10 bg-[#0037B8] hover:bg-[#002D9C] text-white font-bold text-xs rounded-xl transition shadow-xs mt-3 cursor-pointer"
                  >
                    {isLoading
                      ? "Memproses..."
                      : isGoogleAuthed
                      ? "Selesaikan Akun Konsumen →"
                      : "Daftar Akun Konsumen"}
                  </Button>
                )}
              </form>
            </>
          )}

          {/* Link back to Login */}
          <div className="text-center pt-2">
            <p className="text-xs text-slate-500">
              Sudah memiliki akun terdaftar?{" "}
              <Link
                href="/login"
                className="font-bold text-[#0037B8] hover:underline"
              >
                Masuk di sini
              </Link>
            </p>
          </div>

          {/* Security footnote */}
          <div className="pt-2 border-t border-[#EAECF0] flex flex-col items-center justify-center gap-1 text-[11px] text-slate-400 text-center">
            <div className="flex items-center gap-1.5">
              <RiShieldCheckLine className="size-3.5 text-emerald-600" />
              <span>Sistem Kemitraan Digital Terenkripsi — Mitra Distribusi LPG Non-Subsidi</span>
            </div>
            <span className="text-[10px] text-slate-400">
              Platform Koordinasi Agen & Outlet Resmi Sales Area Bandung
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-4">
          <div className="size-8 rounded-full border-2 border-slate-200 border-t-[#0037B8] animate-spin" />
        </div>
      }
    >
      <RegisterContent />
    </Suspense>
  );
}
