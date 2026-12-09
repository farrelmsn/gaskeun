"use client";

import * as React from "react";
import Link from "next/link";
import { Navbar } from "@/components/common/navbar";
import { Footer } from "@/components/common/footer";
import { BottomNav } from "@/components/common/bottom-nav";
import {
  RiHome4Line,
  RiArrowRightSLine,
  RiShieldCheckLine,
  RiFileTextLine,
  RiPhoneLine,
  RiLockLine,
  RiMapPinLine,
  RiUser3Line,
} from "react-icons/ri";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] pb-16 md:pb-0">
      <Navbar />

      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-xs text-slate-500 mb-6">
          <Link href="/" className="flex items-center gap-1 hover:text-primary transition">
            <RiHome4Line className="size-4 text-slate-400" />
            <span>Beranda</span>
          </Link>
          <RiArrowRightSLine className="size-3.5 text-slate-300" />
          <span className="font-semibold text-slate-700">Kebijakan Privasi</span>
        </nav>

        {/* Header Document */}
        <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-10 shadow-sm mb-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="size-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <RiShieldCheckLine className="size-6" />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                Pelindungan Data Pribadi
              </span>
              <h1 className="text-xl sm:text-3xl font-black text-slate-900 tracking-tight mt-1">
                Kebijakan Privasi Konsumen
              </h1>
            </div>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            Komitmen PT Pertamina Patra Niaga dalam melindungi kerahasiaan, integritas, dan keamanan data pribadi konsumen layanan Pertamina Delivery Service sesuai dengan Undang-Undang Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP).
          </p>
          <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
            <span>Standar Keamanan Enkripsi End-to-End</span>
            <span>Pembaruan Terakhir: 13 November 2026</span>
          </div>
        </div>

        {/* Clauses List */}
        <div className="space-y-6 text-xs sm:text-sm text-slate-700 leading-relaxed mb-12">
          {/* Pasal 1 */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs space-y-2">
            <div className="flex items-center gap-2 text-slate-900 font-extrabold text-sm sm:text-base">
              <span className="size-6 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center text-xs font-black">
                1
              </span>
              <h3>Data Pribadi yang Kami Kumpulkan</h3>
            </div>
            <p className="pl-8 text-slate-600">
              Kami mengumpulkan informasi yang Anda berikan secara langsung saat mendaftar atau memesan tabung gas, meliputi:
            </p>
            <ul className="pl-12 list-disc space-y-1 text-slate-600">
              <li>Nama lengkap dan data akun pengguna (termasuk profil autentikasi Google bila digunakan).</li>
              <li>Nomor telepon seluler dan nomor WhatsApp aktif untuk konfirmasi pesanan kurir.</li>
              <li>Alamat lengkap tempat tinggal/pengantaran, patokan lokasi, dan titik koordinat GPS (latitude/longitude) agar kurir pangkalan dapat melakukan navigasi secara presisi.</li>
              <li>Riwayat transaksi pemesanan tabung Bright Gas, jenis varian, dan bukti pembayaran digital.</li>
            </ul>
          </div>

          {/* Pasal 2 */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs space-y-2">
            <div className="flex items-center gap-2 text-slate-900 font-extrabold text-sm sm:text-base">
              <span className="size-6 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center text-xs font-black">
                2
              </span>
              <h3>Tujuan Pemrosesan & Penggunaan Informasi</h3>
            </div>
            <p className="pl-8 text-slate-600">
              Data pribadi Anda diproses secara ketat untuk keperluan operasional sah:
            </p>
            <ul className="pl-12 list-disc space-y-1 text-slate-600">
              <li>Memproses dan meneruskan pesanan tabung gas Anda ke Pangkalan Resmi Pertamina terdekat.</li>
              <li>Memberikan rute navigasi dan estimasi jarak pengantaran kepada kurir resmi.</li>
              <li>Menghubungi Anda melalui WhatsApp/telepon perihal ketersediaan stok fisik atau jadwal kirim.</li>
              <li>Merekapitulasi laporan pemantauan distribusi resmi Sales Area Retail Pertamina tanpa mengungkap identitas rahasia kepada publik.</li>
            </ul>
          </div>

          {/* Pasal 3 */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs space-y-2">
            <div className="flex items-center gap-2 text-slate-900 font-extrabold text-sm sm:text-base">
              <span className="size-6 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center text-xs font-black">
                3
              </span>
              <h3>Keamanan & Enkripsi Data Pribadi</h3>
            </div>
            <p className="pl-8 text-slate-600">
              Seluruh transmisi data antara peramban Anda dan peladen platform dilindungi dengan enkripsi Transport Layer Security (TLS/HTTPS). Akses ke basis data pelanggan dibatasi dengan kontrol otorisasi bertingkat (Row-Level Security) dan audit berkala. Kami tidak pernah memperjualbelikan atau membagikan data Anda kepada pihak pengiklan komersial pihak ketiga.
            </p>
          </div>

          {/* Pasal 4 */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs space-y-2">
            <div className="flex items-center gap-2 text-slate-900 font-extrabold text-sm sm:text-base">
              <span className="size-6 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center text-xs font-black">
                4
              </span>
              <h3>Pembatasan Pembagian Data kepada Mitra Pangkalan</h3>
            </div>
            <p className="pl-8 text-slate-600">
              Data nomor telepon dan alamat pengantaran hanya dibagikan secara spesifik kepada Pangkalan Resmi yang Anda pilih untuk menyelesaikan transaksi pengantaran pesanan Anda. Mitra pangkalan terikat kewajiban kerahasiaan untuk tidak menyalahgunakan informasi kontak konsumen di luar urusan pengantaran tabung gas.
            </p>
          </div>

          {/* Pasal 5 */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs space-y-2">
            <div className="flex items-center gap-2 text-slate-900 font-extrabold text-sm sm:text-base">
              <span className="size-6 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center text-xs font-black">
                5
              </span>
              <h3>Hak Konsumen atas Data Pribadi</h3>
            </div>
            <p className="pl-8 text-slate-600">
              Sesuai dengan Undang-Undang Pelindungan Data Pribadi, Anda memiliki hak penuh untuk:
            </p>
            <ul className="pl-12 list-disc space-y-1 text-slate-600">
              <li>Memperbarui atau memperbaiki data akun (nama, telepon, email) melalui menu &quot;Info Akun&quot;.</li>
              <li>Menambah, mengubah, atau menghapus daftar alamat pengantaran tersimpan di menu &quot;Pengaturan Alamat&quot;.</li>
              <li>Mengajukan permohonan penutupan akun dan penghapusan riwayat data kontak Anda kepada tim dukungan kami.</li>
            </ul>
          </div>

          {/* Pasal 6 */}
          {/* <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs space-y-2">
            <div className="flex items-center gap-2 text-slate-900 font-extrabold text-sm sm:text-base">
              <span className="size-6 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center text-xs font-black">
                6
              </span>
              <h3>Kontak Pelindungan Data Pribadi</h3>
            </div>
            <p className="pl-8 text-slate-600">
              Untuk pertanyaan, keluhan, atau pelaksanaan hak privasi data Anda, silakan hubungi saluran resmi Pertamina Call Center atau kirim email resmi ke <strong className="text-slate-900">pcc135@pertamina.com</strong> dengan subjek &quot;Permintaan Pelindungan Data Konsumen PDS&quot;.
            </p>
          </div> */}
        </div>

        {/* Footer Support Quick Link */}
        <div className="p-6 bg-slate-100 rounded-2xl border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <RiLockLine className="size-5" />
            </div>
            <div>
              <h4 className="text-xs sm:text-sm font-bold text-slate-900">Privasi dan Keamanan Anda Prioritas Kami</h4>
              <p className="text-xs text-slate-500">Pelajari juga panduan bantuan atau syarat ketentuan pemesanan produk resmi kami.</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/help"
              className="px-4 py-2 bg-white rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:text-primary transition shadow-2xs"
            >
              Pusat Bantuan (FAQ)
            </Link>
            <Link
              href="/terms"
              className="px-4 py-2 bg-white rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:text-primary transition shadow-2xs"
            >
              Syarat & Ketentuan
            </Link>
          </div>
        </div>
      </main>

      <Footer />
      <BottomNav />
    </div>
  );
}
