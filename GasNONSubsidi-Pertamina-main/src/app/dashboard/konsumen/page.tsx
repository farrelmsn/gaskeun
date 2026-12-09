"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { useDashboard } from "@/context/DashboardContext";
import { CustomerAccountPortal } from "@/components/features/customer-portal";
import { NotificationsPage } from "@/components/features/notification-center";
import { RiShieldCheckLine, RiCloseLine } from "react-icons/ri";
import { toast } from "sonner";

export default function KonsumenDashboardPage() {
  const { authUser, currentNav, setCurrentNav } = useDashboard();
  const [selectedNotificationId] = React.useState<string | null>(null);
  const [showNewGoogleAlert, setShowNewGoogleAlert] = React.useState(false);

  React.useEffect(() => {
    if (typeof window !== "undefined") {
      const isNew =
        new URLSearchParams(window.location.search).get("registered") === "google_consumer";

      if (isNew) {
        setShowNewGoogleAlert(true);
        toast.info("Pendaftaran Akun Baru Berhasil!", {
          description: `Akun Google Anda (${authUser?.email || "Anda"}) belum pernah terdaftar sebelumnya. Kami telah otomatis mendaftarkan Anda sebagai akun Konsumen resmi. Selamat datang!`,
          duration: 9000,
        });
      }
    }
  }, [authUser?.email]);

  if (currentNav === "notifications") {
    return (
      <div className="p-4 sm:p-6 max-w-5xl mx-auto space-y-4">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setCurrentNav("overview")}
          className="text-xs font-bold rounded-xl gap-1.5 cursor-pointer"
        >
          ← Kembali ke Akun Saya
        </Button>
        <NotificationsPage
          role="Konsumen"
          entityId={authUser?.id}
          userId={authUser?.id}
          initialSelectedId={selectedNotificationId}
          onNavigate={() => setCurrentNav("overview")}
        />
      </div>
    );
  }

  
  return (
    <div className="space-y-4">
      {showNewGoogleAlert && (
        <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-blue-50 via-indigo-50 to-emerald-50 border border-blue-200 shadow-xs flex items-start gap-4">
          <div className="p-3 bg-blue-600 text-white rounded-xl shrink-0 mt-0.5 shadow-xs">
            <RiShieldCheckLine className="size-6" />
          </div>
          <div className="flex-1 space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-700 border border-blue-300">
                Pendaftaran Otomatis Google
              </span>
              <span className="text-xs text-muted-foreground font-medium">Peran: Konsumen</span>
            </div>
            <h3 className="text-base font-bold text-gray-900">
              Akun Baru Anda Berhasil Didaftarkan sebagai Konsumen
            </h3>
            <p className="text-xs sm:text-sm text-gray-700 leading-relaxed">
              Halo <strong>{authUser?.name || "Pelanggan"}</strong>, akun Google Anda (<strong>{authUser?.email}</strong>) belum pernah terdaftar di sistem kami sebelumnya. Anda telah didaftarkan secara otomatis sebagai <strong>Konsumen Resmi GASkeun</strong>. Silakan atur alamat pengantaran Anda untuk mulai melihat outlet terdekat dan memesan Bright Gas.
            </p>
          </div>
          <button
            onClick={() => setShowNewGoogleAlert(false)}
            className="text-gray-400 hover:text-gray-700 p-1.5 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer"
            title="Tutup pemberitahuan"
          >
            <RiCloseLine className="size-5" />
          </button>
        </div>
      )}

      <CustomerAccountPortal
        initialTab="info-akun"
        userId={authUser?.id}
        userName={authUser?.name || "Pelanggan Setia"}
        userEmail={authUser?.email || ""}
        userPhone={authUser?.phone || authUser?.no_telepon || ""}
        onOpenNotifications={() => setCurrentNav("notifications")}
      />
    </div>
  );
}
