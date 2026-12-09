"use client";

import React, { useState, useEffect, Suspense } from "react";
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
  RiErrorWarningLine,
} from "react-icons/ri";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/lib/supabaseClient";

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Form states
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loginMethod, setLoginMethod] = useState<"none" | "google" | "email">("none");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Backward compatibility & redirect for registration parameters
  useEffect(() => {
    const modeParam = searchParams.get("mode");
    const registeredVia = searchParams.get("registered_via");
    const roleParam = searchParams.get("role");

    if (modeParam === "register" || registeredVia === "google") {
      const q = new URLSearchParams();
      if (registeredVia) q.set("registered_via", registeredVia);
      if (roleParam) q.set("role", roleParam);
      router.replace(`/register?${q.toString()}`);
      return;
    }

    // Check if user is already logged in
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (session?.user) {
        window.location.replace("/dashboard");
      }
    });
  }, [searchParams, router]);

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsLoading(true);
    setLoginMethod("email");

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error || !data.user) {
        setErrorMsg(
          error?.message === "Invalid login credentials"
            ? "Email atau kata sandi tidak sesuai. Silakan periksa kembali."
            : error?.message || "Gagal masuk ke portal."
        );
        setIsLoading(false);
        return;
      }

      // Check active state
      const { data: profile } = await supabase
        .from("users")
        .select("role, is_active")
        .eq("id", data.user.id)
        .maybeSingle();

      if (profile && profile.is_active === false) {
        await supabase.auth.signOut();
        setErrorMsg("Akun ini sedang dinonaktifkan oleh Administrator Pertamina.");
        setIsLoading(false);
        return;
      }

      // Hard redirect to dashboard so entire layout and role router reload cleanly
      window.location.replace("/dashboard");
    } catch (err: any) {
      setErrorMsg(err?.message || "Terjadi kesalahan koneksi autentikasi.");
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setErrorMsg(null);
    setIsLoading(true);
    setLoginMethod("google");

    try {
      const roleParam = searchParams.get("role");
      const intent = (roleParam || "login").toLowerCase();

      const origin = typeof window !== "undefined" ? window.location.origin : "";
      const redirectUrl = `${origin}/auth/callback?intent=${encodeURIComponent(intent)}`;

      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: redirectUrl,
          queryParams: {
            access_type: "offline",
            prompt: "consent",
            intent: intent,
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

  return (
    <div suppressHydrationWarning className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center py-6 sm:py-10 px-3 sm:px-6 lg:px-8">
      {/* Back to Home Button */}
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
                alt="GASkeun Logo"
                width={180}
                height={48}
                className="mx-auto h-25 w-auto object-contain"
              />
            </Link>
            <h1 className="text-xl font-extrabold text-[#1D2939] tracking-tight">
              Portal Ekosistem GASkeun
            </h1>
            <p className="text-xs text-[#667085]">
              Akses terpadu untuk Konsumen, Outlet Resmi, Agen Distributor, dan Stakeholder Pertamina
            </p>
          </div>

          {/* Social Sign-In Button */}
          <Button
            type="button"
            variant="outline"
            disabled={isLoading}
            onClick={handleGoogleLogin}
            className="w-full h-10 border-[#EAECF0] bg-white hover:bg-[#F9FAFB] text-[#344054] font-semibold text-xs rounded-xl transition shadow-2xs flex items-center justify-center gap-2.5 cursor-pointer"
          >
            <RiGoogleFill className="size-4.5 text-[#EA4335]" />
            <span>
              {isLoading && loginMethod === "google"
                ? "Menghubungkan ke Google..."
                : "Lanjutkan dengan Google"}
            </span>
          </Button>

          {/* Divider */}
          <div className="relative flex py-1 items-center">
            <div className="flex-grow border-t border-[#EAECF0]" />
            <span className="shrink mx-3 text-[11px] font-bold text-[#98A2B3] uppercase tracking-wider">
              Atau Gunakan Email
            </span>
            <div className="flex-grow border-t border-[#EAECF0]" />
          </div>

          {/* Error Alert */}
          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-start gap-2">
              <RiErrorWarningLine className="size-4 text-red-500 shrink-0 mt-0.5" />
              <span className="flex-1 leading-snug">{errorMsg}</span>
            </div>
          )}

          {/* Credentials Form */}
          <form onSubmit={handleEmailSubmit} className="space-y-4">
            <div className="space-y-1">
              <Label htmlFor="email" className="text-xs font-bold text-slate-700">
                Alamat Email
              </Label>
              <div className="relative">
                <RiMailLine className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                <Input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@gasdelivery.id atau email mitra"
                  className="pl-9.5 h-9.5 bg-[#F9FAFB] border-[#EAECF0] rounded-xl text-xs text-[#1D2939]"
                />
              </div>
            </div>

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
                  placeholder="••••••••"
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

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full h-10 bg-[#0037B8] hover:bg-[#002D9C] text-white font-bold text-xs rounded-xl transition shadow-xs mt-3 cursor-pointer"
            >
              {isLoading && loginMethod === "email"
                ? "Memverifikasi..."
                : "Masuk ke Dashboard"}
            </Button>
          </form>

          {/* Navigation to Registration Page */}
          <div className="text-center pt-2">
            <p className="text-xs text-slate-500">
              Belum memiliki akun?{" "}
              <Link
                href="/register"
                className="font-bold text-[#0037B8] hover:underline"
              >
                Daftar Mitra Outlet, Agen, atau Konsumen →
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

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-4">
          <div className="size-8 rounded-full border-2 border-slate-200 border-t-[#0037B8] animate-spin" />
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
