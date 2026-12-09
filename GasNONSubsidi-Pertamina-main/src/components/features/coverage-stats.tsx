"use client";

import {
  RiLineChartLine,
  RiDatabase2Line,
  RiCompass3Line,
  RiGitMergeLine,
  RiCheckDoubleLine,
} from "react-icons/ri";

export function CoverageStats() {
  return (
    <section id="cakupan-wilayah" className="w-full py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto border-t border-[#EAECF0]">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        {/* Left: Background & Problem from Proposal */}
        <div className="lg:col-span-6 space-y-5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-blue-50 text-[#0037B8] text-xs font-bold uppercase tracking-wider border border-blue-200">
            Latar Belakang & Solusi Terintegrasi
          </div>
          <h2 className="text-3xl font-extrabold text-[#1D2939] tracking-tight">
            Menjawab Tantangan Distribusi & Transparansi Jaringan NPSO
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Berdasarkan survei dan analisis akar masalah pada unit operasional PT Pertamina Patra Niaga
            Sales Area Retail Bandung, keterbatasan cakupan outlet PDS dan perbedaan sumber data antara
            outlet aktif PDS dengan outlet konvensional menjadi kendala utama bagi 89.6% konsumen yang mencari LPG Non-Subsidi.
          </p>

          {/* Survey Metric Cards */}
          <div className="grid grid-cols-2 gap-3 pt-2">
            <div className="p-4 rounded-xl bg-white border border-[#EAECF0] shadow-2xs">
              <span className="text-2xl font-black text-[#D92D20]">89.6%</span>
              <p className="text-xs text-slate-600 mt-1 font-medium leading-snug">
                Konsumen mengalami kesulitan menemukan outlet LPG NPSO di sekitarnya.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-white border border-[#EAECF0] shadow-2xs">
              <span className="text-2xl font-black text-[#0037B8]">85%</span>
              <p className="text-xs text-slate-600 mt-1 font-medium leading-snug">
                Kecamatan yang belum terdata secara merata dalam cakupan layanan PDS aktif.
              </p>
            </div>
          </div>

          {/* 3 Pillars of Solution */}
          <div className="space-y-3 pt-2">
            <div className="flex items-start gap-3">
              <div className="size-8 rounded-lg bg-red-50 text-[#D92D20] border border-red-100 flex items-center justify-center shrink-0 mt-0.5">
                <RiDatabase2Line className="size-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-[#1D2939]">
                  Satu Basis Data Master Terpadu
                </h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Menghimpun seluruh data pangkalan aktif, agen resmi, dan outlet PDS dalam satu platform tunggal.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="size-8 rounded-lg bg-blue-50 text-[#0037B8] border border-blue-100 flex items-center justify-center shrink-0 mt-0.5">
                <RiCompass3Line className="size-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-[#1D2939]">
                  Pencarian Terdekat Berbasis Shortest Path (BoK 2)
                </h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Mengaplikasikan prinsip Network Optimization untuk menghubungkan konsumen ke titik pasokan terdekat.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="size-8 rounded-lg bg-pink-50 text-[#E6007E] border border-pink-100 flex items-center justify-center shrink-0 mt-0.5">
                <RiGitMergeLine className="size-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-[#1D2939]">
                  Visibilitas Hubungan Pertamina - Agen - Outlet
                </h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Pemantauan alur distribusi 2 tingkatan jaringan secara transparan dan akuntabel.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Regional Summary Matrix */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-[#EAECF0] p-6 sm:p-8 shadow-xs">
          <div className="flex items-center justify-between pb-4 border-b border-[#EAECF0] mb-6">
            <div>
              <h3 className="font-bold text-base text-[#1D2939]">
                Wilayah Sales Area Retail Bandung
              </h3>
              <p className="text-xs text-slate-500">Cakupan Pemetaan Gas Non-Subsidi 2026</p>
            </div>
            <span className="px-3 py-1 rounded-xl bg-blue-50 text-[#0037B8] border border-blue-100 text-xs font-bold">
              4 Wilayah
            </span>
          </div>

          <div className="space-y-3.5">
            {/* Region Row: Kota Bandung */}
            <div className="p-4 rounded-xl bg-[#F9FAFB] border border-[#EAECF0] flex items-center justify-between">
              <div>
                <div className="text-sm font-bold text-[#1D2939]">Kota Bandung</div>
                <div className="text-xs text-slate-500">Pusat Pemerintahan & Kawasan Urban Metropolitan</div>
              </div>
              <div className="text-right">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
                  <RiCheckDoubleLine className="size-3.5" />
                  Tercakup Aktif
                </span>
                <span className="block text-[11px] text-slate-400 mt-1">Dago, Coblong, Cicendo, dll.</span>
              </div>
            </div>

            {/* Region Row: Kab Bandung */}
            <div className="p-4 rounded-xl bg-[#F9FAFB] border border-[#EAECF0] flex items-center justify-between">
              <div>
                <div className="text-sm font-bold text-[#1D2939]">Kabupaten Bandung</div>
                <div className="text-xs text-slate-500">Kawasan Perumahan, Sentra Industri & Telkom University</div>
              </div>
              <div className="text-right">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
                  <RiCheckDoubleLine className="size-3.5" />
                  Tercakup Aktif
                </span>
                <span className="block text-[11px] text-slate-400 mt-1">Soreang, Bojongsoang, Baleendah</span>
              </div>
            </div>

            {/* Region Row: Kab Sumedang */}
            <div className="p-4 rounded-xl bg-[#F9FAFB] border border-[#EAECF0] flex items-center justify-between">
              <div>
                <div className="text-sm font-bold text-[#1D2939]">Kabupaten Sumedang</div>
                <div className="text-xs text-slate-500">Kawasan Pendidikan Tinggi & Agribisnis</div>
              </div>
              <div className="text-right">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
                  <RiCheckDoubleLine className="size-3.5" />
                  Tercakup Aktif
                </span>
                <span className="block text-[11px] text-slate-400 mt-1">Jatinangor, Sumedang Utara</span>
              </div>
            </div>

            {/* Region Row: Kab Garut */}
            <div className="p-4 rounded-xl bg-[#F9FAFB] border border-[#EAECF0] flex items-center justify-between">
              <div>
                <div className="text-sm font-bold text-[#1D2939]">Kabupaten Garut</div>
                <div className="text-xs text-slate-500">Priangan Timur, Wisata & Pengrajin Kuliner</div>
              </div>
              <div className="text-right">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
                  <RiCheckDoubleLine className="size-3.5" />
                  Tercakup Aktif
                </span>
                <span className="block text-[11px] text-slate-400 mt-1">Tarogong Kidul, Garut Kota</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
