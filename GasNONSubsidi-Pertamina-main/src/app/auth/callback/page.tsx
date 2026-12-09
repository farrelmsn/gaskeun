"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";

/**
 * Single Sign-On (SSO) OAuth Callback Handler
 * 100% Real-Time Supabase Database Driven — Zero Local Storage
 */
export default function AuthCallbackPage() {
  const router = useRouter();
  const [statusMessage, setStatusMessage] = useState(
    "Memverifikasi sesi akun..."
  );

  useEffect(() => {
    let active = true;

    async function handleCallback() {
      try {
        // 1. Ambil params dari search (?code=...) dan hash (#access_token=...)
        const searchParams = new URLSearchParams(window.location.search || "");
        const hashStr = (window.location.hash || "").replace(/^#/, "");
        const hashParams = new URLSearchParams(hashStr);

        const code = searchParams.get("code");
        const hashAccessToken = hashParams.get("access_token");
        const hashRefreshToken = hashParams.get("refresh_token");

        // 2. Selesaikan pertukaran token (PKCE code exchange atau implicit hash setSession)
        if (code) {
          setStatusMessage("Menukarkan kode otorisasi...");
          const { error: exchangeErr } = await supabase.auth.exchangeCodeForSession(code);
          if (exchangeErr) {
            console.warn("exchangeCodeForSession info:", exchangeErr.message);
          }
        } else if (hashAccessToken) {
          setStatusMessage("Memvalidasi token akses Google...");
          const { error: setSessionErr } = await supabase.auth.setSession({
            access_token: hashAccessToken,
            refresh_token: hashRefreshToken || "",
          });
          if (setSessionErr) {
            console.warn("setSession info:", setSessionErr.message);
          }
        }

        // 3. Ambil data sesi Supabase yang telah aktif
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!session?.user) {
          console.error("Tidak ada sesi aktif yang terdeteksi setelah callback.");
          if (active) router.replace("/login?error=no_session");
          return;
        }

        const authUser = session.user;
        const userEmail = (authUser.email || "").trim().toLowerCase();
        const userName =
          authUser.user_metadata?.full_name ||
          authUser.user_metadata?.name ||
          authUser.user_metadata?.nama_lengkap ||
          userEmail.split("@")[0] ||
          "Pengguna";
        const userPhone = authUser.user_metadata?.phone || null;

        // Ambil intent dari URL search, URL hash, atau metadata auth (100% Real-time, Zero LocalStorage)
        const urlIntent =
          searchParams.get("intent") ||
          hashParams.get("intent") ||
          "";
        const metadataIntent =
          (authUser.user_metadata?.intended_role as string) ||
          (authUser.user_metadata?.role as string) ||
          "";
        const rawIntent = urlIntent || metadataIntent || "login";
        const cleanIntent = rawIntent.toLowerCase().replace(/^intent=/, "").trim();

        setStatusMessage("Menyelaraskan profil dan peran akses secara realtime...");

        // 4. PEMERIKSAAN ENTITAS BISNIS DATABASE SUPABASE (REAL-TIME DB QUERIES)
        // A) Periksa entitas Outlet (public.outlet)
        let matchedOutlet: any = null;
        if (userEmail || authUser.id) {
          const { data: outlets } = await supabase
            .from("outlet")
            .select("outlet_id, nama_outlet, email_outlet, user_id, status_outlet")
            .or(`user_id.eq.${authUser.id},email_outlet.ilike.${userEmail}`)
            .limit(1);
          if (outlets && outlets.length > 0) {
            matchedOutlet = outlets[0];
          }
        }

        // B) Periksa entitas Agen (public.mitra)
        // Menggunakan kolom 'status' resmi pada tabel mitra (bukan status_mitra)
        let matchedAgent: any = null;
        if (userEmail || authUser.id) {
          const { data: agents } = await supabase
            .from("mitra")
            .select("mitra_id, nama_agen, email_agen, user_id, status")
            .or(`user_id.eq.${authUser.id},email_agen.ilike.${userEmail}`)
            .limit(1);
          if (agents && agents.length > 0) {
            matchedAgent = agents[0];
          }
        }

        // C) Periksa profil di public.users
        let matchedUser: any = null;
        const { data: userById } = await supabase
          .from("users")
          .select("*")
          .eq("id", authUser.id)
          .maybeSingle();

        if (userById) {
          matchedUser = userById;
        } else if (userEmail) {
          const { data: userByEmail } = await supabase
            .from("users")
            .select("*")
            .ilike("email", userEmail)
            .maybeSingle();
          if (userByEmail) {
            matchedUser = userByEmail;
          }
        }

        // D) Deteksi Stakeholder Pertamina
        const isPertaminaUser =
          matchedUser?.role?.toLowerCase() === "pertamina" ||
          matchedUser?.role?.toLowerCase() === "admin" ||
          userEmail.endsWith("@pertamina.com");

        // -------------------------------------------------------------
        // SKENARIO I: INTENSI PENDAFTARAN BISNIS BARU / UPGRADE ROLE
        // Jangan pernah abaikan intensi 'outlet' atau 'agen' meskipun pengguna
        // pernah tercatat sebagai konsumen di public.users sebelumnya!
        // -------------------------------------------------------------

        // 1. Pendaftaran atau Migrasi ke MITRA OUTLET
        if (cleanIntent === "outlet" && !matchedOutlet) {
          await supabase.from("users").upsert({
            id: authUser.id,
            email: userEmail,
            nama_lengkap: userName,
            no_telepon: userPhone || matchedUser?.no_telepon || null,
            role: "Outlet",
            is_active: true,
          });
          if (active) {
            router.replace(
              `/register?registered_via=google&role=outlet&email=${encodeURIComponent(
                userEmail
              )}&name=${encodeURIComponent(userName)}`
            );
          }
          return;
        }

        // 2. Pendaftaran atau Migrasi ke MITRA AGEN
        if ((cleanIntent === "agen" || cleanIntent === "agent") && !matchedAgent) {
          await supabase.from("users").upsert({
            id: authUser.id,
            email: userEmail,
            nama_lengkap: userName,
            no_telepon: userPhone || matchedUser?.no_telepon || null,
            role: "Agent",
            is_active: true,
          });
          if (active) {
            router.replace(
              `/register?registered_via=google&role=agen&email=${encodeURIComponent(
                userEmail
              )}&name=${encodeURIComponent(userName)}`
            );
          }
          return;
        }

        // -------------------------------------------------------------
        // SKENARIO II: PENGGUNA TERDAFTAR RESMI PADA ENTITAS DATABASE (EXISTING)
        // Arahkan ke dashboard masing-masing sesuai status di database Supabase
        // -------------------------------------------------------------
        if (isPertaminaUser) {
          await supabase.from("users").upsert({
            id: authUser.id,
            email: userEmail,
            nama_lengkap: matchedUser?.nama_lengkap || userName,
            no_telepon: matchedUser?.no_telepon || userPhone,
            role: "Pertamina",
            is_active: matchedUser?.is_active ?? true,
          });
          if (active) router.replace("/dashboard/pertamina");
          return;
        }

        if (matchedAgent) {
          if (matchedAgent.user_id !== authUser.id) {
            await supabase
              .from("mitra")
              .update({ user_id: authUser.id })
              .eq("mitra_id", matchedAgent.mitra_id);
          }
          await supabase.from("users").upsert({
            id: authUser.id,
            email: userEmail,
            nama_lengkap: matchedAgent.nama_agen || userName,
            no_telepon: matchedUser?.no_telepon || userPhone,
            role: "Agent",
            is_active: true,
          });
          if (active) router.replace("/dashboard/agen");
          return;
        }

        if (matchedOutlet) {
          if (matchedOutlet.user_id !== authUser.id) {
            await supabase
              .from("outlet")
              .update({ user_id: authUser.id })
              .eq("outlet_id", matchedOutlet.outlet_id);
          }
          await supabase.from("users").upsert({
            id: authUser.id,
            email: userEmail,
            nama_lengkap: matchedOutlet.nama_outlet || userName,
            no_telepon: matchedUser?.no_telepon || userPhone,
            role: "Outlet",
            is_active: true,
          });
          if (active) router.replace("/dashboard/outlet");
          return;
        }

        // -------------------------------------------------------------
        // SKENARIO III: PENGGUNA MEMILIKI PROFIL DI PUBLIC.USERS
        // -------------------------------------------------------------
        if (matchedUser) {
          if (matchedUser.is_active === false) {
            await supabase.auth.signOut();
            if (active) router.replace("/login?error=account_inactive");
            return;
          }

          const existingRole = (matchedUser.role || "").toLowerCase();
          if (existingRole === "agent" || existingRole === "agen") {
            if (matchedAgent) {
              if (active) router.replace("/dashboard/agen");
            } else {
              if (active) {
                router.replace(
                  `/register?registered_via=google&role=agen&email=${encodeURIComponent(
                    userEmail
                  )}&name=${encodeURIComponent(userName)}`
                );
              }
            }
            return;
          }

          if (existingRole === "outlet") {
            if (matchedOutlet) {
              if (active) router.replace("/dashboard/outlet");
            } else {
              if (active) {
                router.replace(
                  `/register?registered_via=google&role=outlet&email=${encodeURIComponent(
                    userEmail
                  )}&name=${encodeURIComponent(userName)}`
                );
              }
            }
            return;
          }

          if (existingRole === "pertamina" || existingRole === "admin") {
            if (active) router.replace("/dashboard/pertamina");
            return;
          }

          if (existingRole === "konsumen" || existingRole === "customer") {
            if (active) router.replace("/dashboard/konsumen");
            return;
          }
        }

        // -------------------------------------------------------------
        // SKENARIO IV: AKUN BARU MURNI / LOGIN UMUM GOOGLE (DEFAULT KONSUMEN)
        // -------------------------------------------------------------
        await supabase.from("users").upsert({
          id: authUser.id,
          email: userEmail,
          nama_lengkap: userName,
          no_telepon: userPhone || null,
          role: "Konsumen",
          is_active: true,
        });

        try {
          await supabase.auth.updateUser({
            data: { role: "Konsumen", nama_lengkap: userName },
          });
        } catch {}

        if (active) router.replace("/dashboard/konsumen?registered=google_consumer");
        return;
      } catch (err) {
        console.error("OAuth callback routing error:", err);
        if (active) router.replace("/login?error=callback_failed");
      }
    }

    void handleCallback();

    return () => {
      active = false;
    };
  }, [router]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-4">
      <div className="bg-white p-8 rounded-2xl border border-[#EAECF0] shadow-xs flex flex-col items-center space-y-3 max-w-sm w-full text-center">
        <div className="size-9 border-2 border-[#0037B8] border-t-transparent rounded-full animate-spin" />
        <h2 className="text-sm font-bold text-[#1D2939]">{statusMessage}</h2>
        <p className="text-xs text-slate-500">
          Menghubungkan kredensial ke portal distribusi resmi Pertamina.
        </p>
      </div>
    </div>
  );
}
