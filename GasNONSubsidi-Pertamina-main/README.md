# GASkeun Bandung — Sistem Informasi & Kemitraan Jaringan LPG Non-Subsidi
### Sales Area Retail Bandung (Kota Bandung, Kab. Bandung, Kab. Sumedang, Kab. Garut, Kota Cimahi, Kab. Bandung Barat)

[![Next.js 16](https://img.shields.io/badge/Next.js-16.4.3-black?logo=next.js)](https://nextjs.org/)
[![React 19](https://img.shields.io/badge/React-19.3.0-blue?logo=react)](https://react.dev/)
[![TypeScript 5](https://img.shields.io/badge/TypeScript-5-blue?logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS 4](https://img.shields.io/badge/Tailwind-CSS_4-38bdf8?logo=tailwindcss)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Database-Supabase_PostgreSQL-3ecf8e?logo=supabase)](https://supabase.com/)
[![Vercel Ready](https://img.shields.io/badge/Deployment-Vercel_Ready-black?logo=vercel)](https://vercel.com/)

---

## ⚠️ PEMBERITAHUAN PENTING: MENGATASI PEMBLOKIRAN DEPLOYMENT VERCEL

Jika rekan atau tim Anda mendapati **deployment di Vercel terblokir (*blocked* / *disabled*)**, berikut adalah ringkasan penyebab dan solusi instan:

### Penyebab Pemblokiran
1. **Deteksi Otomatis Anti-Phishing (Vercel Trust & Safety)**:
   Penggunaan kata kunci merek BUMN (`pertamina`) pada nama proyek Vercel/subdomain gratis `*.vercel.app` bersamaan dengan adanya form input kredensial (login/register) memicu bot otomatis anti-phishing (Bolster/Netcraft/Safe Browsing).
2. **Ketiadaan Disclaimer & Metadata Keliru**:
   Tag identitas resmi dan ketiadaan disclaimer independen membuat sistem otomatis menganggap situs ini sebagai replika tidak sah.
3. **Ketiadaan Variabel Lingkungan di Vercel**:
   Deploy tanpa mendaftarkan `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY` memicu kegagalan runtime.

### Solusi Cepat & Mitigasi
* **Gunakan Nama Project Netral**: Saat membuat project di Vercel, gunakan nama **`GASkeun-bandung`** atau **`dalva-mitra-platform`** (hindari kata `pertamina` pada subdomain `*.vercel.app`).
* **Hubungkan Custom Domain**: Sangat disarankan menghubungkan domain kustom (seperti `domainanda.id`) untuk melewati pemindaian ketat subdomain gratis.
* **Isi Environment Variables**: Masukkan seluruh variabel dari berkas [`.env.example`](file:///c:/Projects/dalva-mitra-main/.env.example) ke **Vercel Settings -> Environment Variables**.
* **Pilih Node.js 20.x**: Di Vercel Project Settings -> General, pastikan versi Node.js diset ke **20.x** (Next.js 16 membutuhkan Node >= 20.9.0).
* **Banding ke Vercel**: Jika akun terlanjur ditangguhkan, gunakan template surat banding resmi di [`docs/VERCEL_DEPLOYMENT_AND_RISK_MITIGATION.md`](file:///c:/Projects/dalva-mitra-main/docs/VERCEL_DEPLOYMENT_AND_RISK_MITIGATION.md).

---

## 1. Sekilas Tentang Platform

**GASkeun Bandung** adalah platform digital operasional dan manajemen inventaris multi-tier yang dirancang untuk mendukung ekosistem penyaluran Liquefied Petroleum Gas (LPG) Non-Subsidi di wilayah Sales Area Retail Bandung.

Platform ini memfasilitasi integrasi 4 peran utama:
1. **Konsumen / Masyarakat**: Pencarian pangkalan terdekat berbasis lokasi GPS/peta radius, pengecekan ketersediaan stok tabung riil, verifikasi Harga Eceran Resmi (HET), dan rujukan pemesanan resmi via Pertamina Delivery Service (PDS 135). Klik WhatsApp mencatat pesanan sebagai *Inquiry* (potensi pesanan) dan **tidak pernah memotong stok secara otomatis**.
2. **Mitra Pangkalan (Outlet Retail)**: Pengelolaan status operasional toko harian, pembaruan stok siap jual (`ready`), tabung kosong (`empty`), dan tabung rusak (`quarantined`), pengajuan tiket restock/delivery order langsung ke agen pembina, serta impor rekapan penjualan berbasis Excel (mode **append-only**). Rekonsiliasi stok dilakukan manual lewat tombol konfirmasi setelah transaksi fisik selesai.
3. **Mitra Agen Resmi**: Manajemen pangkalan binaan (relasi 1-to-many), verifikasi dropping pasokan, alokasi kuota tabung, validasi geofencing wilayah pangkalan baru, dan pemantauan pergerakan inventaris per gudang wilayah operasional.
4. **Stakeholder Manajemen (Sales Area Bandung)**: Pengawasan regional makro se-Bandung Raya, visualisasi sebaran pangkalan aktif, persetujuan pasokan darurat (*safety stock*), manajemen akun pengguna (CRUD Pengguna & Penetapan Peran), dan analitik inventaris komprehensif.

### Master Produk LPG Non-Subsidi Resmi:
* **Bright Gas 5.5 kg** (Refill & Tabung Perdana) — Dilengkapi Double Spindle Valve System (DSVS).
* **Bright Gas 12 kg** (Refill & Tabung Perdana) — Solusi rumah tangga modern dan usaha kuliner.
* **Bright Gas Canister 220 gr** — Portabel untuk kompor camping dan aktivitas luar ruangan.
* **Elpiji Industri 50 kg** — Pasokan energi skala besar untuk komersial, hotel, dan manufaktur.

---

## 2. Arsitektur Teknologi & Fitur Unggulan

* **Framework Utama**: [Next.js 16.4.3](https://nextjs.org/) (App Router Architecture, Turbopack, React 19).
* **Sistem Desain & UI**: [Tailwind CSS v4](https://tailwindcss.com/), [shadcn/ui](https://ui.shadcn.com/), Lucide Icons, Remix Icons.
* **Basis Data & Autentikasi**: [Supabase PostgreSQL](https://supabase.com/) dengan enkripsi Row-Level Security (RLS) multi-peran dan fungsi helper `SECURITY DEFINER`.
* **Sistem Geospasial & Peta**: [Leaflet GIS](https://leafletjs.com/) dengan integrasi forward/reverse geocoding wilayah Jawa Barat (`nusakit.my.id`).
* **Ekspor & Pelaporan**: ExcelJS & FileSaver untuk rekapitulasi data inventaris, tiket pasokan, dan laporan penjualan outlet (Excel & PDF).

### 2.1. Arsitektur Dashboard Modular
Halaman utama dashboard (`src/app/dashboard/page.tsx`) telah didekomposisi menjadi shell orkestrator yang ramping dan modular:
* Mengelola sesi autentikasi, transisi role terpadu, dan salam pembuka berbasis waktu dinamis (*Pagi / Siang / Sore / Malam*).
* Komponen konten per peran diisolasi secara mandiri pada `src/components/dashboard/`:
  - `pertamina-dashboard-content.tsx`: Ringkasan eksekutif, peta makro, CRUD Agen & Outlet, kelola akun pengguna, dan persetujuan darurat.
  - `agent-dashboard-content.tsx`: Ringkasan gudang induk, monitoring pangkalan binaan, approval pangkalan baru dengan validasi geofencing, transfer stok DO, dan laporan penjualan agen.
  - `outlet-dashboard-content.tsx`: Ringkasan stok harian, pengajuan tiket restock ke agen, rekonsiliasi manual inquiry WhatsApp, dan impor rekapan penjualan Excel append-only.
  - `customer-portal.tsx`: Portal profil warga, riwayat inquiry toko, dan panduan keselamatan LPG.

### 2.2. Sinkronisasi Realtime Lintas-Surface (Dual Broadcast Engine)
Platform mengimplementasikan mesin sinkronisasi data ganda berlatensi rendah:
1. **Supabase Realtime Channel** (`lpg_live_sync`): Sinkronisasi data antar-perangkat dan browser yang berbeda melalui WebSocket Supabase.
2. **Browser Native BroadcastChannel** (`dalva_lpg_sync`): Menjamin sinkronisasi instan antar-tab pada peramban yang sama tanpa jeda jaringan.
3. **Window CustomEvent** (`dalva:data_mutated`) & **Storage Event Fallback**: Memastikan perubahan stok atau persetujuan tiket langsung ter-render di seluruh widget tanpa perlu me-refresh halaman (*zero-reload UX*).

### 2.3. Geospasial, Geofencing & Live Device Marker
* **Live GPS Pin**: Menampilkan marker berdenyut biru (*pulsing pin*) dan lingkaran akurasi 250m pada peta Leaflet saat izin lokasi browser diaktifkan.
* **Dynamic Nearest Merchant Sorting**: Dropdown dan kartu pangkalan pada `nearest-merchants.tsx` otomatis diurutkan berdasarkan jarak terdekat riil (formula Haversine) dari posisi GPS pengguna.
* **Territory Geofencing Bandung Raya**: Validasi koordinat ketat melalui `isWithinBandungRayaTerritory(lat, lng)` (BBox: Lat -7.35 s/d -6.65, Lng 107.30 s/d 108.10) untuk mencegah pendaftaran pangkalan fiktif di luar wilayah operasional.

### 2.4. Laporan Penjualan & Excel Append-Only Mode
* Impor laporan penjualan harian pangkalan via Excel menerapkan mode **append-only**. Sistem memvalidasi kolom template secara ketat dan menambahkan baris baru ke riwayat penjualan tanpa pernah menimpa (*overwrite*) data historis.
* Filter periode penjualan menyediakan preset standar (*Bulan Ini*, *Bulan Lalu*, *3 Bulan Terakhir*, *Tahun Ini*, *Semua Periode*, dan *Rentang Kustom*) dengan parsing tanggal ISO yang aman.
* Mendukung ekspor instan ke format **.XLSX** dan cetak cetakan laporan **PDF** yang rapi.

---

## 3. Akun Uji Coba Resmi (Official Demo Accounts)

Untuk mempermudah pengujian alur bisnis tanpa perlu mendaftar manual, sistem menyediakan akun demo resmi dengan tombol **Akses Cepat** di halaman login:

| Peran | Email Akun Demo | Kata Sandi | Deskripsi Hak Akses |
| :--- | :--- | :--- | :--- |
| **Konsumen** | `konsumen@gasdelivery.id` | `konsumen123` | Portal profil konsumen, riwayat pencarian pangkalan, bantuan pelanggan. |
| **Pangkalan (Outlet)** | `outlet.dago@gasdelivery.id` | `outlet123` | Pangkalan Dago Prima — Update stok harian, request dropping tiket ke Agen, rekonsiliasi pesanan WhatsApp, impor Excel penjualan. |
| **Agen Regional** | `agen.bandung@gasdelivery.id` | `agen123` | PT Gasindo Mandiri — Kelola pangkalan binaan, setujui tiket pasokan wilayah, approval pangkalan baru ber-geofence. |
| **Stakeholder (Admin)** | `pertamina.admin@gasdelivery.id` | `pertamina123` | Super Admin — Monitoring regional se-Bandung Raya, peta makro, analitik total tabung, CRUD Agen & Kelola Akun. |

---

## 4. Panduan Memulai Cepat (Local Development)

### Prasyarat:
* Node.js versi 20.9.0 atau lebih tinggi (`node -v`).
* npm, pnpm, atau yarn.

### Langkah Instalasi:

1. **Clone Repositori**:
   ```bash
   git clone git@github.com:zmdinata/GasNONSubsidi-Pertamina.git
   cd GasNONSubsidi-Pertamina
   ```

2. **Pasang Dependensi**:
   ```bash
   npm install
   ```

3. **Konfigurasi Variabel Lingkungan**:
   Salin berkas sampel `.env.example`:
   ```bash
   cp .env.example .env.local
   ```
   Pastikan konfigurasi URL dan Anon Key Supabase sudah terisi dengan benar.

4. **Jalankan Server Pengembang**:
   ```bash
   npm run dev
   ```
   Buka peramban Anda di [http://localhost:3000](http://localhost:3000).

5. **Uji Build Produksi**:
   ```bash
   npm run build
   ```

---

## 5. Panduan Deployment Vercel

1. Buka [Vercel Dashboard](https://vercel.com) dan buat proyek baru (*Add New Project*).
2. Impor repositori GitHub ini.
3. Konfigurasikan proyek:
   * **Project Name**: `GASkeun-bandung` (hindari kata `pertamina` untuk menghindari flagging anti-phishing).
   * **Framework Preset**: `Next.js`.
   * **Root Directory**: `./`.
4. Masukkan **Environment Variables**:
   * `NEXT_PUBLIC_SUPABASE_URL`: URL project Supabase Anda.
   * `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Anon Key Supabase Anda.
   * `NEXT_PUBLIC_WILAYAH_API_BASE`: `https://nusakit.my.id/v1`.
5. Klik **Deploy**.

> Dokumen analisis komprehensif, mitigasi risiko takedown, dan template banding Vercel tersedia di:  
> 📖 [**`docs/VERCEL_DEPLOYMENT_AND_RISK_MITIGATION.md`**](file:///c:/Projects/dalva-mitra-main/docs/VERCEL_DEPLOYMENT_AND_RISK_MITIGATION.md)

---

## 6. Struktur Direktori Proyek

```text
├── docs/                                  # Dokumentasi Teknis, Arsitektur & Mitigasi Risiko
│   ├── DATABASE_AND_SECURITY.md           # Skema Basis Data, ERD, dan Aturan RLS
│   ├── MODULAR_ARCHITECTURE_AND_SYNC.md   # Arsitektur Modular Dashboard & Sinkronisasi
│   └── VERCEL_DEPLOYMENT_AND_RISK_MITIGATION.md # Panduan Mengatasi Blokir Vercel
├── public/                                # Berkas Statis, Ikon, dan Logo
├── src/
│   ├── app/                               # Next.js App Router Pages
│   │   ├── auth/callback/                 # OAuth Supabase Callback
│   │   ├── dashboard/                     # ERP Dashboard Orchestrator (4 Peran Terintegrasi)
│   │   │   └── page.tsx                   # Shell Dashboard (Auth, Sticky Nav, Role Dispatcher)
│   │   ├── help/                          # Pusat Bantuan & FAQ Layanan
│   │   ├── login/                         # Autentikasi Terpadu & Pemilih Akun Demo
│   │   ├── search/                        # Pencarian Pangkalan Berbasis Peta & Radius
│   │   ├── layout.tsx                     # Root Layout & Metadata
│   │   └── page.tsx                       # Halaman Utama (Landing Page)
│   ├── components/
│   │   ├── common/                        # Navbar, Footer (dengan Disclaimer Resmi)
│   │   ├── dashboard/                     # Konten Modular Dashboard Per Peran
│   │   │   ├── pertamina-dashboard-content.tsx # Konten Dashboard Pertamina / Admin
│   │   │   ├── agent-dashboard-content.tsx     # Konten Dashboard Mitra Agen
│   │   │   └── outlet-dashboard-content.tsx    # Konten Dashboard Pangkalan Retail
│   │   ├── features/                      # Katalog, Peta Interaktif, Portal Konsumen, Sales Report
│   │   │   ├── gas-map-explorer.tsx       # Leaflet Explorer dengan Live Stock & Filter
│   │   │   ├── nearest-merchants.tsx      # Pencarian Toko Terdekat dengan Haversine Sorting
│   │   │   ├── sales-report.tsx           # Rekapitulasi Laporan Penjualan (Tabel, PDF, Excel)
│   │   │   └── network-manager.tsx        # Manajer Jaringan Agen & Pangkalan
│   │   ├── map/                           # SmartAddressPinPicker & Leaflet Wrapper
│   │   └── ui/                            # Primitif Komponen shadcn/ui (Button, Dialog, Map, Select, dll)
│   ├── context/
│   │   └── AuthContext.tsx                # Konteks Autentikasi Supabase & Profil Sesi
│   ├── lib/                               # Klien Supabase, Mock Data & Mesin Sinkronisasi
│   │   ├── supabaseClient.ts              # Inisialisasi Klien Supabase
│   │   ├── supabaseService.ts             # Layanan CRUD, Realtime Sync & Mutation Dispatcher
│   │   ├── databaseService.ts             # Mock Engine Storage Fallback & Seeder
│   │   ├── geocodingService.ts            # Geofencing BBox Bandung Raya & Reverse Geocoding
│   │   ├── salesReport.ts                 # Model Laporan Penjualan, HPP, dan Ekspor
│   │   ├── salesPricing.ts                # Snapshot HPP, provenance, dan fallback HET
│   │   ├── excelExport.ts                 # Template Excel & Append-Only Import Validator
│   │   └── utils.ts                       # Helper Tailwind cn()
│   └── types/                             # Definisi Tipe TypeScript
│       ├── api.ts                         # Kontrak Universal ApiResponse & ActionResponse
│       └── index.ts                       # Kontrak Entitas Domain Gas, Mitra, Outlet, Tiket
├── supabase/
│   ├── migrations/                        # Migrasi skema Supabase
│   │   └── 20261115_add_agent_hpp_sales_snapshots.sql # Snapshot HPP per transaksi
│   └── schema.sql                         # Skema SQL DDL PostgreSQL & Aturan RLS
├── tests/
│   └── pricing-snapshots.test.mjs          # Tes helper snapshot dan resolver HPP
├── .agents/                               # Konfigurasi Standar Agen AI (Skills & Rules)
│   ├── rules/                             # Standar Koding Next.js App Router & TypeScript
│   └── skills/                            # shadcn, nextjs-approuter-shadcn, ponytail, taste-skill
├── .env.example                           # Template Variabel Lingkungan
├── vercel.json                            # Konfigurasi Region & Header Keamanan Vercel
└── package.json
```

---

## 7. Standar Koding & Agen AI (`.agents/`)

Pengembangan kode dalam repositori ini dipandu oleh standar rekayasa ketat:
* **`nextjs-approuter-shadcn`**: Menjamin *type-safety* TypeScript penuh, penanganan Promise asinkron pada `params` dan `searchParams` Next.js 15+, serta pemisahan layer presentasi dan backend.
* **`shadcn`**: Penggunaan primitif UI standar tanpa mutasi liar pada komponen dasar di `src/components/ui/`.
* **`ponytail`**: Disiplin rekayasa senior — menulis solusi terkecil yang tepat sasaran (*minimal effective diff*), menghindari over-engineering atau kode berlebih.
* **`taste-skill` / `design-taste-frontend`**: Pengawasan estetika antarmuka, tata letak visual, keterbacaan tipografi, dan kelembutan palet warna.
* ⚠️ **Kebijakan Folder `Laporan/`**: Folder `Laporan/` berisi dokumen luaran resmi magang dan milik klien. **Folder ini dilarang keras diubah, diedit, atau disentuh oleh agen/otomasi manapun**.

---

## 8. Pemberitahuan Hukum & Hak Kekayaan Intelektual (Disclaimer)

Platform ini dikembangkan sebagai sistem informasi pengelolaan kemitraan jaringan distribusi independen. Seluruh hak cipta, merek dagang, dan logo yang berkaitan dengan **PT Pertamina (Persero)**, **PT Pertamina Patra Niaga**, **Bright Gas**, dan **Pertamina Delivery Service (PDS 135)** merupakan hak milik penuh dari entitas pemilik merek dagang yang bersangkutan. Penggunaan nama dan identitas visual dalam platform ini semata-mata bersifat referensial dan operasional koordinasi penyaluran produk resmi non-subsidi di wilayah Sales Area Retail Bandung.
