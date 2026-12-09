"use client";

import * as React from "react";
import Link from "next/link";
import { Navbar } from "@/components/common/navbar";
import { Footer } from "@/components/common/footer";
import { BottomNav } from "@/components/common/bottom-nav";
import {
  RiHome4Line,
  RiArrowRightSLine,
  RiQuestionLine,
  RiSearchLine,
  RiPhoneLine,
  RiMailLine,
  RiWhatsappLine,
  RiFileTextLine,
  RiShieldCheckLine,
  RiArrowDownSLine,
  RiArrowUpSLine,
  RiMapPinLine,
  RiTruckLine,
  RiShoppingBag3Line,
} from "react-icons/ri";

interface FaqItem {
  id: string;
  category: "all" | "pemesanan" | "pengantaran" | "akun";
  question: string;
  answer: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    id: "faq-1",
    category: "pemesanan",
    question: "Apa itu Pertamina Delivery Service?",
    answer:
      "Pertamina Delivery Service adalah layanan pesan antar resmi dari PT Pertamina Patra Niaga yang melayani pemesanan produk LPG Non-Subsidi (Bright Gas 5,5 Kg, 12 Kg, Canister 220 gr, dan Elpiji 50 Kg) langsung ke alamat rumah, kantor, atau tempat usaha Anda melalui kurir pangkalan resmi terdekat.",
  },
  {
    id: "faq-2",
    category: "akun",
    question: "Bagaimana cara mendaftar akun Konsumen PDS?",
    answer:
      "Anda dapat mendaftar akun Konsumen secara mudah melalui menu Daftar di portal ini atau langsung masuk menggunakan akun Google Anda. Cukup lengkapi nama lengkap, nomor WhatsApp aktif, dan alamat pengantaran Anda untuk mulai memesan.",
  },
  {
    id: "faq-3",
    category: "pemesanan",
    question: "Bagaimana cara memesan tabung Bright Gas di platform ini?",
    answer:
      "Pilih pangkalan resmi terdekat dari alamat tujuan Anda pada etalase beranda atau halaman pencarian, periksa stok fisik tabung dan harga jual yang tersedia secara realtime, lalu klik tombol 'Beli' atau 'Tanya outlet' untuk melanjutkan pemesanan langsung ke pangkalan resmi.",
  },
  {
    id: "faq-4",
    category: "pengantaran",
    question: "Apakah pengantaran bisa dijadwalkan sesuai waktu luang saya?",
    answer:
      "Ya. Layanan pengantaran PDS mendukung pengantaran langsung pada hari yang sama (same-day delivery) maupun pengantaran terjadwal. Anda dapat mendiskusikan jam pengantaran yang diinginkan langsung dengan kurir pangkalan melalui chat WhatsApp resmi pangkalan saat konfirmasi pesanan.",
  },
  {
    id: "faq-5",
    category: "akun",
    question: "Bagaimana cara menambah atau mengubah alamat pengantaran?",
    answer:
      "Masuk ke Dashboard Konsumen Anda, pilih menu 'Pengaturan Alamat', lalu klik tombol '+ Tambah Alamat Baru'. Anda dapat menandai alamat utama (Rumah, Kantor, dll.) dan menyematkan titik koordinat GPS agar kurir pangkalan dapat menemukan lokasi Anda secara presisi.",
  },
  {
    id: "faq-6",
    category: "pengantaran",
    question: "Bagaimana jika pesanan yang dikirim belum diterima konsumen?",
    answer:
      "Jika pesanan belum sampai sesuai estimasi waktu yang disepakati, Anda dapat langsung memeriksa status pengantaran melalui chat WhatsApp pangkalan yang bertugas, atau menghubungi Pertamina Contact Center bebas pulsa dengan menyebutkan nama pemesan dan pangkalan tujuan.",
  },
  {
    id: "faq-7",
    category: "pemesanan",
    question: "Apakah bisa melakukan tukar tabung (Trade-In) dari tabung 3 Kg subsidi ke Bright Gas?",
    answer:
      "Ya. Anda dapat melakukan penukaran tabung 3 Kg (subsidi) menjadi tabung Bright Gas 5,5 Kg atau 12 Kg non-subsidi di pangkalan resmi binaan Pertamina dengan membayar selisih biaya isi dan deposit tabung sesuai tarif resmi yang berlaku.",
  },
  {
    id: "faq-8",
    category: "pemesanan",
    question: "Apa saja jaminan keaslian dan keamanan tabung Bright Gas?",
    answer:
      "Seluruh tabung Bright Gas dilengkapi dengan katup pengaman ganda DSVS (Double Spindle Valve System) yang dua kali lebih aman dari kebocoran, serta segel hologram resmi dengan QR Code/Barcode yang dapat dipindai untuk membuktikan keaslian isi dan asal pangkalan pengisian.",
  },
];

export default function HelpPage() {
  const [searchQuery, setSearchQuery] = React.useState("");
  const [selectedCategory, setSelectedCategory] = React.useState<"all" | "pemesanan" | "pengantaran" | "akun">("all");
  const [openFaqId, setOpenFaqId] = React.useState<string | null>("faq-1");

  const filteredFaqs = React.useMemo(() => {
    return FAQ_ITEMS.filter((item) => {
      const matchesCategory = selectedCategory === "all" || item.category === selectedCategory;
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [searchQuery, selectedCategory]);

  const toggleFaq = (id: string) => {
    setOpenFaqId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] pb-16 md:pb-0">
      <Navbar />

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-xs text-slate-500 mb-6">
          <Link href="/" className="flex items-center gap-1 hover:text-primary transition">
            <RiHome4Line className="size-4 text-slate-400" />
            <span>Beranda</span>
          </Link>
          <RiArrowRightSLine className="size-3.5 text-slate-300" />
          <span className="font-semibold text-slate-700">Pusat Bantuan & FAQ</span>
        </nav>

        {/* Hero Section */}
        <div className="bg-gradient-to-br from-blue-900 via-[#0037B8] to-indigo-900 rounded-3xl p-6 sm:p-10 text-white shadow-xl shadow-blue-900/10 mb-10 relative overflow-hidden">
          <div className="absolute -right-10 -bottom-10 opacity-10 pointer-events-none">
            <RiQuestionLine className="size-72" />
          </div>

          <div className="relative z-10 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-xs text-xs font-semibold text-blue-100 mb-3 border border-white/20">
              <RiShoppingBag3Line className="size-3.5 text-amber-300" />
              Layanan Pertamina Delivery Service
            </div>
            <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white mb-3">
              Pusat Bantuan & Layanan Konsumen
            </h1>
            <p className="text-xs sm:text-sm text-blue-100 leading-relaxed mb-6">
              Temukan informasi lengkap dan solusi cepat terkait pemesanan Bright Gas, pengantaran kurir pangkalan resmi, hingga jaminan keamanan tabung gas Anda.
            </p>

            {/* Search Bar */}
            <div className="relative">
              <RiSearchLine className="absolute left-4 top-1/2 -translate-y-1/2 size-5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Ketik kata kunci pertanyaan Anda (misal: pesan antar, tukar tabung)..."
                className="w-full pl-12 pr-4 py-3.5 bg-white text-slate-900 rounded-2xl text-xs sm:text-sm shadow-lg focus:outline-hidden focus:ring-2 focus:ring-amber-400 placeholder:text-slate-400"
              />
            </div>
          </div>
        </div>

        {/* Categories Filter */}
        <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-8 scrollbar-none">
          <button
            type="button"
            onClick={() => setSelectedCategory("all")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap ${
              selectedCategory === "all"
                ? "bg-[#0037B8] text-white shadow-xs"
                : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
            }`}
          >
            Semua Pertanyaan ({FAQ_ITEMS.length})
          </button>
          <button
            type="button"
            onClick={() => setSelectedCategory("pemesanan")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-1.5 ${
              selectedCategory === "pemesanan"
                ? "bg-[#0037B8] text-white shadow-xs"
                : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
            }`}
          >
            <RiShoppingBag3Line className="size-3.5" />
            Pemesanan & Tabung
          </button>
          <button
            type="button"
            onClick={() => setSelectedCategory("pengantaran")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-1.5 ${
              selectedCategory === "pengantaran"
                ? "bg-[#0037B8] text-white shadow-xs"
                : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
            }`}
          >
            <RiTruckLine className="size-3.5" />
            Pengantaran & Kurir
          </button>
          <button
            type="button"
            onClick={() => setSelectedCategory("akun")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-1.5 ${
              selectedCategory === "akun"
                ? "bg-[#0037B8] text-white shadow-xs"
                : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
            }`}
          >
            <RiMapPinLine className="size-3.5" />
            Akun & Alamat
          </button>
        </div>

        {/* FAQ Accordion List */}
        <div className="space-y-3 mb-12">
          {filteredFaqs.length === 0 ? (
            <div className="p-8 text-center bg-white rounded-2xl border border-slate-200">
              <RiQuestionLine className="size-12 text-slate-300 mx-auto mb-3" />
              <h3 className="text-sm font-bold text-slate-700">Tidak ada pertanyaan yang sesuai</h3>
              <p className="text-xs text-slate-500 mt-1">Coba gunakan kata kunci pencarian yang lain.</p>
            </div>
          ) : (
            filteredFaqs.map((faq) => {
              const isOpen = openFaqId === faq.id;
              return (
                <div
                  key={faq.id}
                  className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden transition-all shadow-xs hover:border-slate-300"
                >
                  <button
                    type="button"
                    onClick={() => toggleFaq(faq.id)}
                    className="w-full flex items-center justify-between p-4 sm:p-5 text-left text-xs sm:text-sm font-bold text-slate-800 hover:text-primary transition gap-4 cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="size-6 rounded-full bg-blue-50 text-[#0037B8] flex items-center justify-center shrink-0 text-xs font-black">
                        ?
                      </div>
                      <span className="leading-snug">{faq.question}</span>
                    </div>
                    {isOpen ? (
                      <RiArrowUpSLine className="size-5 text-slate-400 shrink-0" />
                    ) : (
                      <RiArrowDownSLine className="size-5 text-slate-400 shrink-0" />
                    )}
                  </button>

                  {isOpen && (
                    <div className="px-5 pb-5 pt-1 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100 bg-slate-50/50">
                      <p>{faq.answer}</p>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Direct Contact Cards */}
        {/* <div className="mb-12">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Butuh Bantuan Langsung?</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
              <div>
                <div className="size-10 rounded-xl bg-blue-50 text-[#0037B8] flex items-center justify-center mb-3">
                  <RiPhoneLine className="size-5" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">Pertamina Call Center</h3>
                <p className="text-xs text-slate-500 mt-1">Layanan bebas pulsa 24 jam untuk pengaduan, informasi harga, dan pemesanan.</p>
              </div>
              <a
                href="#"
                className="mt-4 inline-flex items-center justify-center py-2.5 px-4 bg-[#0037B8] text-white rounded-xl text-xs font-bold hover:bg-[#002D9C] transition"
              >
                Panggil 135
              </a>
            </div>

            <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
              <div>
                <div className="size-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3">
                  <RiWhatsappLine className="size-5" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">PDS Chat WhatsApp</h3>
                <p className="text-xs text-slate-500 mt-1">Kanal bantuan pesan cepat dan info promo resmi Bright Gas Patra Niaga.</p>
              </div>
              <a
                href="https://wa.me/628111350135?text=Halo%20Pertamina%,%20saya%20butuh%20informasi%20layanan%20Bright%20Gas"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center justify-center py-2.5 px-4 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 transition"
              >
                Chat WhatsApp
              </a>
            </div>

            <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
              <div>
                <div className="size-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center mb-3">
                  <RiMailLine className="size-5" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">Email Dukungan Resmi</h3>
                <p className="text-xs text-slate-500 mt-1">Kirimkan pertanyaan resmi atau laporan kendala Anda kepada tim layanan pelanggan.</p>
              </div>
              <a
                href="mailto:pcc135@pertamina.com"
                className="mt-4 inline-flex items-center justify-center py-2.5 px-4 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 transition"
              >
                Kirim Email
              </a>
            </div>
          </div>
        </div> */}

        {/* Legal Links Footer Card */}
        <div className="p-6 bg-slate-100/80 rounded-2xl border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">Ketentuan & Kebijakan Platform</h4>
            <p className="text-xs text-slate-500 mt-0.5">Pelajari syarat penggunaan layanan dan standar pelindungan data konsumen kami.</p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/terms"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-white rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:text-primary transition shadow-2xs"
            >
              <RiFileTextLine className="size-3.5 text-slate-500" />
              Syarat & Ketentuan
            </Link>
            <Link
              href="/privacy"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-white rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:text-primary transition shadow-2xs"
            >
              <RiShieldCheckLine className="size-3.5 text-slate-500" />
              Kebijakan Privasi
            </Link>
          </div>
        </div>
      </main>

      <Footer />
      <BottomNav />
    </div>
  );
}
