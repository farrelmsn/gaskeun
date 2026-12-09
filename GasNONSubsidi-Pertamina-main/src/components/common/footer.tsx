"use client";

import React from "react";
import Link from "next/link";
import { 
  RiShieldCheckLine, 
  RiPhoneFill, 
  RiMailLine, 
  RiGlobalLine, 
  RiYoutubeFill, 
  RiInstagramFill 
} from "react-icons/ri";

export function Footer() {
  return (
    <footer className="w-full border-t border-[#EAECF0] bg-white text-[#667085]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 lg:gap-12">
          {/* Brand & Context */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center gap-3">
              <div className="relative size-10 rounded-lg overflow-hidden bg-white flex items-center justify-center p-1 border border-[#EAECF0] shadow-2xs">
                <img
                  src="/images/logo.png"
                  alt="Pertamina Patra Niaga"
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <span className="font-extrabold text-base tracking-tight text-[#A94064]">
                  GAS<span className="text-black">keun</span>
                </span>
                <p className="text-xs text-[#667085] font-medium">Sales Area Retail Bandung</p>
              </div>
            </div>

            <p className="text-xs text-[#667085] leading-relaxed max-w-sm">
              Sistem Informasi Pengelolaan Jaringan Agen dan Outlet LPG Non-Subsidi (Bright Gas 5.5 kg,
              12 kg, Canister &amp; Elpiji 50 kg) untuk wilayah Kota Bandung, Kabupaten Bandung,
              Kabupaten Sumedang, dan Kabupaten Garut.
            </p>

            <div className="pt-2 flex items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#F2F4F7] text-[#0037B8] text-[11px] font-bold border border-[#EAECF0]">
                <RiShieldCheckLine className="size-3.5" />
                Mitra Patra Niaga
              </span>
              {/* <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#F2F4F7] text-[#344054] text-[11px] font-bold border border-[#EAECF0]">
                PDS 135 Reference
              </span> */}
            </div>
          </div>

          {/* Kolom 1: Produk */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#1D2939]">
              Varian Bright Gas
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/search?q=Bright+Gas+5.5+kg" className="hover:text-[#0037B8] transition">
                  Bright Gas 5.5 kg
                </Link>
              </li>
              <li>
                <Link href="/search?q=Bright+Gas+12+kg" className="hover:text-[#0037B8] transition">
                  Bright Gas 12 kg
                </Link>
              </li>
              <li>
                <Link href="/search?q=Canister+220+gr" className="hover:text-[#0037B8] transition">
                  Bright Gas Canister 220 gr
                </Link>
              </li>
              <li>
                <Link href="/search?q=Elpiji+50+kg" className="hover:text-[#0037B8] transition">
                  Elpiji Industri 50 kg
                </Link>
              </li>
            </ul>
          </div>

          {/* Kolom 2: Wilayah Jangkauan */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#1D2939]">
              Wilayah Layanan
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/#peta-interaktif" className="hover:text-[#0037B8] transition">
                  Kota Bandung
                </Link>
              </li>
              <li>
                <Link href="/#peta-interaktif" className="hover:text-[#0037B8] transition">
                  Kabupaten Bandung
                </Link>
              </li>
              <li>
                <Link href="/#peta-interaktif" className="hover:text-[#0037B8] transition">
                  Kabupaten Sumedang
                </Link>
              </li>
              <li>
                <Link href="/#peta-interaktif" className="hover:text-[#0037B8] transition">
                  Kabupaten Garut
                </Link>
              </li>
            </ul>
          </div>

          {/* Kolom 3: Bantuan & Kontak */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#1D2939]">
              Kontak Bantuan Resmi
            </h4>
            <div className="space-y-2.5 text-xs">
              {/* <a
                href="tel:135"
                className="flex items-center gap-2 text-[#1D2939] font-bold hover:text-[#0037B8] transition"
              >
                <RiPhoneFill className="size-4 text-[#0037B8]" />
                <span>Pertamina Call Center 135</span>
              </a> */}
              <div className="flex items-center gap-2 text-[#667085]">
                <RiMailLine className="size-4 text-[#667085]" />
                <span>pcc135@pertamina.com</span>
              </div>
              <div className="flex items-center gap-2 text-[#667085]">
                <RiGlobalLine className="size-4 text-[#667085]" />
                <span>pertaminapatraniaga.com</span>
              </div>
              
              <div className="pt-2 flex items-center gap-3 text-[#667085]">
                <a
                  href="https://www.youtube.com/@MyPertamina"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#D92D20] transition"
                  aria-label="YouTube MyPertamina"
                >
                  <RiYoutubeFill className="size-5" />
                </a>
                <a
                  href="https://www.instagram.com/mypertamina"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#E6007E] transition"
                  aria-label="Instagram MyPertamina"
                >
                  <RiInstagramFill className="size-5" />
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar: Disclaimer, PDS Hotline & Copyright */}
        <div className="mt-12 pt-6 border-t border-[#EAECF0] space-y-4 text-xs text-[#667085]">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <p>
              &copy; 2026 GASkeun Platform - Sales Area Retail Bandung. All rights reserved.
            </p>

            {/* <p className="flex items-center gap-2 text-[#667085]">
              <span>Kanal Pemesanan Konsumen:</span>
              <strong className="text-[#0037B8]">Pertamina Delivery Service 135</strong>
            </p> */}
          </div>
        </div>
      </div>
    </footer>
  );
}
