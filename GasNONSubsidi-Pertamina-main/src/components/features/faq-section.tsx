"use client";

import React, { useState } from "react";
import { RiAddLine, RiSubtractLine } from "react-icons/ri";

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const faqs = [
    {
      q: "Apakah pemesanan melalui website ini dikenakan biaya tambahan aplikasi?",
      a: "Tidak ada biaya aplikasi. Portal PDS Bandung Raya ini menghubungkan Anda langsung ke nomor WhatsApp resmi pangkalan terdekat. Pembayaran dilakukan langsung saat tabung tiba di lokasi Anda (Cash on Delivery / Transfer ke Pangkalan).",
    },
    {
      q: "Bagaimana cara memastikan stok di web benar-benar tersedia di pangkalan?",
      a: "Setiap kartu pangkalan menampilkan keterangan waktu kapan stok terakhir diperbarui oleh pemilik pangkalan. Saat Anda menekan tombol Pesan WhatsApp, pesan otomatis akan menanyakan konfirmasi fisik sebelum pengantaran dilakukan.",
    },
    {
      q: "Apa yang harus dilakukan jika tabung yang diterima mengalami rembes pada katup?",
      a: "Segera lepaskan regulator di ruangan berventilasi dan hubungi WhatsApp pangkalan tempat Anda membeli. Pangkalan akan langsung menerbitkan Tiket Klaim Safety ke Agen Pembina dengan SLA penggantian tabung maksimal 2 jam.",
    },
    {
      q: "Bagaimana alur menjadi Pangkalan (Outlet) atau Agen resmi di sistem ini?",
      a: "Klik tombol Masuk Mitra di bagian atas halaman, pilih peran Outlet atau Agent untuk memantau stok harian, mengajukan tiket dropping pasokan, serta mengelola profil operasional pangkalan.",
    },
  ];

  const toggleFaq = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <section id="faq" className="py-16 sm:py-20 bg-white border-t border-[#EAECF0]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Left Column: Heading & Description */}
        <div className="lg:col-span-5 space-y-2">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1D2939] tracking-tight leading-tight">
            Panduan Pesan &amp; Kemitraan.
          </h2>
          <p className="text-sm text-slate-500 leading-relaxed max-w-md">
            Informasi praktis bagi konsumen rumah tangga, pelaku usaha kuliner Horeka, dan mitra
            pangkalan di Bandung Raya.
          </p>
        </div>

        {/* Right Column: Accordion FAQ List */}
        <div className="lg:col-span-7 divide-y divide-[#EAECF0]">
          {faqs.map((faq, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={idx} className="py-4 first:pt-0 last:pb-0">
                <button
                  type="button"
                  onClick={() => toggleFaq(idx)}
                  className="w-full text-left flex items-center justify-between gap-4 group focus:outline-hidden"
                >
                  <span
                    className={`text-sm sm:text-base font-bold transition-colors ${
                      isOpen ? "text-[#0037B8]" : "text-[#1D2939] group-hover:text-[#0037B8]"
                    }`}
                  >
                    {faq.q}
                  </span>
                  <span className="shrink-0 p-1 rounded-md text-slate-400 group-hover:text-slate-600 transition-colors">
                    {isOpen ? (
                      <RiSubtractLine className="size-5 text-[#0037B8]" />
                    ) : (
                      <RiAddLine className="size-5" />
                    )}
                  </span>
                </button>
                {isOpen && (
                  <p className="mt-2 text-xs sm:text-sm text-slate-500 leading-relaxed pr-8 animate-in fade-in slide-in-from-top-1 duration-200">
                    {faq.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
