"use client";

import * as React from "react";
import Link from "next/link";
import { Navbar } from "@/components/common/navbar";
import { Footer } from "@/components/common/footer";
import { BottomNav } from "@/components/common/bottom-nav";
import {
  RiHome4Line,
  RiArrowRightSLine,
  RiFileTextLine,
  RiShieldCheckLine,
  RiInformationLine,
  RiPhoneLine,
  RiTruckLine,
  RiCheckDoubleLine,
} from "react-icons/ri";

export default function TermsPage() {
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
          <span className="font-semibold text-slate-700">Syarat & Ketentuan</span>
        </nav>

        {/* Header Document */}
        <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-10 shadow-sm mb-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="size-12 rounded-2xl bg-blue-50 text-[#0037B8] flex items-center justify-center">
              <RiFileTextLine className="size-6" />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200">
                Dokumen Resmi Layanan
              </span>
              <h1 className="text-xl sm:text-3xl font-black text-slate-900 tracking-tight mt-1">
                Syarat & Ketentuan Layanan
              </h1>
            </div>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            Ketentuan resmi pemesanan, pendistribusian, standar mutu tabung, dan layanan pesan antar LPG Non-Subsidi Pertamina Delivery Service PT Pertamina Patra Niaga di wilayah Sales Area Retail Bandung.
          </p>
          <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
            <span>Berlaku untuk seluruh Konsumen, Agen, dan Pangkalan Resmi</span>
            <span>Pembaruan Terakhir: 13 November 2026</span>
          </div>
        </div>

        {/* Clauses List */}
        <div className="space-y-6 text-xs sm:text-sm text-slate-700 leading-relaxed mb-12">
          {/* Pasal 1 */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs space-y-2">
            <div className="flex items-center gap-2 text-slate-900 font-extrabold text-sm sm:text-base">
              <span className="size-6 rounded-full bg-blue-50 text-[#0037B8] flex items-center justify-center text-xs font-black">
                1
              </span>
              <h3>Ketentuan Umum Pemesanan & Kemitraan Resmi</h3>
            </div>
            <p className="pl-8 text-slate-600">
              Platform ini dikelola sebagai sistem informasi dan katalog terintegrasi untuk distribusi produk Liquefied Petroleum Gas (LPG) Non-Public Service Obligation (NPSO / Non-Subsidi). Seluruh pesanan yang masuk dialihkan dan dilayani secara langsung oleh jaringan Agen dan Pangkalan Resmi binaan PT Pertamina Patra Niaga yang terdaftar sah di wilayah operasi terkait.
            </p>
          </div>

          {/* Pasal 2 */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs space-y-2">
            <div className="flex items-center gap-2 text-slate-900 font-extrabold text-sm sm:text-base">
              <span className="size-6 rounded-full bg-blue-50 text-[#0037B8] flex items-center justify-center text-xs font-black">
                2
              </span>
              <h3>Standar Keamanan, Katup DSVS, & Segel Hologram</h3>
            </div>
            <p className="pl-8 text-slate-600">
              Setiap tabung Bright Gas (5,5 Kg dan 12 Kg) diproduksi dan diisi ulang dengan standar keselamatan ketat Pertamina, dilengkapi dengan teknologi katup pengaman ganda (Double Spindle Valve System / DSVS) serta segel barcode hologram resmi. Konsumen berhak memeriksa keutuhan segel dan memindai QR Code sebelum menerima tabung dari kurir pengantar.
            </p>
          </div>

          {/* Pasal 3 */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs space-y-2">
            <div className="flex items-center gap-2 text-slate-900 font-extrabold text-sm sm:text-base">
              <span className="size-6 rounded-full bg-blue-50 text-[#0037B8] flex items-center justify-center text-xs font-black">
                3
              </span>
              <h3>Program Penukaran Tabung (Trade-In)</h3>
            </div>
            <p className="pl-8 text-slate-600">
              Konsumen diperkenankan melakukan program tukar tabung (Trade-In) dari 2 tabung kosong LPG 3 Kg subsidi menjadi 1 tabung Bright Gas 5,5 Kg, atau penukaran tabung kosong sejenis di pangkalan resmi sesuai ketersediaan alokasi tabung dan ketentuan selisih biaya resmi yang ditetapkan oleh PT Pertamina Patra Niaga.
            </p>
          </div>

          {/* Pasal 4 */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs space-y-2">
            <div className="flex items-center gap-2 text-slate-900 font-extrabold text-sm sm:text-base">
              <span className="size-6 rounded-full bg-blue-50 text-[#0037B8] flex items-center justify-center text-xs font-black">
                4
              </span>
              <h3>Waktu Operasional Pengantaran & Radius Layanan</h3>
            </div>
            <p className="pl-8 text-slate-600">
              Layanan pesan antar kurir pangkalan resmi beroperasi setiap hari kerja antara pukul 07.00 hingga 20.00 WIB. Jarak pengantaran dihitung berdasarkan radius kilometer dari lokasi fisik pangkalan ke alamat konsumen. Pemesanan yang diajukan di luar jam operasional akan dijadwalkan pada hari operasional berikutnya sesuai kesepakatan via WhatsApp.
            </p>
          </div>

          {/* Pasal 5 */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs space-y-2">
            <div className="flex items-center gap-2 text-slate-900 font-extrabold text-sm sm:text-base">
              <span className="size-6 rounded-full bg-blue-50 text-[#0037B8] flex items-center justify-center text-xs font-black">
                5
              </span>
              <h3>Ketentuan Harga, Ongkos Kirim, & Pembayaran</h3>
            </div>
            <p className="pl-8 text-slate-600">
              Harga tabung dan isi ulang mengacu pada Harga Eceran Resmi (HET) Non-Subsidi Pertamina yang berlaku transparan di etalase sistem. Ongkos kirim ditetapkan secara wajar oleh pangkalan resmi. Metode pembayaran yang didukung meliputi Bayar di Tempat (Cash on Delivery) saat tabung tiba atau Transfer ke Rekening Resmi Pangkalan yang tertera pada invoice digital.
            </p>
          </div>

          {/* Pasal 6 */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs space-y-2">
            <div className="flex items-center gap-2 text-slate-900 font-extrabold text-sm sm:text-base">
              <span className="size-6 rounded-full bg-blue-50 text-[#0037B8] flex items-center justify-center text-xs font-black">
                6
              </span>
              <h3>Garansi Mutu, Berat Netto, & Penolakan Tabung Rusak</h3>
            </div>
            <p className="pl-8 text-slate-600">
              Konsumen berhak menolak penerimaan tabung dan meminta penggantian secara langsung di tempat tanpa biaya tambahan apabila ditemukan kondisi: (a) segel hologram rusak/terbuka, (b) tabung mengalami kebocoran bau gas saat dipasang regulator pertama kali, atau (c) kondisi fisik tabung mengalami cacat berat yang tidak memenuhi kelayakan uji Pertamina.
            </p>
          </div>

          {/* Pasal 7 */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs space-y-2">
            <div className="flex items-center gap-2 text-slate-900 font-extrabold text-sm sm:text-base">
              <span className="size-6 rounded-full bg-blue-50 text-[#0037B8] flex items-center justify-center text-xs font-black">
                7
              </span>
              <h3>Layanan Pengaduan Konsumen & Call Center</h3>
            </div>
            <p className="pl-8 text-slate-600">
              Apabila terdapat ketidaksesuaian layanan, kendala kurir, atau pelanggaran ketentuan oleh oknum mitra pangkalan, Konsumen dapat langsung melaporkan melalui saluran resmi Pertamina Call Center (bebas pulsa) atau email pcc135@pertamina.com dengan menyertakan bukti pemesanan.
            </p>
          </div>
        </div>

        {/* Footer Support Quick Link */}
        <div className="p-6 bg-slate-100 rounded-2xl border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
              <RiPhoneLine className="size-5" />
            </div>
            <div>
              <h4 className="text-xs sm:text-sm font-bold text-slate-900">Ada Pertanyaan Mengenai Ketentuan Ini?</h4>
              <p className="text-xs text-slate-500">Tim kami siap membantu Anda 24 jam melalui Pusat Bantuan atau Call Center.</p>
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
              href="/privacy"
              className="px-4 py-2 bg-white rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:text-primary transition shadow-2xs"
            >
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
