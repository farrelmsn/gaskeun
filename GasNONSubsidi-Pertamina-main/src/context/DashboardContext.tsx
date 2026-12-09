"use client";

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import {
  fetchAllRegionalAgents,
  fetchAllOutletsEnriched,
  fetchLiveGasEntities,
  fetchAllTicketsEnriched,
  fetchOutletSalesRecordsFromDb,
  subscribeToRealtimeSync,
} from "@/lib/supabaseService";
import type { MitraAgen, Outlet, GasEntity, TicketRecord } from "@/types";
import { ROLE_NAV_ROUTES, ROUTE_TO_NAV } from "@/lib/dashboard-routes";
import { toast } from "sonner";

export type RoleType = "pertamina" | "agen" | "outlet" | "konsumen";

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  dbRole: string;
  phone?: string;
  no_telepon?: string;
}

interface DashboardContextType {
  authUser: AuthenticatedUser | null;
  activeRole: RoleType;
  currentNav: string;
  setCurrentNav: (nav: string) => void;
  currentOutlet: Outlet | null;
  currentAgent: MitraAgen | null;
  outlets: Outlet[];
  mitras: MitraAgen[];
  gasEntities: GasEntity[];
  allTickets: TicketRecord[];
  usersList: any[];
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  loading: boolean;
  isOutletPending: boolean;
  isOutletGated: boolean;
  outletStatus: string | null;
  isAgentPending: boolean;
  isAgentGated: boolean;
  agentStatus: string | null;
  refreshDashboard: () => Promise<void>;
  handleLogout: () => Promise<void>;
}

const DashboardContext = createContext<DashboardContextType | undefined>(undefined);

export function DashboardProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [loading, setLoading] = useState(true);
  const [authUser, setAuthUser] = useState<AuthenticatedUser | null>(null);
  const [activeRole, setActiveRole] = useState<RoleType>("outlet");
  const [currentNav, setCurrentNavState] = useState<string>("overview");
  const [searchQuery, setSearchQuery] = useState("");

  const [mitras, setMitras] = useState<MitraAgen[]>([]);
  const [outlets, setOutlets] = useState<Outlet[]>([]);
  const [gasEntities, setGasEntities] = useState<GasEntity[]>([]);
  const [allTickets, setAllTickets] = useState<TicketRecord[]>([]);
  const [usersList, setUsersList] = useState<any[]>([]);

  const [currentOutlet, setCurrentOutlet] = useState<Outlet | null>(null);
  const [currentAgent, setCurrentAgent] = useState<MitraAgen | null>(null);

  const authUserRef = useRef<AuthenticatedUser | null>(null);
  authUserRef.current = authUser;

  // Sync tab from pathname and URL query param
  useEffect(() => {
    if (ROUTE_TO_NAV[pathname]) {
      setCurrentNavState(ROUTE_TO_NAV[pathname]);
    } else {
      const tab = searchParams.get("tab");
      if (tab) {
        setCurrentNavState(tab);
      }
    }
  }, [pathname, searchParams]);

  const setCurrentNav = useCallback((nav: string) => {
    setCurrentNavState(nav);
  }, []);

  const loadAllData = useCallback(async (userId?: string, roleStr?: string) => {
    try {
      const targetUserId = userId || authUserRef.current?.id;
      const targetRole = roleStr || authUserRef.current?.dbRole;

      const [mList, oList, gList, tList, { data: uData }] = await Promise.all([
        fetchAllRegionalAgents(),
        fetchAllOutletsEnriched(),
        fetchLiveGasEntities(),
        fetchAllTicketsEnriched(),
        supabase.from("users").select("*").order("created_at", { ascending: false }),
        fetchOutletSalesRecordsFromDb(),
      ]);

      setMitras(mList || []);
      setOutlets(oList || []);
      setGasEntities(gList || []);
      setAllTickets(tList || []);
      setUsersList(uData || []);

      if (targetUserId) {
        const myProfile = (uData || []).find((u: any) => String(u.id) === String(targetUserId));
        if (myProfile) {
          setAuthUser((prev) => {
            if (!prev) return null;
            return {
              ...prev,
              name: myProfile.nama_lengkap || prev.name,
              phone: myProfile.no_telepon || prev.phone || "",
              no_telepon: myProfile.no_telepon || prev.no_telepon || "",
              dbRole: myProfile.role || prev.dbRole,
            };
          });
        }

        const effectiveRole = targetRole || myProfile?.role || authUserRef.current?.dbRole || "";
        const rLower = (effectiveRole || "").toLowerCase();
        const curEmail = (authUserRef.current?.email || myProfile?.email || "").toLowerCase();

        if (rLower === "outlet") {
          const matchedOutlet = (oList || []).find(
            (o) =>
              o.user_id === targetUserId ||
              (curEmail && o.email_outlet?.toLowerCase() === curEmail) ||
              (myProfile?.linked_outlet_id && Number(o.outlet_id) === Number(myProfile.linked_outlet_id))
          );
          if (matchedOutlet) {
            setCurrentOutlet(matchedOutlet);
            const parentAg = (mList || []).find((m) => m.mitra_id === matchedOutlet.mitra_id);
            setCurrentAgent(parentAg || null);
          } else {
            setCurrentOutlet(null);
            setCurrentAgent(null);
          }
        } else if (rLower === "agent" || rLower === "agen" || rLower === "mitra") {
          const matchedAgent = (mList || []).find(
            (m) =>
              m.user_id === targetUserId ||
              (curEmail && m.email_agen?.toLowerCase() === curEmail) ||
              (myProfile?.linked_mitra_id && Number(m.mitra_id) === Number(myProfile.linked_mitra_id))
          );
          if (matchedAgent) {
            setCurrentAgent(matchedAgent);
          } else {
            setCurrentAgent(null);
          }
        }
      }
    } catch (err) {
      console.error("Gagal memuat dataset dashboard:", err);
    }
  }, []);

  // Auth & Session Initializer
  useEffect(() => {
    let isMounted = true;

    async function initSession() {
      try {
        setLoading(true);
        const { data: sessionData } = await supabase.auth.getSession();
        const user = sessionData?.session?.user;

        if (!user) {
          router.replace("/login");
          return;
        }

        const [
          { data: profile },
          { data: dbMitra },
          { data: dbOutlet },
        ] = await Promise.all([
          supabase.from("users").select("*").eq("id", user.id).maybeSingle(),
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

        let detectedRole: RoleType = "konsumen";
        let roleStr = profile?.role || user.user_metadata?.role || "Konsumen";

        if (dbMitra && dbMitra.length > 0) {
          detectedRole = "agen";
          roleStr = "Agent";
        } else if (dbOutlet && dbOutlet.length > 0) {
          detectedRole = "outlet";
          roleStr = "Outlet";
        } else {
          const rLower = roleStr.toLowerCase();
          if (rLower === "pertamina" || rLower === "admin" || rLower === "stakeholder") {
            detectedRole = "pertamina";
          } else if (rLower === "agent" || rLower === "agen" || rLower === "mitra") {
            detectedRole = "agen";
          } else if (rLower === "outlet") {
            detectedRole = "outlet";
          } else {
            detectedRole = "konsumen";
          }
        }

        if (!isMounted) return;

        const resolvedPhone =
          profile?.no_telepon ||
          user.user_metadata?.no_telepon ||
          user.user_metadata?.phone ||
          "";

        setActiveRole(detectedRole);
        setAuthUser({
          id: user.id,
          email: user.email || profile?.email || "",
          name:
            profile?.nama_lengkap ||
            user.user_metadata?.nama_lengkap ||
            user.user_metadata?.full_name ||
            (detectedRole === "outlet"
              ? "Mitra Pangkalan"
              : detectedRole === "agen"
              ? "Mitra Agen"
              : "Pelanggan Setia"),
          dbRole: roleStr,
          phone: resolvedPhone,
          no_telepon: resolvedPhone,
        });

        // Default navigation per role if not specified
        if (!searchParams.get("tab")) {
          if (detectedRole === "pertamina") setCurrentNavState("overview");
          else if (detectedRole === "agen") setCurrentNavState("agent-overview");
          else if (detectedRole === "outlet") setCurrentNavState("stock");
          else setCurrentNavState("overview");
        }

        await loadAllData(user.id, roleStr);
      } catch (err) {
        console.error("Error initializing session in DashboardContext:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    void initSession();

    // Subscribe to realtime updates
    const unsubscribe = subscribeToRealtimeSync(() => {
      void loadAllData(authUserRef.current?.id, authUserRef.current?.dbRole);
    });

    const usersChannel = supabase
      .channel("users_profile_changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "users" },
        (payload) => {
          const updatedRow = payload.new as any;
          if (updatedRow && updatedRow.id) {
            setUsersList((prev) =>
              prev.map((u) =>
                String(u.id) === String(updatedRow.id) ? { ...u, ...updatedRow } : u
              )
            );
            setAuthUser((prev) => {
              if (prev && String(prev.id) === String(updatedRow.id)) {
                return {
                  ...prev,
                  name: updatedRow.nama_lengkap || prev.name,
                  phone: updatedRow.no_telepon ?? prev.phone,
                  no_telepon: updatedRow.no_telepon ?? prev.no_telepon,
                  dbRole: updatedRow.role || prev.dbRole,
                };
              }
              return prev;
            });
          }
        }
      )
      .subscribe();

    // Listen to live changes on public.outlet (approvals, rejections, status changes)
    const outletChangesChannel = supabase
      .channel("outlet_status_realtime_changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "outlet" },
        (payload) => {
          const updatedRow = payload.new as any;
          if (updatedRow && updatedRow.outlet_id) {
            setOutlets((prev) =>
              prev.map((o) =>
                Number(o.outlet_id) === Number(updatedRow.outlet_id)
                  ? { ...o, ...updatedRow }
                  : o
              )
            );
            setCurrentOutlet((prev) => {
              if (prev && Number(prev.outlet_id) === Number(updatedRow.outlet_id)) {
                return { ...prev, ...updatedRow };
              }
              return prev;
            });
          }
          void loadAllData(authUserRef.current?.id, authUserRef.current?.dbRole);
        }
      )
      .subscribe();

    // Listen to live changes on public.mitra (agent approvals, status changes)
    const mitraChangesChannel = supabase
      .channel("mitra_status_realtime_changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "mitra" },
        (payload) => {
          const updatedRow = payload.new as any;
          if (updatedRow && updatedRow.mitra_id) {
            setMitras((prev) =>
              prev.map((m) =>
                Number(m.mitra_id) === Number(updatedRow.mitra_id)
                  ? { ...m, ...updatedRow }
                  : m
              )
            );
            setCurrentAgent((prev) => {
              if (prev && Number(prev.mitra_id) === Number(updatedRow.mitra_id)) {
                return { ...prev, ...updatedRow };
              }
              return prev;
            });
          }
          void loadAllData(authUserRef.current?.id, authUserRef.current?.dbRole);
        }
      )
      .subscribe();

    // Android/Mobile browser focus and visibility sync
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void loadAllData(authUserRef.current?.id, authUserRef.current?.dbRole);
      }
    };
    if (typeof window !== "undefined") {
      window.addEventListener("visibilitychange", handleVisibilityChange);
      window.addEventListener("focus", handleVisibilityChange);
    }

    return () => {
      isMounted = false;
      unsubscribe();
      supabase.removeChannel(usersChannel);
      supabase.removeChannel(outletChangesChannel);
      supabase.removeChannel(mitraChangesChannel);
      if (typeof window !== "undefined") {
        window.removeEventListener("visibilitychange", handleVisibilityChange);
        window.removeEventListener("focus", handleVisibilityChange);
      }
    };
  }, [router, loadAllData]);

  const refreshDashboard = useCallback(async () => {
    await loadAllData(authUser?.id, authUser?.dbRole);
  }, [loadAllData, authUser]);

  const handleLogout = useCallback(async () => {
    try {
      await supabase.auth.signOut();
      if (typeof window !== "undefined") {
        localStorage.removeItem("dalva_v2_active_session");
      }
      toast.success("Berhasil Keluar", {
        description: "Sesi kerja Anda telah diakhiri secara aman.",
      });
      window.location.replace("/login");
    } catch (err) {
      console.error("Gagal logout:", err);
      window.location.replace("/login");
    }
  }, [router]);

  // Strict Security & Gating Rule:
  // Only status "Aktif" for Outlet and "Valid" for Agen are granted full operational access.
  // "Pending_Approval", "Ditolak", "Tidak Aktif", or missing profile are strictly gated.
  const isOutletGated =
    activeRole === "outlet" &&
    (!currentOutlet || currentOutlet.status_outlet !== "Aktif");

  const isOutletPending = isOutletGated;
  const outletStatus = currentOutlet?.status_outlet || (activeRole === "outlet" ? "Pending_Approval" : null);

  const isAgentGated =
    activeRole === "agen" &&
    (!currentAgent || currentAgent.status !== "Valid");

  const isAgentPending = isAgentGated;
  const agentStatus = currentAgent?.status || (activeRole === "agen" ? "Baru" : null);

  return (
    <DashboardContext.Provider
      value={{
        authUser,
        activeRole,
        currentNav,
        setCurrentNav,
        currentOutlet,
        currentAgent,
        outlets,
        mitras,
        gasEntities,
        allTickets,
        usersList,
        searchQuery,
        setSearchQuery,
        loading,
        isOutletPending,
        isOutletGated,
        outletStatus,
        isAgentPending,
        isAgentGated,
        agentStatus,
        refreshDashboard,
        handleLogout,
      }}
    >
      {children}
    </DashboardContext.Provider>
  );
}

export function useDashboard() {
  const ctx = useContext(DashboardContext);
  if (!ctx) {
    throw new Error("useDashboard must be used within a DashboardProvider");
  }
  return ctx;
}
