# ARSITEKTUR MODULAR DASHBOARD, GEOFENCING & SINKRONISASI REALTIME
## Sistem Informasi & Manajemen Distribusi GASkeun Bandung

Dokumen ini mendokumentasikan secara teknis hasil refaktorisasi arsitektur modular, mekanisme sinkronisasi multi-tier, validasi teritorial geofencing, serta pipa pelaporan penjualan pada repositori **GasNONSubsidi-Pertamina**.

---

## 1. Dekomposisi Modular Dashboard (`src/components/dashboard/`)

Sebelum refaktorisasi, berkas `src/app/dashboard/page.tsx` merupakan *god-file* monolitik dengan lebih dari 6.300 baris kode yang menggabungkan seluruh antarmuka 4 peran pengguna. Berkas tersebut kini telah didekomposisi secara bersih menjadi **Arsitektur Shell Orkestrator**:

```text
src/app/dashboard/page.tsx (Shell Orkestrator ~1.600 baris)
│
├── 1. Sesi & Penentuan Peran (AuthContext & activeRole state)
├── 2. Banner Sambutan Dinamis (Time-based greeting: Pagi / Siang / Sore / Malam)
├── 3. Navigasi Sidebar Responsif (SidebarProvider, Inset, Collapsible Menu)
├── 4. Header & Sticky Breadcrumb (NotificationBell, User Avatar, Quick Role Switcher)
└── 5. Pendelegasian Konten Per Peran:
    ├── PertaminaDashboardContent (src/components/dashboard/pertamina-dashboard-content.tsx)
    ├── AgentDashboardContent (src/components/dashboard/agent-dashboard-content.tsx)
    ├── OutletDashboardContent (src/components/dashboard/outlet-dashboard-content.tsx)
    └── CustomerAccountPortal (src/components/features/customer-portal.tsx)
```

### 1.1. Peran dan Tanggung Jawab Komponen Modular

| Komponen | Jalur Berkas | Jumlah Baris | Tanggung Jawab Fungsional |
| :--- | :--- | :--- | :--- |
| **`PertaminaDashboardContent`** | `src/components/dashboard/pertamina-dashboard-content.tsx` | ~1.560 | • Ringkasan Eksekutif & KPI Stok Total se-Bandung Raya<br>• Peta Sebaran Makro Distribusi<br>• Manajemen Data Agen (CRUD Akun, Kuota Gudang, Status Validasi)<br>• Manajemen Data Pangkalan (CRUD Titik Jual & Agen Pembina)<br>• Kelola Akun Pengguna & Hak Akses (Role Assignment)<br>• Persetujuan Pasokan Darurat (*Emergency Safety Stock*) |
| **`AgentDashboardContent`** | `src/components/dashboard/agent-dashboard-content.tsx` | ~2.055 | • Monitoring Gudang Induk (Tabung Siap Jual, Kosong, Karantina)<br>• Pengawasan Pangkalan Binaan (Relasi 1-ke-N via `mitra_id`)<br>• Persetujuan Pangkalan Baru dengan Validasi Geofencing<br>• Eksekusi Transfer Stok DO (*Delivery Order*) ke Pangkalan<br>• Peninjauan & Persetujuan Tiket Permintaan Masuk<br>• Laporan Penjualan Agen Regional |
| **`OutletDashboardContent`** | `src/components/dashboard/outlet-dashboard-content.tsx` | ~3.035 | • Manajemen Operasional Harian Toko (`is_open_now`, jam buka/tutup)<br>• Pembaruan Stok Fisik Realtime (Ready, Empty, Quarantined)<br>• Pengajuan Tiket Restock Dropping ke Agen Pembina<br>• Rekonsiliasi Manual Inquiry Pesanan WhatsApp Warga<br>• Impor Rekapan Penjualan Excel dengan Aturan *Append-Only* |
| **`CustomerAccountPortal`** | `src/components/features/customer-portal.tsx` | ~450 | • Profil Konsumen & Riwayat Pencarian Terdekat<br>• Log Inquiry Pesanan ke Pangkalan<br>• Panduan Edukasi Keselamatan Tabung Double Spindle Valve (DSVS) |

### 1.2. Logika Salam Waktu Dinamis (*Dynamic Greeting Banner*)
Pada komponen orkestrator `src/app/dashboard/page.tsx`, ucapan pembuka dihitung secara otomatis berdasarkan jam lokal perangkat:
```typescript
function getGreeting(): { text: string; subtext: string } {
  const hour = new Date().getHours();
  if (hour >= 4 && hour < 11) {
    return { text: "Selamat Pagi", subtext: "Semoga aktivitas distribusi hari ini berjalan lancar dan aman." };
  } else if (hour >= 11 && hour < 15) {
    return { text: "Selamat Siang", subtext: "Pantau ketersediaan stok tabung dan pergerakan armada dropping wilayah." };
  } else if (hour >= 15 && hour < 18) {
    return { text: "Selamat Sore", subtext: "Pastikan seluruh rekonsiliasi pengiriman dan tiket hari ini telah tercatat." };
  } else {
    return { text: "Selamat Malam", subtext: "Istirahat yang cukup. Sistem otomatis menjaga pengawasan inventaris." };
  }
}
```

---

## 2. Mesin Sinkronisasi Realtime Lintas-Surface (Dual Broadcast Engine)

Untuk menyelaraskan data operasional antar-tab peramban yang sama dan antar-klien tanpa memerlukan polling berulang atau reload halaman, sistem menerapkan **Dual Broadcast Engine** di `src/lib/supabaseService.ts`:

```mermaid
sequenceDiagram
    autonumber
    actor Operator as Pangkalan / Agen
    participant Action as Mutasi Data (Stok / Tiket / Approval)
    participant Dispatcher as broadcastMutationEvent()
    participant WS as Supabase Realtime ('lpg_live_sync')
    participant BC as Native BroadcastChannel ('dalva_lpg_sync')
    participant DOM as Window CustomEvent ('dalva:data_mutated')
    participant Storage as LocalStorage Fallback
    participant OtherTabs as Tab / Widget Lain (Peta & Laporan)

    Operator->>Action: Eksekusi perubahan stok / tiket
    Action->>Dispatcher: Kirim payload { table, action, timestamp }
    par Multi-Channel Broadcast
        Dispatcher->>WS: Broadcast pesan WebSocket ke cloud
        Dispatcher->>BC: Broadcast instan ke tab browser lain (<5ms)
        Dispatcher->>DOM: Dispatch CustomEvent ke widget satu tab
        Dispatcher->>Storage: Update key 'dalva_sync_signal'
    end
    WS-->>OtherTabs: Trigger refreshLiveEntities() / fetchAllTickets()
    BC-->>OtherTabs: Trigger subscriber callback instan
    DOM-->>OtherTabs: Render ulang state komponen langsung
```

### 2.1. Implementasi Kanal Siaran
```typescript
export const REALTIME_SYNC_CHANNEL = "lpg_live_sync";
export const LOCAL_BROADCAST_CHANNEL = "dalva_lpg_sync";

export function broadcastMutationEvent(table?: string, action?: string, meta?: any) {
  const payload = { table, action, meta, timestamp: Date.now() };

  // 1. Browser Native BroadcastChannel (Antar-tab instan tanpa internet)
  if (nativeBroadcastChannel) {
    nativeBroadcastChannel.postMessage(payload);
  }

  // 2. Window CustomEvent (Komponen dalam tab yang sama)
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("dalva:data_mutated", { detail: payload }));
    try {
      localStorage.setItem("dalva_sync_signal", JSON.stringify(payload));
    } catch (_) {}
  }

  // 3. Supabase Realtime Channel (Layanan lintas perangkat)
  if (activeSupabaseChannel) {
    activeSupabaseChannel.send({
      type: "broadcast",
      event: "data_mutated",
      payload,
    }).catch((e) => console.warn("[Supabase Broadcast] Send failed:", e));
  }
}
```

---

## 3. Sistem Geospasial, Geofencing & Live Device Pin

### 3.1. Bounding Box Geofencing Teritorial Bandung Raya
Seluruh data geografis titik gudang agen dan pangkalan retail divalidasi dengan batasan poligon persegi (*bounding box*) Sales Area Retail Bandung Raya:
* **Lintang (Latitude)**: `-7.35000` s/d `-6.65000`
* **Bujur (Longitude)**: `107.30000` s/d `108.10000`
* **Cakupan Wilayah**: Kota Bandung, Kabupaten Bandung, Kota Cimahi, Kabupaten Bandung Barat, Kabupaten Sumedang, dan Kabupaten Garut.

Pendaftaran pangkalan di luar koordinat ini akan memicu peringatan verifikasi atau penolakan otomatis oleh sistem untuk menjaga akurasi distribusi regional.

### 3.2. Pin Posisi Perangkat Nyata (Live Device Marker) pada Leaflet GIS
Komponen `src/components/ui/map.tsx` menyematkan visualisasi posisi pengguna GPS riil:
1. **Pulsing Marker**: Elemen div berdenyut biru dengan titik putih di tengah dan label *"Posisi Anda"*.
2. **Lingkaran Akurasi (Accuracy Circle)**: Lingkaran radius 250m berwarna biru transparan (`#3b82f6` opacity 0.12) yang merefleksikan margin akurasi geolocation perangkat.
3. **Tombol "Temukan Lokasi Saya"**: Menggunakan API `navigator.geolocation.getCurrentPosition` dengan opsi `enableHighAccuracy: true` dan terbang mulus (*smooth flyTo*) pada tingkat zoom 14.

### 3.3. Dynamic Distance Sorting (Formula Haversine)
Pada komponen `src/components/features/nearest-merchants.tsx`, daftar pangkalan diurutkan secara matematis berdasarkan jarak riil terdekat:
```typescript
function getDistanceFromLatLonInKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Radius bumi dalam kilometer
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}
```

---

## 4. Integritas Laporan Penjualan Excel (Append-Only Architecture)

### 4.1. Prinsip Append-Only
Untuk menjaga integritas riwayat pembukuan pangkalan (*audit trail*), pengunggahan berkas Excel rekapan penjualan menerapkan mode **hanya menambahkan (*append-only*)**:
* Pilihan *"Timpa Data Sebelumnya"* telah dihilangkan sepenuhnya dari antarmuka pengguna.
* Setiap baris yang diimpor akan dicek keunikannya berdasarkan kombinasi: `tanggal`, `nama_pelanggan`, `nama_produk`, dan `jumlah`.
* Fungsi `previewOutletExcelImport()` melakukan validasi pra-impor:
  - Format tanggal valid (format ISO YYYY-MM-DD atau serial Excel).
  - Nama pelanggan tidak kosong.
  - Varian produk terdaftar dalam master katalog resmi.
  - Kuantitas dan harga jual bernilai positif (> 0).

### 4.2. Filter Tanggal & Ekspor Multi-Format
Modul `src/lib/salesReport.ts` menyediakan pemfilteran berbasis preset ISO:
* `this-month`: Awal bulan s/d akhir bulan berjalan.
* `last-month`: Awal bulan lalu s/d akhir bulan lalu.
* `last-3-months`: Rentang 3 bulan terakhir.
* `this-year`: 1 Januari s/d 31 Desember tahun berjalan.
* `all`: Seluruh data historis.
* `custom`: Pemilihan tanggal manual via komponen shadcn `DatePicker`.

Hasil filter dapat diekspor langsung dalam format berkas **Excel (.xlsx)** melalui pustaka `ExcelJS` atau dicetak ke lembar dokumen **PDF** berstandar korporat Pertamina.

### 4.3. Snapshot HPP dan Sumber Harga Laporan
Layanan `src/lib/salesPricing.ts` menyediakan satu resolver harga untuk laporan basis agen. Urutannya adalah:
1. Gunakan `harga_hpp_agen` dan provenance yang tersimpan pada baris transaksi (`AGENT_AT_ENTRY`, `AGENT_AT_IMPORT`, atau `HET_FALLBACK`).
2. Jika baris lama tidak memiliki snapshot, gunakan harga agen saat ini bila tersedia.
3. Jika harga agen tidak tersedia, gunakan HET produk dan tandai sebagai fallback; bila harga HET juga tidak tersedia, tampilkan nol dengan sumber `UNAVAILABLE` alih-alih memakai harga retail outlet.

Transaksi baru dicatat dengan snapshot saat checkout/pencatatan manual, closing harian, atau impor. Saat baris diedit tanpa mengganti SKU, snapshotnya dipertahankan; perubahan SKU menangkap harga untuk SKU baru. Kode sumber harga ditampilkan pada tabel laporan dan kolom detail ekspor Excel/PDF.

Snapshot tidak dapat direkonstruksi untuk transaksi yang terjadi sebelum fitur ini aktif. Baris tersebut tetap `NULL` di basis data dan laporan memperlihatkan bahwa yang dipakai adalah harga agen terkini atau HET—bukan harga historis yang terverifikasi. Terapkan migrasi `supabase/migrations/20261115_add_agent_hpp_sales_snapshots.sql` sebelum mengandalkan penyimpanan snapshot di Supabase. Tes unit helper dijalankan dengan `node --experimental-strip-types --test tests/pricing-snapshots.test.mjs`.

---

## 5. Ringkasan & Kepatuhan Proyek

1. **Next.js 16 & React 19**: Seluruh kode telah diuji dan lulus kompilasi Turbopack (`npm run build`) dengan zero lint warning pada kode sumber inti.
2. **Pemberitahuan Khusus Folder `Laporan/`**: Folder `Laporan/` merupakan berkas luaran magang/klien pihak ketiga. Direktori ini diabaikan oleh Git (`.gitignore`) dan **dilarang keras untuk disentuh atau dimodifikasi oleh sistem agen/otomasi**.
