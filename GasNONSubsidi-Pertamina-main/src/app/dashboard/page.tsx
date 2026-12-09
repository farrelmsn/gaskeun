"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";

/**
 * Dashboard Role Router / Dispatcher
 * Memeriksa kredensial sesi Supabase dan mengarahkan pengguna secara instan
 * ke rute dashboard sesuai perannya masing-masing (Pertamina, Agen, Outlet, Konsumen).
 */
export default function DashboardRouterPage() {
  const router = useRouter();

  React.useEffect(() => {
    let isMounted = true;

    async function dispatchUserToRoleDashboard() {
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const user = sessionData?.session?.user;

        if (!user) {
          router.replace("/login");
          return;
        }

        // Ambil profil peran dari public.users, public.mitra, dan public.outlet secara paralel (Real-time DB)
        const [
          { data: matchedProfile },
          { data: matchedMitra },
          { data: matchedOutlet },
        ] = await Promise.all([
          supabase.from("users").select("role").eq("id", user.id).maybeSingle(),
          supabase
            .from("mitra")
            .select("mitra_id, status")
            .or(`user_id.eq.${user.id},email_agen.ilike.${user.email || ""}`)
            .limit(1),
          supabase
            .from("outlet")
            .select("outlet_id, status_outlet")
            .or(`user_id.eq.${user.id},email_outlet.ilike.${user.email || ""}`)
            .limit(1),
        ]);

        if (!isMounted) return;

        // 1. Prioritas utama: entitas resmi di tabel mitra atau outlet
        if (matchedMitra && matchedMitra.length > 0) {
          router.replace("/dashboard/agen");
          return;
        }

        if (matchedOutlet && matchedOutlet.length > 0) {
          router.replace("/dashboard/outlet");
          return;
        }

        const role = (
          matchedProfile?.role ||
          user.user_metadata?.role ||
          "konsumen"
        ).toLowerCase();

        if (role === "pertamina" || role === "admin" || role === "stakeholder") {
          router.replace("/dashboard/pertamina");
        } else if (role === "agen" || role === "agent" || role === "mitra") {
          router.replace("/dashboard/agen");
        } else if (role === "outlet") {
          router.replace("/dashboard/outlet");
        } else {
          // Default ke konsumen
          router.replace("/dashboard/konsumen");
        }
      } catch (err) {
        console.error("Gagal mendeteksi rute dashboard pengguna:", err);
        if (isMounted) router.replace("/login");
      }
    }

    void dispatchUserToRoleDashboard();

    return () => {
      isMounted = false;
    };
  }, [router]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-4">
      <div className="flex flex-col items-center space-y-4 max-w-sm text-center">
        <div className="size-10 rounded-full border-3 border-slate-200 border-t-[#0037B8] animate-spin" />
        <div className="space-y-1">
          <h3 className="text-sm font-bold text-slate-800">
            Mengarahkan ke Dashboard Anda...
          </h3>
          <p className="text-xs text-slate-500">
            Memverifikasi hak akses peran & pangkalan terdaftar.
          </p>
        </div>
      </div>
    </div>
  );
}
