"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  RiHome4Line,
  RiHome4Fill,
  RiStore2Line,
  RiStore2Fill,
  RiMapPinRangeLine,
  RiMapPinRangeFill,
  RiCustomerService2Line,
  RiCustomerService2Fill,
  RiUser3Line,
  RiUser3Fill,
} from "react-icons/ri";
import { supabase, isSupabaseConfigured } from "@/lib/supabaseClient";
import { cn } from "@/lib/utils";

export function BottomNav() {
  const pathname = usePathname();
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    let isMounted = true;
    if (typeof window !== "undefined") {
      const localToken = localStorage.getItem("dalva_v2_active_session");
      if (localToken && isMounted) {
        setIsLoggedIn(true);
      }
    }

    if (!isSupabaseConfigured) return;

    supabase.auth
      .getSession()
      .then(({ data: { session } }) => {
        if (!isMounted) return;
        setIsLoggedIn(Boolean(session?.user));
      })
      .catch(() => {});

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!isMounted) return;
      setIsLoggedIn(Boolean(session?.user));
    });

    return () => {
      isMounted = false;
      authListener?.subscription.unsubscribe();
    };
  }, []);

  const navItems = [
    {
      label: "Beranda",
      href: "/",
      icon: RiHome4Line,
      activeIcon: RiHome4Fill,
      isActive: pathname === "/",
    },
    {
      label: "Katalog",
      href: "/search",
      icon: RiStore2Line,
      activeIcon: RiStore2Fill,
      isActive: pathname.startsWith("/search"),
    },
    {
      label: "Peta Outlet",
      href: "/map",
      icon: RiMapPinRangeLine,
      activeIcon: RiMapPinRangeFill,
      isActive: pathname.startsWith("/map"),
    },
    {
      label: "Bantuan",
      href: "/help",
      icon: RiCustomerService2Line,
      activeIcon: RiCustomerService2Fill,
      isActive: pathname.startsWith("/help"),
    },
    {
      label: isLoggedIn ? "Akun" : "Masuk",
      href: isLoggedIn ? "/dashboard" : "/login",
      icon: RiUser3Line,
      activeIcon: RiUser3Fill,
      isActive: pathname.startsWith("/dashboard") || pathname.startsWith("/login"),
    },
  ];

  return (
    <nav
      aria-label="Mobile Navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-t border-slate-200/90 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] px-2 pt-1.5 pb-[max(0.6rem,env(safe-area-inset-bottom))]"
    >
      <div className="max-w-md mx-auto grid grid-cols-5 items-center">
        {navItems.map((item) => {
          const ActiveIcon = item.activeIcon;
          const InactiveIcon = item.icon;
          const active = item.isActive;

          return (
            <Link
              key={item.label}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center py-1 px-1 rounded-xl transition-all duration-200 relative group select-none",
                active
                  ? "text-[#0037B8] font-bold"
                  : "text-slate-500 hover:text-slate-900 font-medium"
              )}
            >
              <div
                className={cn(
                  "p-1 rounded-xl transition-all duration-200 flex items-center justify-center",
                  active ? "bg-blue-50/90 text-[#0037B8] scale-105" : "group-hover:bg-slate-100"
                )}
              >
                {active ? (
                  <ActiveIcon className="size-5 shrink-0" />
                ) : (
                  <InactiveIcon className="size-5 shrink-0" />
                )}
              </div>
              <span
                className={cn(
                  "text-[10px] tracking-tight mt-0.5 truncate max-w-full leading-tight",
                  active ? "text-[#0037B8] font-bold" : "text-slate-500"
                )}
              >
                {item.label}
              </span>
              {active && (
                <span className="w-1.5 h-1.5 rounded-full bg-[#0037B8] absolute -top-0.5" />
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
