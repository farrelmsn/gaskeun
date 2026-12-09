"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { DashboardProvider, useDashboard } from "@/context/DashboardContext";
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarInset,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuGroup,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { NotificationBell } from "@/components/features/notification-center";
import {
  RiDashboardLine,
  RiStore2Line,
  RiGasStationLine,
  RiExchangeDollarLine,
  RiFileExcel2Line,
  RiTruckLine,
  RiCheckboxCircleLine,
  RiShieldCheckLine,
  RiUserSettingsLine,
  RiTimeLine,
  RiCloseCircleLine,
  RiProhibitedLine,
  RiLockLine,
  RiErrorWarningLine,
  RiNotification3Line,
  RiSettings4Line,
  RiLogoutBoxRLine,
  RiSearchLine,
  RiMapPinLine,
  RiBuilding2Line,
  RiHistoryLine,
  RiArrowDownSLine,
} from "react-icons/ri";
import { toast } from "sonner";
import { ROLE_NAV_ROUTES, ROUTE_TO_NAV } from "@/lib/dashboard-routes";

const MENU_TITLES: Record<string, string> = {
  // Pertamina
  overview: "Dashboard",
  "macro-map": "Peta Persebaran Jaringan",
  "manage-agents": "Data Agen Regional",
  "manage-outlets": "Data Outlet",
  "sales-report": "Laporan Penjualan Retail",
  audit: "Audit & Database Penyalur",
  accounts: "Kelola Akun & Hak Akses",

  // Agen
  "agent-overview": "Dashboard",
  "sub-outlets": "Outlet Binaan & Peta",
  "stock-transfer": "Transfer Stok DO ke Outlet",
  "outlet-requests": "Permintaan Stok Masuk",
  approvals: "Approval Outlet Baru",
  "agent-sales-report": "Laporan Penjualan Wilayah",

  // Outlet
  stock: "Dashboard",
  "stock-requests": "Permintaan Stok ke Agen",
  "excel-notes": "Import Laporan Penjualan",
  "outlet-sales-report": "Laporan Penjualan",

  // Shared
  notifications: "Kotak Notifikasi",
  settings: "Pengaturan Akun & Profil",
  profile: "Profil & Titik Peta",
};

function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    authUser,
    activeRole,
    currentNav,
    setCurrentNav,
    currentOutlet,
    currentAgent,
    isOutletPending,
    isAgentPending,
    agentStatus,
    searchQuery,
    setSearchQuery,
    loading,
    handleLogout,
  } = useDashboard();

  // Guard: Protect routes strictly by user role (e.g. outlet cannot access /dashboard/agen or /dashboard/pertamina)
  // Hook MUST be called at top before any early return to strictly follow React Rules of Hooks
  React.useEffect(() => {
    if (loading || !activeRole || pathname === "/dashboard") return;
    const isShared =
      pathname === "/dashboard/settings" ||
      pathname === "/dashboard/notifications" ||
      pathname === "/dashboard/profile";
    const targetRoute = `/dashboard/${activeRole}`;
    if (pathname.startsWith("/dashboard/") && !isShared && !pathname.startsWith(targetRoute)) {
      router.replace(targetRoute);
    }
  }, [loading, activeRole, pathname, router]);

  const [greeting, setGreeting] = React.useState<string>("Selamat Datang");

  React.useEffect(() => {
    const hour = new Date().getHours();
    if (hour >= 4 && hour < 11) {
      setGreeting("Selamat Pagi");
    } else if (hour >= 11 && hour < 15) {
      setGreeting("Selamat Siang");
    } else if (hour >= 15 && hour < 18) {
      setGreeting("Selamat Sore");
    } else {
      setGreeting("Selamat Malam");
    }
  }, []);

  // If root /dashboard dispatcher route: render children directly
  if (pathname === "/dashboard") {
    return <>{children}</>;
  }

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-4">
        <div className="bg-white p-8 rounded-2xl border border-[#EAECF0] shadow-xs flex flex-col items-center space-y-3 max-w-sm w-full text-center">
          <div className="size-9 border-2 border-[#0037B8] border-t-transparent rounded-full animate-spin" />
          <p className="text-xs font-semibold text-slate-700">Memverifikasi Hak Akses...</p>
        </div>
        <div className="hidden" aria-hidden="true">
          {children}
        </div>
      </div>
    );
  }

  const isShared =
    pathname === "/dashboard/settings" ||
    pathname === "/dashboard/notifications" ||
    pathname === "/dashboard/profile";

  // Prevent flash of unauthorized dashboard content during redirect
  if (pathname.startsWith("/dashboard/") && !isShared && !pathname.startsWith(`/dashboard/${activeRole}`)) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-4">
        <div className="bg-white p-8 rounded-2xl border border-[#EAECF0] shadow-xs flex flex-col items-center space-y-3 max-w-sm w-full text-center">
          <div className="size-9 border-2 border-[#0037B8] border-t-transparent rounded-full animate-spin" />
          <p className="text-xs font-semibold text-slate-700">Mengalihkan ke Dashboard Anda...</p>
        </div>
        <div className="hidden" aria-hidden="true">
          {children}
        </div>
      </div>
    );
  }

  // Consumer Portal has dedicated clean shell
  if (activeRole === "konsumen") {
    return (
      <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
        <header className="sticky top-0 z-40 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-[#EAECF0] bg-white/95 px-4 sm:px-6 backdrop-blur-md shadow-xs">
          <div className="flex items-center gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white border border-slate-200 p-1 shadow-2xs">
              <Image
                src="/images/logo.png"
                alt="Logo GASkeun"
                width={36}
                height={36}
                className="size-7 object-contain"
              />
            </div>
            <div className="flex flex-col">
              <span className="font-extrabold text-sm text-[#A94064] tracking-tight">
                GAS<span className="text-black">keun</span>
              </span>
              <span className="text-[10px] text-slate-500 font-medium">
                Portal Konsumen Bright Gas
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <NotificationBell
              role="Konsumen"
              entityId={authUser?.id}
              userId={authUser?.id}
              onOpenAll={() => setCurrentNav("notifications")}
              onOpenDetail={() => setCurrentNav("notifications")}
              onNavigate={(nav) => setCurrentNav(nav)}
            />
            <button
              onClick={handleLogout}
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer"
            >
              <RiLogoutBoxRLine className="size-3.5 text-slate-500" /> Keluar
            </button>
          </div>
        </header>
        <main className="flex-1">{children}</main>
      </div>
    );
  }

  const activeNav = ROUTE_TO_NAV[pathname] || currentNav;

  const normalizedPath = pathname.replace(/\/$/, "");
  const isDashboardOverview = [
    "/dashboard",
    "/dashboard/pertamina",
    "/dashboard/agen",
    "/dashboard/outlet",
  ].includes(normalizedPath);

  const getGreetingMeta = () => {
    if (activeRole === "outlet") {
      return {
        name: currentOutlet?.nama_outlet || authUser?.name || "Mitra Pangkalan",
        badge: "Stok & Operasional Pangkalan",
        subtitle: currentOutlet
          ? `Pangkalan Binaan ${currentOutlet.nama_agen || "Agen Resmi"} · Kecamatan ${currentOutlet.kecamatan || "Bandung Raya"}`
          : "Pencatatan persediaan tabung Bright Gas, penjualan harian, dan layanan pesan antar.",
      };
    }
    if (activeRole === "agen") {
      if (isAgentPending) {
        const aStatus = currentAgent?.status || "Baru";
        return {
          name: currentAgent?.nama_manager
            ? `${currentAgent.nama_manager} (${currentAgent.nama_agen})`
            : currentAgent?.nama_agen || authUser?.name || "Mitra Agen",
          badge:
            aStatus === "Baru"
              ? "Menunggu Persetujuan Pertamina"
              : aStatus === "Perlu Review"
              ? "Perlu Perbaikan Data"
              : "Kemitraan Non-Aktif",
          subtitle:
            aStatus === "Baru"
              ? "Pendaftaran agen sedang dalam proses verifikasi & uji kelayakan oleh Manajemen Pertamina. Seluruh fitur operasional gudang dibekukan sementara."
              : aStatus === "Perlu Review"
              ? "Manajemen Pertamina meminta perbaikan data profil/dokumen keagenan Anda. Silakan periksa catatan verifikasi."
              : "Status kemitraan agen sedang dibekukan atau dinonaktifkan.",
        };
      }
      return {
        name: currentAgent?.nama_manager
          ? `${currentAgent.nama_manager} (${currentAgent.nama_agen})`
          : currentAgent?.nama_agen || authUser?.name || "Distributor Regional",
        badge: "Ringkasan Gudang Agen",
        subtitle:
          "Kontrol stok gudang induk, persetujuan permohonan pangkalan baru di wilayah Anda, serta pemantauan jaringan pangkalan binaan.",
      };
    }
    return {
      name: authUser?.name || "Pejabat Pengawas Pertamina",
      badge: "Ringkasan Penyaluran Wilayah",
      subtitle:
        "Monitoring jaringan penyalur, kepatuhan agen & pangkalan, serta pengawasan distribusi LPG Non-Subsidi se-Bandung Raya.",
    };
  };

  const greetingMeta = getGreetingMeta();

  // Management Dashboards (Pertamina, Agen, Outlet)
  const handleNavClick = (nav: string) => {
    if (activeRole === "outlet" && isOutletPending && nav !== "settings" && nav !== "profile" && nav !== "stock") {
      const status = currentOutlet?.status_outlet;
      let msg = "Akun outlet Anda masih berstatus Menunggu Verifikasi Agen Pembina Regional. Fitur operasional dibekukan sementara.";
      if (status === "Ditolak") {
        msg = "Pendaftaran pangkalan Anda tidak disetujui (Ditolak). Akses ke fitur operasional tidak diizinkan.";
      } else if (status === "Tidak Aktif") {
        msg = "Pangkalan ini berstatus Tidak Aktif. Akses ke fitur operasional dinonaktifkan.";
      }
      toast.warning("Akses Dibatasi", {
        description: msg,
      });
      return;
    }
    if (
      activeRole === "agen" &&
      isAgentPending &&
      nav !== "settings" &&
      nav !== "profile" &&
      nav !== "agent-overview"
    ) {
      const status = currentAgent?.status || "Baru";
      let msg =
        "Akun keagenan Anda masih berstatus Menunggu Persetujuan Pertamina (Baru). Seluruh fitur operasional gudang dibekukan sementara.";
      if (status === "Perlu Review") {
        msg =
          "Berkas keagenan Anda perlu perbaikan (Perlu Review). Silakan periksa catatan dan lengkapi profil Anda.";
      } else if (status === "Tidak Aktif") {
        msg = "Kemitraan keagenan ini berstatus Tidak Aktif. Akses operasional dinonaktifkan.";
      }
      toast.warning("Akses Dibatasi", {
        description: msg,
      });
      return;
    }
    if (nav === "settings" || nav === "profile") {
      router.push("/dashboard/settings");
      return;
    }
    if (nav === "notifications") {
      router.push("/dashboard/notifications");
      return;
    }
    const resolvedNav = activeRole === "outlet" && nav === "sales-report" ? "outlet-sales-report" : nav;
    const targetRoute = ROLE_NAV_ROUTES[resolvedNav] || `/dashboard/${activeRole}`;
    setCurrentNav(resolvedNav);
    router.push(targetRoute);
  };

  return (
    <SidebarProvider defaultOpen>
      <Sidebar collapsible="icon" className="border-r border-[#EAECF0] bg-white">
        {/* BRAND HEADER */}
        <SidebarHeader className="border-b border-[#EAECF0] h-14 justify-center bg-white px-3.5 group-data-[collapsible=icon]:px-0 group-data-[collapsible=icon]:items-center box-border">
          <div className="flex items-center justify-between w-full group-data-[collapsible=icon]:justify-center">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white border border-slate-100 p-1 shadow-2xs">
                <Image
                  src="/images/logo.png"
                  alt="Logo GASkeun"
                  width={38}
                  height={38}
                  className="size-8 object-contain"
                />
              </div>
              <div className="h-7 w-[1px] bg-slate-200 shrink-0 group-data-[collapsible=icon]:hidden" />
              <div className="flex flex-col overflow-hidden group-data-[collapsible=icon]:hidden">
                <span className="font-extrabold text-[15px] leading-tight tracking-tight truncate">
                  <span className="text-[#A94064]">GAS</span>
                  <span className="text-black">keun</span>
                </span>
                <span className="text-[11px] font-medium text-slate-400 leading-tight">
                  Dashboard
                </span>
              </div>
            </div>
            <span className="shrink-0 px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200/60 text-[10px] font-semibold text-slate-500 group-data-[collapsible=icon]:hidden">
              V2.0
            </span>
          </div>
        </SidebarHeader>

        {/* SIDEBAR NAVIGATION */}
        <SidebarContent className="px-2 py-3 bg-white group-data-[collapsible=icon]:px-1 group-data-[collapsible=icon]:py-2">
          {/* 1. PERTAMINA HQ MENU */}
          {activeRole === "pertamina" && (
            <SidebarGroup>
              <div className="flex items-center justify-between px-2 mb-1 group-data-[collapsible=icon]:hidden">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  DASHBOARD
                </span>
              </div>
              <SidebarGroupContent>
                <SidebarMenu className="space-y-1">
                  <SidebarMenuItem>
                    <Link href="/dashboard/pertamina">
                      <SidebarMenuButton
                        isActive={activeNav === "overview"}
                        className="cursor-pointer"
                      >
                        <RiDashboardLine />
                        <span>Dashboard</span>
                      </SidebarMenuButton>
                    </Link>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <Link href="/dashboard/pertamina/map">
                      <SidebarMenuButton
                        isActive={activeNav === "macro-map"}
                        className="cursor-pointer"
                      >
                        <RiMapPinLine />
                        <span>Peta Persebaran Jaringan</span>
                      </SidebarMenuButton>
                    </Link>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <Link href="/dashboard/pertamina/agents">
                      <SidebarMenuButton
                        isActive={activeNav === "manage-agents"}
                        className="cursor-pointer"
                      >
                        <RiBuilding2Line />
                        <span>Data Agen Regional</span>
                      </SidebarMenuButton>
                    </Link>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <Link href="/dashboard/pertamina/outlets">
                      <SidebarMenuButton
                        isActive={activeNav === "manage-outlets"}
                        className="cursor-pointer"
                      >
                        <RiStore2Line />
                        <span>Data Outlet</span>
                      </SidebarMenuButton>
                    </Link>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <Link href="/dashboard/pertamina/sales-report">
                      <SidebarMenuButton
                        isActive={activeNav === "sales-report"}
                        className="cursor-pointer"
                      >
                        <RiExchangeDollarLine />
                        <span>Laporan Penjualan Retail</span>
                      </SidebarMenuButton>
                    </Link>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <Link href="/dashboard/pertamina/audit">
                      <SidebarMenuButton
                        isActive={activeNav === "audit"}
                        className="cursor-pointer"
                      >
                        <RiShieldCheckLine />
                        <span>Audit & Database</span>
                      </SidebarMenuButton>
                    </Link>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <Link href="/dashboard/pertamina/accounts">
                      <SidebarMenuButton
                        isActive={activeNav === "accounts"}
                        className="cursor-pointer"
                      >
                        <RiUserSettingsLine />
                        <span>Kelola Akun & Hak Akses</span>
                      </SidebarMenuButton>
                    </Link>
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          )}

          {/* 2. AGENT REGIONAL MENU */}
          {activeRole === "agen" && (
            <SidebarGroup>
              <SidebarGroupLabel className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-2 mb-1">
                Operasional Gudang & Outlet
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu className="space-y-1">
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      isActive={activeNav === "agent-overview"}
                      onClick={() => handleNavClick("agent-overview")}
                      className="cursor-pointer"
                    >
                      <RiDashboardLine />
                      <span>
                        {!currentAgent
                          ? "Pendaftaran Agen"
                          : currentAgent.status === "Baru"
                          ? "Status Pendaftaran"
                          : currentAgent.status === "Perlu Review"
                          ? "Status Review"
                          : currentAgent.status === "Tidak Aktif"
                          ? "Status Kemitraan"
                          : "Dashboard"}
                      </span>
                      {isAgentPending && (
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5 ml-auto ${
                            currentAgent?.status === "Perlu Review"
                              ? "bg-amber-100 text-amber-800"
                              : currentAgent?.status === "Tidak Aktif"
                              ? "bg-slate-200 text-slate-700"
                              : "bg-yellow-100 text-yellow-800"
                          }`}
                        >
                          {currentAgent?.status === "Perlu Review" ? (
                            <>
                              <RiErrorWarningLine className="size-2.5" /> Review
                            </>
                          ) : currentAgent?.status === "Tidak Aktif" ? (
                            <>
                              <RiProhibitedLine className="size-2.5" /> Non-Aktif
                            </>
                          ) : (
                            <>
                              <RiTimeLine className="size-2.5" /> Pending
                            </>
                          )}
                        </span>
                      )}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      isActive={activeNav === "sub-outlets"}
                      onClick={() => handleNavClick("sub-outlets")}
                      className={isAgentPending ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}
                    >
                      <RiStore2Line />
                      <span>Outlet Binaan</span>
                      {isAgentPending && <RiLockLine className="size-3 text-slate-400 ml-auto" />}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      isActive={activeNav === "stock-transfer"}
                      onClick={() => handleNavClick("stock-transfer")}
                      className={isAgentPending ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}
                    >
                      <RiTruckLine />
                      <span>Transfer Stok DO</span>
                      {isAgentPending && <RiLockLine className="size-3 text-slate-400 ml-auto" />}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      isActive={activeNav === "outlet-requests"}
                      onClick={() => handleNavClick("outlet-requests")}
                      className={isAgentPending ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}
                    >
                      <RiHistoryLine />
                      <span>Permintaan Stok Masuk</span>
                      {isAgentPending && <RiLockLine className="size-3 text-slate-400 ml-auto" />}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      isActive={activeNav === "approvals"}
                      onClick={() => handleNavClick("approvals")}
                      className={isAgentPending ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}
                    >
                      <RiCheckboxCircleLine />
                      <span>Approval Outlet Baru</span>
                      {isAgentPending && <RiLockLine className="size-3 text-slate-400 ml-auto" />}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      isActive={activeNav === "agent-sales-report"}
                      onClick={() => handleNavClick("agent-sales-report")}
                      className={isAgentPending ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}
                    >
                      <RiExchangeDollarLine />
                      <span>Laporan Penjualan Wilayah</span>
                      {isAgentPending && <RiLockLine className="size-3 text-slate-400 ml-auto" />}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          )}

          {/* 3. OUTLET / PANGKALAN MENU */}
          {activeRole === "outlet" && (
            <SidebarGroup>
              <SidebarGroupLabel className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-2 mb-1">
                Operasional Outlet
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu className="space-y-1">
                  {/* Status / Stock Overview */}
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      isActive={activeNav === "stock"}
                      onClick={() => handleNavClick("stock")}
                      className="cursor-pointer"
                    >
                      <RiDashboardLine />
                      <span>
                        {!currentOutlet
                          ? "Registrasi Pangkalan"
                          : currentOutlet.status_outlet === "Pending_Approval"
                          ? "Status Pendaftaran"
                          : currentOutlet.status_outlet === "Ditolak"
                          ? "Status Pengajuan"
                          : currentOutlet.status_outlet === "Tidak Aktif"
                          ? "Status Akun"
                          : "Dashboard"}
                      </span>
                      {isOutletPending && (
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5 ml-auto ${
                            currentOutlet?.status_outlet === "Ditolak"
                              ? "bg-rose-100 text-rose-800"
                              : currentOutlet?.status_outlet === "Tidak Aktif"
                              ? "bg-slate-200 text-slate-700"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {currentOutlet?.status_outlet === "Ditolak" ? (
                            <>
                              <RiCloseCircleLine className="size-2.5" /> Ditolak
                            </>
                          ) : currentOutlet?.status_outlet === "Tidak Aktif" ? (
                            <>
                              <RiProhibitedLine className="size-2.5" /> Non-Aktif
                            </>
                          ) : (
                            <>
                              <RiTimeLine className="size-2.5" /> Pending
                            </>
                          )}
                        </span>
                      )}
                    </SidebarMenuButton>
                  </SidebarMenuItem>

                  {/* Restock Requests */}
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      isActive={activeNav === "stock-requests"}
                      onClick={() => handleNavClick("stock-requests")}
                      className={isOutletPending ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}
                    >
                      <RiTruckLine />
                      <span>Permintaan Stok Agen</span>
                      {isOutletPending && <RiLockLine className="size-3 text-slate-400 ml-auto" />}
                    </SidebarMenuButton>
                  </SidebarMenuItem>

                  {/* Import Excel */}
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      isActive={activeNav === "excel-notes"}
                      onClick={() => handleNavClick("excel-notes")}
                      className={isOutletPending ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}
                    >
                      <RiFileExcel2Line />
                      <span>Import Laporan Penjualan</span>
                      {isOutletPending && <RiLockLine className="size-3 text-slate-400 ml-auto" />}
                    </SidebarMenuButton>
                  </SidebarMenuItem>

                  {/* Sales Report */}
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      isActive={activeNav === "outlet-sales-report" || pathname === "/dashboard/outlet/reports"}
                      onClick={() => handleNavClick("outlet-sales-report")}
                      className={isOutletPending ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}
                    >
                      <RiExchangeDollarLine />
                      <span>Laporan Penjualan</span>
                      {isOutletPending && <RiLockLine className="size-3 text-slate-400 ml-auto" />}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          )}

          {/* SHARED SETTINGS & NOTIFICATIONS GROUP */}
          <SidebarGroup className="mt-4">
            <SidebarGroupLabel className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-2 mb-1">
              Akun & Sistem
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="space-y-1">
                <SidebarMenuItem>
                  <SidebarMenuButton
                    isActive={pathname === "/dashboard/notifications"}
                    onClick={() => handleNavClick("notifications")}
                    className={
                      activeRole === "outlet" && isOutletPending
                        ? "opacity-50 cursor-not-allowed"
                        : "cursor-pointer"
                    }
                  >
                    <RiNotification3Line />
                    <span>Kotak Notifikasi</span>
                    {activeRole === "outlet" && isOutletPending && (
                      <RiLockLine className="size-3 text-slate-400 ml-auto" />
                    )}
                  </SidebarMenuButton>
                </SidebarMenuItem>

                <SidebarMenuItem>
                  <SidebarMenuButton
                    isActive={pathname === "/dashboard/settings" || pathname === "/dashboard/profile"}
                    onClick={() => handleNavClick("settings")}
                    className="cursor-pointer"
                  >
                    <RiSettings4Line />
                    <span>{activeRole === "outlet" ? "Profil & Titik Peta" : "Pengaturan Akun"}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>

      {/* INSET SHELL (TOPBAR + CHILDREN) */}
      <SidebarInset className="bg-[#F8FAFC]">
        <header className="sticky top-0 z-40 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-[#EAECF0] bg-white px-4 box-border">
          <div className="flex items-center gap-3 h-full">
            <SidebarTrigger className="cursor-pointer" />
            <div className="w-[1px] h-5 bg-[#EAECF0] shrink-0" />
            <h2 className="text-xs sm:text-sm font-bold text-[#1D2939] tracking-tight leading-none">
              {pathname === "/dashboard/notifications"
                ? "Kotak Notifikasi"
                : pathname === "/dashboard/settings" || pathname === "/dashboard/profile"
                ? "Pengaturan Akun & Profil"
                : activeRole === "outlet" && isOutletPending && activeNav === "stock"
                ? currentOutlet?.status_outlet === "Ditolak"
                  ? "Status Pengajuan Pangkalan"
                  : currentOutlet?.status_outlet === "Tidak Aktif"
                  ? "Status Kemitraan Pangkalan"
                  : "Status Pendaftaran Pangkalan"
                : MENU_TITLES[activeNav] || "Dashboard"}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            {/* Search Input (Desktop) */}
            <div className="relative hidden md:block w-52 lg:w-64">
              <RiSearchLine className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-slate-400" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari data..."
                className="pl-8.5 h-8 text-xs bg-slate-50 border-[#EAECF0] rounded-lg focus-visible:ring-1 focus-visible:ring-[#18181B]"
              />
            </div>

            {/* Notification Bell */}
            <NotificationBell
              role={activeRole === "agen" ? "Agent" : activeRole === "outlet" ? "Outlet" : "Pertamina"}
              entityId={
                activeRole === "agen"
                  ? currentAgent?.mitra_id
                  : activeRole === "outlet"
                  ? currentOutlet?.outlet_id
                  : authUser?.id
              }
              userId={authUser?.id}
              onOpenAll={() => router.push("/dashboard/notifications")}
              onOpenDetail={() => router.push("/dashboard/notifications")}
              onNavigate={(nav) => handleNavClick(nav)}
            />

            {/* User Profile Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger className="flex items-center gap-2 pl-2 pr-1.5 py-1 rounded-xl hover:bg-slate-100 transition border border-transparent hover:border-slate-200 outline-none cursor-pointer text-left">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#0037B8]/10 text-[#0037B8] font-bold text-xs ring-1 ring-[#0037B8]/20">
                  {(authUser?.name || "U").slice(0, 2).toUpperCase()}
                </div>
                <div className="hidden sm:flex flex-col text-left overflow-hidden max-w-[140px]">
                  <span className="text-xs font-bold text-slate-800 truncate leading-tight">
                    {authUser?.name || "Pengguna"}
                  </span>
                  <span className="text-[10px] font-semibold text-slate-500 truncate capitalize">
                    {authUser?.dbRole || activeRole}
                  </span>
                </div>
                <RiArrowDownSLine className="size-4 text-slate-400" />
              </DropdownMenuTrigger>

              <DropdownMenuContent align="end" className="w-56 p-1.5 shadow-lg rounded-xl border border-[#EAECF0] bg-white">
                <DropdownMenuLabel className="px-2.5 py-2 font-normal">
                  <div className="flex flex-col space-y-1">
                    <p className="text-xs font-bold text-slate-900 leading-none truncate">
                      {authUser?.name || "Pengguna"}
                    </p>
                    <p className="text-[11px] text-slate-500 leading-none truncate">
                      {authUser?.email || "-"}
                    </p>
                    <div className="pt-1">
                      <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                        {authUser?.dbRole || activeRole}
                      </span>
                    </div>
                  </div>
                </DropdownMenuLabel>

                <DropdownMenuSeparator className="my-1 bg-[#EAECF0]" />

                <DropdownMenuGroup>
                  <DropdownMenuItem
                    onClick={() => router.push("/dashboard/settings")}
                    className="cursor-pointer gap-2 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
                  >
                    <RiSettings4Line className="size-4 text-slate-500" />
                    <span>Pengaturan Akun & Profil</span>
                  </DropdownMenuItem>

                  <DropdownMenuItem
                    onClick={() => router.push("/dashboard/notifications")}
                    className="cursor-pointer gap-2 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
                  >
                    <RiNotification3Line className="size-4 text-slate-500" />
                    <span>Kotak Notifikasi</span>
                  </DropdownMenuItem>
                </DropdownMenuGroup>

                <DropdownMenuSeparator className="my-1 bg-[#EAECF0]" />

                <DropdownMenuItem
                  variant="destructive"
                  onClick={handleLogout}
                  className="cursor-pointer gap-2 py-2 text-xs font-medium text-red-600 hover:bg-red-50 rounded-lg"
                >
                  <RiLogoutBoxRLine className="size-4 text-red-500" />
                  <span>Keluar dari Sistem</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* MAIN PAGE VIEW */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full space-y-6">
          {isDashboardOverview && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-xl border border-[#EAECF0] shadow-2xs">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-lg sm:text-xl font-bold text-[#1D2939] tracking-tight">
                    {greeting},{" "}
                    <span className="text-[#0037B8]">
                      {greetingMeta.name}
                    </span>{" "}
                    👋
                  </h1>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-800 border border-slate-200">
                    {greetingMeta.badge}
                  </span>
                </div>
                <p className="text-xs text-slate-500 font-normal">
                  {greetingMeta.subtitle}
                </p>
              </div>
            </div>
          )}
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <React.Suspense
      fallback={
        <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
          <div className="size-8 rounded-full border-2 border-slate-200 border-t-[#0037B8] animate-spin" />
        </div>
      }
    >
      <DashboardProvider>
        <DashboardShell>{children}</DashboardShell>
      </DashboardProvider>
    </React.Suspense>
  );
}
