"use client";

import React from "react";
import { RiCheckLine, RiLoader4Line } from "react-icons/ri";

const DEFAULT_STEPS = ["Menyiapkan data", "Menyimpan data", "Sinkronisasi data"];

export function SaveProgressOverlay({ open, step, steps = DEFAULT_STEPS }: { open: boolean; step: number; steps?: string[] }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[2px]" role="dialog" aria-modal="true" aria-live="polite">
      <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl">
        <h2 className="text-sm font-bold text-slate-900">Menyimpan data</h2>
        <p className="mt-1 text-xs text-slate-500">Jangan tutup atau berpindah halaman sampai proses selesai.</p>
        <div className="mt-5 space-y-3">
          {steps.map((label, index) => {
            const done = index < step;
            const active = index === step;
            return (
              <div key={label} className="flex items-center gap-3 text-xs">
                <span className={`flex size-6 shrink-0 items-center justify-center rounded-full ${done ? "bg-emerald-100 text-emerald-600" : active ? "bg-blue-100 text-blue-700" : "bg-slate-100 text-slate-400"}`}>
                  {done ? <RiCheckLine /> : active ? <RiLoader4Line className="animate-spin" /> : index + 1}
                </span>
                <span className={active || done ? "font-semibold text-slate-800" : "text-slate-400"}>{label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
