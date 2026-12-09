"use client";

import * as React from "react";
import {
  RiNotification3Line,
  RiMailOpenLine,
  RiMailLine,
  RiCheckDoubleLine,
  RiDeleteBinLine,
  RiArrowRightLine,
  RiInboxLine,
} from "react-icons/ri";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import {
  deleteSystemNotification,
  fetchSystemNotifications,
  getSystemNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  subscribeToRealtimeSync,
} from "@/lib/supabaseService";
import type { NotificationCategory, SystemNotification } from "@/types";

export type NotificationRole = "Pertamina" | "Agent" | "Outlet" | "Konsumen";

const CATEGORY_STYLE: Record<NotificationCategory, string> = {
  Penjualan: "bg-emerald-50 text-emerald-700 border-emerald-200",
  "Stok & Distribusi": "bg-blue-50 text-blue-700 border-blue-200",
  "Jaringan & Outlet": "bg-amber-50 text-amber-800 border-amber-200",
  "Akun & Sistem": "bg-slate-100 text-slate-700 border-slate-200",
  "Pangkalan Binaan": "bg-emerald-50 text-emerald-800 border-emerald-200",
  "Kemitraan Regional": "bg-indigo-50 text-indigo-800 border-indigo-200",
  "Keagenan Regional": "bg-purple-50 text-purple-800 border-purple-200",
};

export function getCategoryLabel(
  category: NotificationCategory,
  role: NotificationRole
): string {
  const map: Record<NotificationRole, Partial<Record<NotificationCategory, string>>> = {
    Pertamina: {
      Penjualan: "Laporan Penjualan",
      "Stok & Distribusi": "Alokasi & Kuota",
      "Jaringan & Outlet": "Jaringan Penyalur",
      "Akun & Sistem": "Audit & Sistem",
    },
    Agent: {
      Penjualan: "Pesanan & Penjualan",
      "Stok & Distribusi": "Dropping & Distribusi",
      "Jaringan & Outlet": "Pangkalan Binaan",
      "Akun & Sistem": "Akun & Sistem",
    },
    Outlet: {
      Penjualan: "Penjualan Retail",
      "Stok & Distribusi": "Restock & Stok Fisik",
      "Akun & Sistem": "Akun & Sistem",
    },
    Konsumen: {
      Penjualan: "Pesanan Saya",
      "Akun & Sistem": "Akun & Layanan",
    },
  };
  return map[role]?.[category] || category;
}

function formatRelative(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return "Baru saja";
  if (min < 60) return `${min} menit lalu`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} jam lalu`;
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatFull(iso: string): string {
  return new Date(iso).toLocaleString("id-ID", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Subscribes to the notification store and re-reads it whenever any
 * mutation is broadcast (same tab, cross tab, or realtime).
 */
export function useSystemNotifications(
  role: NotificationRole,
  entityId?: number | string | null,
  userId?: string | null
) {
  const [items, setItems] = React.useState<SystemNotification[]>(() =>
    getSystemNotifications({ role, entityId, userId })
  );

  const refresh = React.useCallback(async () => {
    const fresh = await fetchSystemNotifications({ role, entityId, userId });
    setItems(fresh);
  }, [role, entityId, userId]);

  React.useEffect(() => {
    refresh();
    const unsubscribe = subscribeToRealtimeSync((payload) => {
      if (!payload?.table || payload.table === "notifications") {
        refresh();
      }
    });
    return unsubscribe;
  }, [refresh]);

  const unreadCount = items.filter((n) => !n.is_read).length;
  return { items, unreadCount, refresh };
}

/* -------------------------------------------------------------------------- */
/* BELL DROPDOWN                                                              */
/* -------------------------------------------------------------------------- */

export function NotificationBell({
  role,
  entityId,
  userId,
  onOpenAll,
  onOpenDetail,
  onNavigate,
}: {
  role: NotificationRole;
  entityId?: number | string | null;
  userId?: string | null;
  onOpenAll: () => void;
  onOpenDetail: (notificationId: string) => void;
  onNavigate: (nav: string) => void;
}) {
  const { items, unreadCount, refresh } = useSystemNotifications(role, entityId, userId);
  const latest = items.slice(0, 5);

  const handleOpen = async (n: SystemNotification) => {
    if (!n.is_read) {
      await markNotificationAsRead(n.notification_id);
      await refresh();
    }
    onOpenDetail(n.notification_id);
  };

  const handleMarkAll = async () => {
    const unreadIds = items.filter((n) => !n.is_read).map((n) => n.notification_id);
    await markAllNotificationsAsRead(role, userId, entityId, unreadIds);
    await refresh();
    toast.success("Semua notifikasi ditandai sudah dibaca");
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="relative p-2 rounded-xl text-slate-600 hover:bg-slate-100 transition-colors outline-hidden cursor-pointer"
        title="Pusat Notifikasi"
      >
        <RiNotification3Line className="size-4.5" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#D92D20] px-1 text-[10px] font-bold text-white shadow-2xs">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        className="w-96 p-2.5 bg-white rounded-xl border border-[#EAECF0] shadow-lg"
      >
        <div className="flex items-center justify-between px-2 py-1.5 border-b border-[#EAECF0] mb-2">
          <span className="text-xs font-bold text-slate-900">Notifikasi</span>
          <div className="flex items-center gap-2">
            <Badge
              variant="outline"
              className={cn(
                "text-[10px] font-bold",
                unreadCount > 0
                  ? "bg-red-50 text-red-700 border-red-200"
                  : "bg-slate-50 text-slate-600 border-slate-200"
              )}
            >
              {unreadCount} belum dibaca
            </Badge>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAll}
                className="text-[10px] font-bold text-[#0037B8] hover:underline cursor-pointer"
              >
                Tandai semua dibaca
              </button>
            )}
          </div>
        </div>

        {latest.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500">
            <RiInboxLine className="size-7 mx-auto mb-1.5 text-slate-300" />
            Belum ada notifikasi.
          </div>
        ) : (
          <div className="flex flex-col gap-1 max-h-96 overflow-y-auto">
            {latest.map((n) => (
              <button
                key={n.notification_id}
                type="button"
                onClick={() => handleOpen(n)}
                className={cn(
                  "w-full text-left p-2.5 rounded-lg border transition cursor-pointer flex flex-col gap-1",
                  n.is_read
                    ? "bg-white border-transparent hover:bg-slate-50"
                    : "bg-blue-50/50 border-blue-100 hover:bg-blue-50"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={cn(
                      "text-[10px] font-bold px-1.5 py-0.5 rounded border",
                      CATEGORY_STYLE[n.category]
                    )}
                  >
                    {getCategoryLabel(n.category, role)}
                  </span>
                  <span className="text-[10px] text-slate-400 shrink-0">
                    {formatRelative(n.created_at)}
                  </span>
                </div>
                <div className="flex items-start gap-1.5">
                  {!n.is_read && (
                    <span className="mt-1.5 size-1.5 rounded-full bg-[#0037B8] shrink-0" />
                  )}
                  <span
                    className={cn(
                      "text-xs line-clamp-2",
                      n.is_read ? "text-slate-600" : "font-bold text-slate-900"
                    )}
                  >
                    {n.title}
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}

        <DropdownMenuSeparator className="bg-[#EAECF0]" />
        <DropdownMenuItem
          onClick={onOpenAll}
          className="justify-center text-xs font-bold text-[#0037B8] cursor-pointer rounded-lg py-1.5"
        >
          Lihat Semua Notifikasi
          <RiArrowRightLine className="size-3.5" />
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/* -------------------------------------------------------------------------- */
/* FULL INBOX PAGE (email-style list + detail pane)                           */
/* -------------------------------------------------------------------------- */

type InboxFilter = "all" | "unread" | NotificationCategory;

const ROLE_INBOX_FILTERS: Record<
  NotificationRole,
  { key: InboxFilter; label: string }[]
> = {
  Konsumen: [
    { key: "all", label: "Semua" },
    { key: "unread", label: "Belum Dibaca" },
    { key: "Penjualan", label: "Pesanan Saya" },
    { key: "Akun & Sistem", label: "Akun & Layanan" },
  ],
  Outlet: [
    { key: "all", label: "Semua" },
    { key: "unread", label: "Belum Dibaca" },
    { key: "Penjualan", label: "Penjualan Retail" },
    { key: "Stok & Distribusi", label: "Restock & Stok Fisik" },
    { key: "Akun & Sistem", label: "Akun & Sistem" },
  ],
  Agent: [
    { key: "all", label: "Semua" },
    { key: "unread", label: "Belum Dibaca" },
    { key: "Penjualan", label: "Pesanan & Penjualan" },
    { key: "Stok & Distribusi", label: "Dropping & Distribusi" },
    { key: "Jaringan & Outlet", label: "Pangkalan Binaan" },
    { key: "Akun & Sistem", label: "Akun & Sistem" },
  ],
  Pertamina: [
    { key: "all", label: "Semua" },
    { key: "unread", label: "Belum Dibaca" },
    { key: "Penjualan", label: "Laporan Penjualan" },
    { key: "Stok & Distribusi", label: "Alokasi & Kuota" },
    { key: "Jaringan & Outlet", label: "Jaringan Penyalur" },
    { key: "Akun & Sistem", label: "Audit & Sistem" },
  ],
};

export function NotificationsPage({
  role,
  entityId,
  userId,
  initialSelectedId,
  onNavigate,
}: {
  role: NotificationRole;
  entityId?: number | string | null;
  userId?: string | null;
  initialSelectedId?: string | null;
  onNavigate: (nav: string) => void;
}) {
  const { items, unreadCount, refresh } = useSystemNotifications(role, entityId, userId);
  const availableFilters =
    ROLE_INBOX_FILTERS[role] || ROLE_INBOX_FILTERS.Pertamina;
  const [filter, setFilter] = React.useState<InboxFilter>("all");
  const [query, setQuery] = React.useState("");
  const [selectedId, setSelectedId] = React.useState<string | null>(
    initialSelectedId ?? null
  );

  React.useEffect(() => {
    if (initialSelectedId) setSelectedId(initialSelectedId);
  }, [initialSelectedId]);

  // Derived active filter: fallback to "all" if current filter is not available for this role
  const activeFilter = availableFilters.some((f) => f.key === filter)
    ? filter
    : "all";

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((n) => {
      if (activeFilter === "unread" && n.is_read) return false;
      if (
        activeFilter !== "all" &&
        activeFilter !== "unread" &&
        n.category !== activeFilter
      )
        return false;
      if (
        q &&
        !`${n.title} ${n.message} ${n.sender_name}`.toLowerCase().includes(q)
      )
        return false;
      return true;
    });
  }, [items, activeFilter, query]);

  const selected = items.find((n) => n.notification_id === selectedId) || null;

  const select = async (n: SystemNotification) => {
    setSelectedId(n.notification_id);
    if (!n.is_read) await markNotificationAsRead(n.notification_id);
  };

  const handleToggleRead = async (n: SystemNotification) => {
    await markNotificationAsRead(n.notification_id, !n.is_read);
    await refresh();
    toast.info(
      n.is_read ? "Ditandai belum dibaca" : "Ditandai sudah dibaca",
      n.title
    );
  };

  const handleDelete = async (n: SystemNotification) => {
    await deleteSystemNotification(n.notification_id);
    if (selectedId === n.notification_id) setSelectedId(null);
    await refresh();
    toast.success("Notifikasi dihapus", n.title);
  };

  const handleMarkAll = async () => {
    const unreadIds = items.filter((n) => !n.is_read).map((n) => n.notification_id);
    await markAllNotificationsAsRead(role, userId, entityId, unreadIds);
    await refresh();
    toast.success("Semua notifikasi ditandai sudah dibaca");
  };

  return (
    <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xs overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-5 border-b border-[#EAECF0]">
        <div>
          <h3 className="font-bold text-base text-[#1D2939]">
            Kotak Masuk Notifikasi
          </h3>
          <p className="text-xs text-slate-500">
            {items.length} notifikasi · {unreadCount} belum dibaca
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={unreadCount === 0}
          onClick={handleMarkAll}
          className="text-xs font-bold rounded-lg gap-1.5"
        >
          <RiCheckDoubleLine className="size-3.5" />
          Tandai Semua Dibaca
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[520px]">
        {/* LIST */}
        <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-[#EAECF0] flex flex-col">
          <div className="p-3 flex flex-col gap-2.5 border-b border-[#EAECF0]">
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari notifikasi..."
              className="h-8.5 text-xs rounded-lg"
            />
            <div className="flex flex-wrap gap-1.5">
              {availableFilters.map((f) => {
                const count =
                  f.key === "all"
                    ? items.length
                    : f.key === "unread"
                    ? unreadCount
                    : items.filter((n) => n.category === f.key).length;

                return (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setFilter(f.key)}
                    className={cn(
                      "px-2.5 py-1 rounded-full text-[11px] font-semibold border transition cursor-pointer flex items-center gap-1.5",
                      activeFilter === f.key
                        ? "bg-[#18181B] text-white border-[#18181B]"
                        : "bg-white text-slate-600 border-[#EAECF0] hover:bg-slate-50"
                    )}
                  >
                    <span>{f.label}</span>
                    <span
                      className={cn(
                        "px-1.5 py-0.2 rounded-full text-[10px] font-medium leading-none",
                        activeFilter === f.key
                          ? "bg-white/20 text-white"
                          : "bg-slate-100 text-slate-500"
                      )}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto max-h-[560px]">
            {filtered.length === 0 ? (
              <div className="p-10 text-center text-xs text-slate-500">
                <RiInboxLine className="size-8 mx-auto mb-2 text-slate-300" />
                Tidak ada notifikasi yang cocok.
              </div>
            ) : (
              filtered.map((n) => (
                <button
                  key={n.notification_id}
                  type="button"
                  onClick={() => select(n)}
                  className={cn(
                    "w-full text-left px-4 py-3 border-b border-[#EAECF0] flex gap-3 transition cursor-pointer",
                    selectedId === n.notification_id
                      ? "bg-slate-100"
                      : n.is_read
                      ? "bg-white hover:bg-slate-50"
                      : "bg-blue-50/40 hover:bg-blue-50"
                  )}
                >
                  <span
                    className={cn(
                      "mt-1.5 size-2 rounded-full shrink-0",
                      n.is_read ? "bg-transparent" : "bg-[#0037B8]"
                    )}
                  />
                  <div className="min-w-0 flex-1 flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          "text-[11px] truncate",
                          n.is_read
                            ? "text-slate-500"
                            : "font-bold text-slate-800"
                        )}
                      >
                        {n.sender_name}
                      </span>
                      <span className="text-[10px] text-slate-400 shrink-0">
                        {formatRelative(n.created_at)}
                      </span>
                    </div>
                    <span
                      className={cn(
                        "text-xs line-clamp-1",
                        n.is_read
                          ? "text-slate-700"
                          : "font-bold text-slate-900"
                      )}
                    >
                      {n.title}
                    </span>
                    <span className="text-[11px] text-slate-500 line-clamp-2">
                      {n.message}
                    </span>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* DETAIL */}
        <div className="lg:col-span-7 p-5 sm:p-6">
          {!selected ? (
            <div className="h-full min-h-[300px] flex flex-col items-center justify-center text-center text-xs text-slate-500 gap-2">
              <RiMailOpenLine className="size-10 text-slate-300" />
              Pilih notifikasi di sebelah kiri untuk melihat detailnya.
            </div>
          ) : (
            <div className="flex flex-col gap-5">
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span
                    className={cn(
                      "text-[11px] font-bold px-2 py-0.5 rounded border",
                      CATEGORY_STYLE[selected.category]
                    )}
                  >
                    {getCategoryLabel(selected.category, role)}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleToggleRead(selected)}
                      className="h-8 text-xs rounded-lg gap-1.5"
                    >
                      {selected.is_read ? (
                        <>
                          <RiMailLine className="size-3.5" /> Tandai Belum Dibaca
                        </>
                      ) : (
                        <>
                          <RiMailOpenLine className="size-3.5" /> Tandai Dibaca
                        </>
                      )}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleDelete(selected)}
                      className="h-8 text-xs rounded-lg gap-1.5 text-red-600 border-red-200 hover:bg-red-50"
                    >
                      <RiDeleteBinLine className="size-3.5" /> Hapus
                    </Button>
                  </div>
                </div>
                <h2 className="text-lg font-bold text-[#1D2939] leading-snug">
                  {selected.title}
                </h2>
                <div className="text-xs text-slate-500">
                  Dari <strong className="text-slate-700">{selected.sender_name}</strong>{" "}
                  ({selected.sender_role}) · {formatFull(selected.created_at)}
                </div>
              </div>

              <p className="text-sm text-slate-700 leading-relaxed">
                {selected.message}
              </p>

              {selected.detail_metadata &&
                Object.keys(selected.detail_metadata).length > 0 && (
                  <div className="rounded-xl border border-[#EAECF0] overflow-hidden">
                    <div className="px-4 py-2 bg-[#F9FAFB] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Detail Notifikasi
                    </div>
                    <dl className="divide-y divide-[#EAECF0]">
                      {Object.entries(selected.detail_metadata).map(([k, v]) => (
                        <div
                          key={k}
                          className="grid grid-cols-3 gap-3 px-4 py-2.5 text-xs"
                        >
                          <dt className="text-slate-500 font-medium">{k}</dt>
                          <dd className="col-span-2 font-semibold text-slate-800">
                            {String(v)}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                )}

              {selected.action_nav && (
                <div>
                  <Button
                    type="button"
                    onClick={() => onNavigate(selected.action_nav!)}
                    className="bg-[#18181B] hover:bg-slate-800 text-white text-xs font-bold rounded-xl h-9 gap-1.5"
                  >
                    {selected.action_label || "Buka Halaman Terkait"}
                    <RiArrowRightLine className="size-3.5" />
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
