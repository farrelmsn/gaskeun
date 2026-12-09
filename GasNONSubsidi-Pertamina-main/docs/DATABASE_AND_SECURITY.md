# SKEMA BASIS DATA & ARSITEKTUR KEAMANAN
# SUPABASE POSTGRESQL & ROW-LEVEL SECURITY (RLS)

**Status**: Skema Produksi Resmi  
**Target Basis Data**: PostgreSQL 15+ (Supabase Engine)  
**Berkas Sumber DDL**: [`supabase/schema.sql`](file:///c:/Projects/dalva-mitra-main/supabase/schema.sql)

---

## 1. Diagram Relasi Entitas (Entity-Relationship Diagram / ERD)

```mermaid
erDiagram
    USERS ||--o| USER_PROFILES : "extends (1:1 auth.users)"
    USERS ||--o| MITRA : "owns if Agent (user_id)"
    USERS ||--o| OUTLET : "owns if Outlet (user_id)"
    
    MITRA ||--o{ OUTLET : "membina (1-to-many via mitra_id)"
    
    PRODUCTS ||--o{ INVENTORY_BALANCES : "tracked_for"
    MITRA ||--o{ INVENTORY_BALANCES : "holds (owner_type=Agent, owner_id=mitra_id)"
    OUTLET ||--o{ INVENTORY_BALANCES : "holds (owner_type=Outlet, owner_id=outlet_id)"
    
    OUTLET ||--o{ TICKETS : "creates (sender_role=Outlet, sender_id=outlet_id)"
    MITRA ||--o{ TICKETS : "processes or creates (sender/recipient)"
    USERS ||--o{ TICKETS : "Pertamina approves"
    
    TICKETS ||--o{ TICKET_ITEMS : "contains items"
    PRODUCTS ||--o{ TICKET_ITEMS : "referenced_in"
    
    OUTLET ||--o{ CONSUMER_ORDERS : "inquiries logged for (outlet_id)"
    USERS ||--o{ MITRA_DRAFTS : "saves onboarding draft"
```

---

## 2. Kamus Data Tabel Utama (Table Dictionaries)

### 2.1. Tabel `public.users` (Tautan ke `auth.users`)
Menyimpan profil pengguna inti yang disinkronkan otomatis melalui Auth Trigger `on_auth_user_created`.

| Nama Kolom | Tipe Data | Keterangan & Batasan |
| :--- | :--- | :--- |
| `id` | `UUID PRIMARY KEY` | Referensi ke `auth.users(id)` ON DELETE CASCADE |
| `email` | `TEXT UNIQUE NOT NULL` | Alamat surel resmi pengguna |
| `nama_lengkap` | `TEXT` | Nama lengkap resmi pengguna |
| `no_telepon` | `TEXT` | Format nomor telepon Indonesia (`08...`, 10–13 digit) |
| `role` | `TEXT NOT NULL DEFAULT 'Outlet'` | Validasi peran: `'Konsumen'`, `'Outlet'`, `'Agent'`, `'Pertamina'`, `'Admin'`, `'Mitra'` |
| `is_active` | `BOOLEAN NOT NULL DEFAULT TRUE` | Status akun aktif/nonaktif |
| `created_at` | `TIMESTAMPTZ DEFAULT NOW()` | Waktu pendaftaran pertama kali |

---

### 2.2. Tabel `public.products` (Katalog Master Produk Non-Subsidi)
Menyimpan spesifikasi tabung gas elpiji non-subsidi dan harga patokan resmi di Bandung Raya.

| Nama Kolom | Tipe Data | Keterangan & Batasan |
| :--- | :--- | :--- |
| `id` | `SERIAL PRIMARY KEY` | Pengidentifikasi unik produk |
| `kode_sku` | `TEXT UNIQUE NOT NULL` | Contoh: `BG-5.5-REFILL`, `BG-12-REFILL`, `BG-CAN-220`, `LPG-50-KOMERSIL` |
| `nama_produk` | `TEXT NOT NULL` | Nama resmi (misal: *Bright Gas 12 kg (Refill)*) |
| `berat_kg` | `NUMERIC(5,2) NOT NULL DEFAULT 0` | Berat isi netto tabung (misal: `12.00`) |
| `kategori` | `TEXT NOT NULL` | Kategori: `'Refill'`, `'Tabung Perdana'`, `'Komersil'`, `'Canister'`, `'Aksesori'` |
| `harga_het` | `NUMERIC(12,2) NOT NULL` | Harga Eceran Tertinggi resmi di Bandung Raya |
| `spesifikasi` | `TEXT` | Rincian dimensi dan spesifikasi tabung |
| `fitur_keamanan` | `TEXT` | Katup ganda DSVS, hologram segel barcode resmi |
| `warna_aksen` | `TEXT DEFAULT '#0037B8'` | Kode heksadesimal warna tema varian tabung |
| `is_active` | `BOOLEAN NOT NULL DEFAULT TRUE` | Status visibilitas katalog publik |
| `created_at` | `TIMESTAMPTZ DEFAULT NOW()` | Waktu pembuatan data produk |

---

### 2.3. Tabel `public.mitra` (Data Agen Resmi & Hub Gudang Regional)
Menyimpan profil keagenan resmi Pertamina penanggung jawab wilayah operasional Bandung Raya.

| Nama Kolom | Tipe Data | Keterangan & Batasan |
| :--- | :--- | :--- |
| `mitra_id` | `BIGSERIAL PRIMARY KEY` | Pengidentifikasi unik agen (ID Keagenan) |
| `user_id` | `UUID REFERENCES users(id)` | Akun pengguna penanggung jawab keagenan |
| `nama_agen` | `TEXT NOT NULL` | Nama badan usaha PT / CV Keagenan |
| `kode_agen` | `TEXT UNIQUE` | Kode unik registrasi agen |
| `keagenan` | `TEXT NOT NULL` | Nomor surat izin keagenan resmi Pertamina |
| `sold_to` | `TEXT NOT NULL` | Kode nomor *Sold-To Party* SAP Pertamina |
| `nama_manager` | `TEXT NOT NULL` | Nama Penanggung Jawab / Manajer Operasional Area |
| `no_hp_manager` | `TEXT NOT NULL` | Nomor telepon darurat keagenan |
| `email_agen` | `TEXT NOT NULL` | Alamat surel resmi keagenan |
| `kapasitas_gudang_tabung`| `INT DEFAULT 1500` | Daya tampung fisik gudang tabung (500–5.000 tabung) |
| `kuota_bulanan_tabung` | `INT DEFAULT 8000` | Alokasi kuota dropping bulanan dari SPPBE |
| `sppbe_asal` | `TEXT DEFAULT 'SPPBE Gedebage Bandung'` | Sumber pasokan pengisian tabung |
| `jam_operasional` | `TEXT DEFAULT '07:00 - 17:00 WIB'` | Jam operasional armada dan gudang |
| `pds_active` | `BOOLEAN DEFAULT TRUE` | Kesediaan armada armada pesan antar PDS |
| `alamat_lengkap` | `TEXT NOT NULL` | Alamat lokasi gudang induk agen |
| `kecamatan` | `TEXT NOT NULL` | Kecamatan lokasi gudang |
| `kelurahan` | `TEXT NOT NULL` | Kelurahan lokasi gudang |
| `kota_kab` | `TEXT NOT NULL` | Kota/Kabupaten operasional di Bandung Raya |
| `kode_pos` | `TEXT NOT NULL` | Kode pos lokasi |
| `latitude` | `DOUBLE PRECISION NOT NULL` | Koordinat lintang gudang agen (wajib dalam BBox Bandung Raya) |
| `longitude` | `DOUBLE PRECISION NOT NULL` | Koordinat bujur gudang agen (wajib dalam BBox Bandung Raya) |
| `status` | `TEXT DEFAULT 'Valid'` | Status verifikasi: `'Valid'`, `'Baru'`, `'Perlu Review'` |
| `created_at` | `TIMESTAMPTZ DEFAULT NOW()` | Waktu pembuatan rekaman agen |
| `updated_at` | `TIMESTAMPTZ DEFAULT NOW()` | Waktu pembaruan profil agen |

---

### 2.4. Tabel `public.outlet` (Pangkalan / Merchant PDS Retail)
Menyimpan titik penjualan langsung ke masyarakat yang berada di bawah pembinaan 1 Agen.

| Nama Kolom | Tipe Data | Keterangan & Batasan |
| :--- | :--- | :--- |
| `outlet_id` | `BIGSERIAL PRIMARY KEY` | Pengidentifikasi unik outlet pangkalan |
| `mitra_id` | `BIGINT REFERENCES mitra(mitra_id)`| **Kunci Relasi Wilayah**: Menunjuk ke Agen pembina resmi |
| `user_id` | `UUID REFERENCES users(id)` | Akun login operator/pemilik pangkalan |
| `tipe_outlet` | `TEXT DEFAULT 'Reguler'` | Tipe: `'Reguler'` atau `'Modern Outlet'` |
| `id_registrasi`| `TEXT NOT NULL` | Nomor tanda daftar registrasi pangkalan |
| `nama_outlet` | `TEXT NOT NULL` | Nama toko/pangkalan (misal: *Pangkalan Dago Prima*) |
| `nama_penanggungjawab` | `TEXT NOT NULL` | Nama pemilik/operator harian |
| `email_outlet` | `TEXT NOT NULL` | Surel pangkalan |
| `no_hp_outlet` | `TEXT NOT NULL` | Nomor WhatsApp resmi untuk order konsumen |
| `jam_buka` | `TEXT DEFAULT '07:00'` | Jam buka operasional |
| `jam_tutup` | `TEXT DEFAULT '20:00'` | Jam tutup operasional |
| `is_open_now` | `BOOLEAN DEFAULT TRUE` | Sakelar cepat operasional toko buka/tutup |
| `pds_active` | `BOOLEAN DEFAULT TRUE` | Dukungan layanan delivery order mandiri |
| `stock_status`| `TEXT DEFAULT 'Tersedia'` | Status stok agregat: `'Tersedia'`, `'Menipis'`, `'Habis'` |
| `last_stock_update` | `TIMESTAMPTZ DEFAULT NOW()` | Waktu terakhir operator memperbarui stok |
| `alamat_lengkap` | `TEXT NOT NULL` | Alamat fisik pangkalan |
| `kecamatan` | `TEXT NOT NULL` | Wilayah kecamatan |
| `kelurahan` | `TEXT NOT NULL` | Wilayah kelurahan |
| `kota_kabupaten`| `TEXT NOT NULL` | Kota/Kabupaten di Bandung Raya |
| `kode_pos` | `TEXT NOT NULL` | Kode pos |
| `latitude` | `DOUBLE PRECISION NOT NULL` | Koordinat lintang (validasi geofencing territory) |
| `longitude` | `DOUBLE PRECISION NOT NULL` | Koordinat bujur (validasi geofencing territory) |
| `status_outlet`| `TEXT DEFAULT 'Pending_Approval'`| Siklus persetujuan: `'Pending_Approval'`, `'Aktif'`, `'Ditolak'`, `'Tidak Aktif'` |
| `catatan_verifikasi` | `TEXT` | Catatan verifikasi saat disetujui/ditolak Agen |
| `created_at` | `TIMESTAMPTZ DEFAULT NOW()` | Waktu registrasi awal pangkalan |
| `updated_at` | `TIMESTAMPTZ DEFAULT NOW()` | Waktu pembaruan status pangkalan |

---

### 2.5. Tabel `public.inventory_balances` (Saldo Inventaris Multi-Tier)
Menyimpan catatan fisik tabung per entitas pemilik (Agen atau Outlet) dan per produk secara unik.

| Nama Kolom | Tipe Data | Keterangan & Batasan |
| :--- | :--- | :--- |
| `id` | `BIGSERIAL PRIMARY KEY` | Pengidentifikasi unik rekaman saldo |
| `owner_type` | `TEXT NOT NULL` | Entitas pemilik: `'Agent'` atau `'Outlet'` |
| `owner_id` | `BIGINT NOT NULL` | ID Agen (`mitra_id`) atau ID Outlet (`outlet_id`) |
| `product_id` | `INT REFERENCES products(id)`| Referensi ke master produk (CASCADE on delete) |
| `stock_ready` | `INT NOT NULL DEFAULT 0` | Jumlah tabung gas isi siap jual / siap kirim (>= 0) |
| `stock_empty` | `INT NOT NULL DEFAULT 0` | Jumlah tabung kosong retur untuk isi ulang (>= 0) |
| `stock_quarantined`| `INT NOT NULL DEFAULT 0`| Jumlah tabung bocor / rusak yang diisolasi (>= 0) |
| `kapasitas_target` | `INT NOT NULL DEFAULT 50`| Kuota kapasitas target pangkalan |
| `last_updated_at` | `TIMESTAMPTZ DEFAULT NOW()` | Waktu terakhir saldo diperbarui |
| *Constraint* | `UNIQUE(owner_type, owner_id, product_id)` | Menjamin 1 entitas hanya punya 1 baris saldo per SKU |

---

### 2.6. Tabel `public.tickets` & `public.ticket_items` (Mesin Tiket 2 Arah)
Mengelola siklus hidup permintaan pasokan restock, alokasi DO SPPBE, dan pengaduan tabung cacat.

| Nama Kolom | Tipe Data | Keterangan & Batasan |
| :--- | :--- | :--- |
| `id` | `BIGSERIAL PRIMARY KEY` | Pengidentifikasi unik tiket |
| `nomor_tiket` | `TEXT UNIQUE NOT NULL` | Format otomatis: `TKT-YYYYMMDD-XXXX` |
| `sender_role` | `TEXT NOT NULL` | Peran pembuat tiket: `'Outlet'` atau `'Agent'` |
| `sender_id` | `BIGINT NOT NULL` | ID Outlet pengirim atau ID Agen pengirim |
| `sender_name` | `TEXT NOT NULL` | Nama pangkalan/agen pengirim |
| `recipient_role` | `TEXT NOT NULL` | Peran penerima: `'Agent'` atau `'Pertamina'` |
| `recipient_id` | `BIGINT` | ID Agen penerima (opsional jika ke Pertamina Pusat) |
| `recipient_name` | `TEXT NOT NULL` | Nama penerima disposisi |
| `kategori` | `ticket_category_type` | `'Restock_Dropping'`, `'Tabung_Bocor_Cacat'`, `'Alokasi_DO_SPPBE'`, `'Material_Promosi'`, `'Administrasi'` |
| `priority` | `ticket_priority_type` | Tingkat urgensi: `'Normal'` atau `'Urgent_Safety'` |
| `status` | `ticket_status_type` | `'Diajukan'`, `'Ditinjau'`, `'Disetujui'`, `'Dalam_Pengiriman'`, `'Selesai'`, `'Ditolak'` |
| `judul` | `TEXT NOT NULL` | Ringkasan pokok tiket |
| `catatan_pengirim` | `TEXT` | Keterangan detail dari pemohon |
| `catatan_tanggapan`| `TEXT` | Tanggapan / jadwal dropping dari pihak peninjau |
| `jadwal_dropping` | `TIMESTAMPTZ` | Tanggal perkiraan pengiriman armada |
| `inventory_applied`| `BOOLEAN DEFAULT FALSE`| **Flag Idempotensi**: Menjamin mutasi transfer stok dieksekusi tepat 1 kali |

---

### 2.7. Tabel `public.consumer_orders` (Log Interaksi Inquiry Stok Konsumen & WhatsApp)
Menyimpan riwayat ketertarikan/inquiry warga terhadap stok tabung di pangkalan tertentu.

| Nama Kolom | Tipe Data | Keterangan & Batasan |
| :--- | :--- | :--- |
| `id` | `BIGSERIAL PRIMARY KEY` | Pengidentifikasi unik log inquiry |
| `outlet_id` | `BIGINT REFERENCES outlet(outlet_id)` | ID Pangkalan yang dituju warga |
| `nama_outlet` | `TEXT NOT NULL` | Nama toko/pangkalan saat inquiry dibuat |
| `product_id` | `INT REFERENCES products(id)` | Produk tabung yang ditanyakan |
| `nama_produk` | `TEXT NOT NULL` | Nama produk (misal: *Bright Gas 12 Kg (Refill)*) |
| `jumlah` | `INT NOT NULL DEFAULT 1` | Perkiraan jumlah kebutuhan tabung |
| `metode_pengiriman` | `TEXT DEFAULT 'Antar_Kurir_Pangkalan'` | `'Antar_Kurir_Pangkalan'` atau `'Ambil_Di_Tempat'` |
| `catatan_lokasi` | `TEXT` | Wilayah atau konteks pencarian warga |
| `created_at` | `TIMESTAMPTZ DEFAULT NOW()` | Waktu warga mengklik tombol WhatsApp |

> **Catatan Ruang Lingkup Rekonsiliasi**:
> Klik warga pada tombol WhatsApp **TIDAK PERNAH memotong stok gudang secara otomatis**. Status awal selalu tercatat sebagai *Inquiry* (potensi pesanan). Stok fisik pangkalan hanya akan terekonsiliasi saat operator pangkalan menekan tombol `[Selesai & Potong Stok]` secara manual di dashboard setelah transaksi fisik disepakati luring.

### 2.8. Snapshot HPP pada `public.outlet_sales_records`
Migrasi `supabase/migrations/20261115_add_agent_hpp_sales_snapshots.sql` menambahkan:

| Kolom | Tipe Data | Makna |
| :--- | :--- | :--- |
| `harga_hpp_agen` | `NUMERIC(12,2)` | Harga pokok agen yang disimpan pada baris transaksi, jika tersedia |
| `hpp_snapshot_source` | `TEXT` | `AGENT_AT_ENTRY`, `AGENT_AT_IMPORT`, atau `HET_FALLBACK` |

Snapshot dibuat untuk transaksi baru yang dicatat manual/closing, pesanan checkout, atau impor. Harga agen yang tidak tersedia pada saat pencatatan memakai HET dan diberi sumber `HET_FALLBACK`. Baris sebelum migrasi sengaja tetap `NULL`; harga terkini tidak boleh diklaim sebagai harga historis. `NULL` berarti tidak tersedia snapshot historis.

Resolusi harga laporan mendahulukan snapshot, lalu menggunakan harga agen saat ini untuk transaksi lama yang belum punya snapshot, lalu HET. Sumber yang tampil/export membedakan snapshot transaksi, harga live dan fallback. Karena harga live pada baris tanpa snapshot dapat berubah, data historis lama **belum merupakan catatan HPP yang tetap untuk audit**.

> **Penerapan basis data:** migrasi ini harus diterapkan pada proyek Supabase sebelum alur penyimpanan snapshot dapat berhasil. Keberadaan berkas migrasi di repositori tidak membuktikan bahwa skema remote sudah diperbarui.

---

## 3. Kebijakan Keamanan Tingkat Baris (Row Level Security / RLS)

Sistem menerapkan fungsi pembantu `SECURITY DEFINER` dan kebijakan RLS di level PostgreSQL:

### 3.1. Fungsi Pembantu Konteks Pengguna (Helper Functions)
```sql
-- Mendapatkan ID Mitra Agen dari user yang sedang login
CREATE OR REPLACE FUNCTION public.current_agent_mitra_id(check_user_id UUID)
RETURNS BIGINT AS $$
    SELECT mitra_id FROM public.mitra WHERE user_id = check_user_id LIMIT 1;
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Mendapatkan ID Outlet dari user yang sedang login
CREATE OR REPLACE FUNCTION public.current_outlet_id(check_user_id UUID)
RETURNS BIGINT AS $$
    SELECT outlet_id FROM public.outlet WHERE user_id = check_user_id LIMIT 1;
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Verifikasi peran Pertamina / Super Admin
CREATE OR REPLACE FUNCTION public.is_pertamina(check_user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.users
        WHERE id = check_user_id AND role IN ('Pertamina', 'Admin') AND is_active = TRUE
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

### 3.2. Matriks Otorisasi RLS Berdasarkan Peran

| Tabel | Konsumen (Publik) | Outlet (Pangkalan) | Agent (Manajer Wilayah) | Pertamina (Super Admin) |
| :--- | :--- | :--- | :--- | :--- |
| `products` | **SELECT** (Semua aktif) | **SELECT** Semua | **SELECT** Semua | **ALL** (CRUD Lengkap) |
| `outlet` | **SELECT** (Semua status Aktif) | **ALL** (Kelola datanya) | **ALL** (Kelola binaannya) | **ALL** (Semua Outlet se-Bandung) |
| `mitra` | **SELECT** (Publik) | **SELECT** (Agen pembinanya) | **ALL** (Profil agennya) | **ALL** (Semua Agen se-Bandung) |
| `inventory_balances` | **SELECT** (Live stock view) | **ALL** (Stok pangkalannya) | **ALL** (Gudang & binaannya) | **ALL** (Seluruh Inventaris Regional) |
| `tickets` | Akses Ditolak | **ALL** (Tiket yang dibuatnya) | **ALL** (Tiket binaan & DO ke SPPBE) | **ALL** (Seluruh Tiket & DO Regional) |
| `consumer_orders` | **INSERT** (Buat inquiry WA) | **ALL** (Inquiry ke tokonya) | **SELECT** (Inquiry binaannya) | **ALL** (Analitik inquiry regional) |

---

## 4. Arsitektur Sinkronisasi Realtime Lintas-Surface (Dual Broadcast Engine)

Untuk menjamin UX tanpa kedipan (*zero layout shift*) dan konsistensi data instan antar-tab maupun antar-perangkat, sistem menerapkan hierarki sinkronisasi 4 lapis:

```mermaid
graph TD
    Mutation[Operasi Mutasi Data: Update Stok / Tiket / Approval] --> Dispatcher[broadcastMutationEvent]
    
    Dispatcher --> L1[Lapis 1: Supabase Realtime Channel 'lpg_live_sync']
    Dispatcher --> L2[Lapis 2: Browser BroadcastChannel 'dalva_lpg_sync']
    Dispatcher --> L3[Lapis 3: Window CustomEvent 'dalva:data_mutated']
    Dispatcher --> L4[Lapis 4: LocalStorage Event Listener Fallback]
    
    L1 --> Subscribers[Komponen Pelanggan: Explorer, NearestMerchants, Dashboard]
    L2 --> Subscribers
    L3 --> Subscribers
    L4 --> Subscribers
```

1. **Supabase Realtime Channel (`lpg_live_sync`)**: Menggunakan WebSocket terpusat Supabase untuk sinkronisasi antar-klien dan perangkat berbeda.
2. **Browser Native `BroadcastChannel` (`dalva_lpg_sync`)**: Mengirim pesan biner antar-tab dalam satu peramban secara instan (<5ms) tanpa membebani kuota WebSocket cloud.
3. **Window `CustomEvent` (`dalva:data_mutated`)**: Menjamin komponen yang berada dalam satu window/tab langsung bereaksi tanpa menunggu event loop I/O.
4. **LocalStorage Storage Event Fallback**: Menangani peramban lawas yang belum mendukung BroadcastChannel.

---

## 5. Validasi Geofencing Teritorial Bandung Raya

Pendaftaran pangkalan baru (`registerPendingOutletInDb`) dan pembaruan profil agen divalidasi oleh fungsi geofencing ketat di `src/lib/geocodingService.ts`:

```typescript
export function isWithinBandungRayaTerritory(lat: number, lng: number): boolean {
  // Bounding box resmi Sales Area Retail Bandung Raya
  const minLat = -7.35;
  const maxLat = -6.65;
  const minLng = 107.30;
  const maxLng = 108.10;
  return lat >= minLat && lat <= maxLat && lng >= minLng && lng <= maxLng;
}
```

* Setiap titik di luar batas geofence ini otomatis ditolak oleh modul persetujuan agen untuk mencegah pangkalan fiktif di luar Jawa Barat.
* Fitur pencarian `NearestMerchants` menghitung jarak Euclidean/Haversine dari koordinat GPS aktual pengguna perangkat dan mengurutkan pangkalan terdekat secara dinamis.

---

## 6. Audit Trail & Integritas Laporan Penjualan Excel (Append-Only)

Modul impor Excel pangkalan (`excelExport.ts` dan `salesReport.ts`) menerapkan aturan **Append-Only**:
1. Berkas `.xlsx` yang diunggah divalidasi melalui fungsi `previewOutletExcelImport()` untuk memeriksa kesesuaian kolom (*Tanggal*, *Pelanggan*, *Produk*, *Jumlah*, *Harga*).
2. Data impor **TIDAK PERNAH menghapus atau menimpa (*overwrite*) data yang telah tercatat sebelumnya**. Baris baru digabungkan secara aman ke riwayat transaksi penjualan.
3. Rekapitulasi penjualan dapat difilter berdasarkan preset ISO tanggal: *Bulan Ini*, *Bulan Lalu*, *3 Bulan Terakhir*, *Tahun Ini*, atau rentang kustom dengan tombol ekspor Excel dan cetak PDF.
4. Transaksi baru menyimpan snapshot HPP agen per baris dan provenance; ekspor detail laporan memuat kolom sumber harga. `AGENT_AT_ENTRY` berarti dicatat manual/closing, `AGENT_AT_IMPORT` berarti diambil ketika proses impor, dan `HET_FALLBACK` berarti HET digunakan karena harga agen tidak tersedia.
5. Data sebelum snapshot diaktifkan tetap tanpa HPP historis. Laporan dapat menampilkan harga agen terkini atau HET sebagai fallback untuk baris tersebut, dengan label sumber yang jelas; angka itu bukan snapshot pada tanggal transaksi.
