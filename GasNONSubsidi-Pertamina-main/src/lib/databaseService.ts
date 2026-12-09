import { supabase, isSupabaseConfigured } from './supabaseClient';
import type {
  MitraAgen,
  Outlet,
  MitraDraftPayload,
  UserProfile,
  UserRole,
  ValidationStatus,
  OutletStatus,
  VisitLocationItem,
  ProductItem,
  InventoryBalance,
  TicketRecord,
  TicketItem,
  TicketCategory,
  TicketPriority,
  TicketStatus,
  StockAvailabilityStatus,
  ConsumerOrderLog,
} from '../types';

// ==============================================================================
// LOCAL STORAGE MOCK STORE v2.0 (Bandung Raya Gas Non-Subsidi ERP & PDS)
// ==============================================================================
const STORAGE_KEYS = {
  VERSION: 'dalva_v2_seed_version',
  USERS: 'dalva_v2_users',
  MITRA: 'dalva_v2_mitra',
  OUTLET: 'dalva_v2_outlet',
  PRODUCTS: 'dalva_v2_products',
  INVENTORY: 'dalva_v2_inventory',
  TICKETS: 'dalva_v2_tickets',
  ORDER_LOGS: 'dalva_v2_consumer_orders',
  DRAFTS: 'dalva_v2_drafts',
};

const CURRENT_SEED_VERSION = '2.3.0-clean-real-db';

const inMemoryStore: Record<string, string> = {};

function getStorage(key: string): string | null {
  return inMemoryStore[key] ?? null;
}

function setStorage(key: string, value: string): void {
  inMemoryStore[key] = value;
}

function removeStorage(key: string): void {
  delete inMemoryStore[key];
}

export const INITIAL_PRODUCTS: ProductItem[] = [
  {
    id: 1,
    kode_sku: 'BG-55-REFILL',
    nama_produk: 'Bright Gas 5.5 kg (Refill Isi Ulang)',
    nama_singkat: 'Bright Gas 5.5 kg',
    berat_kg: 5.5,
    kategori: 'Refill',
    harga_het: 90000,
    spesifikasi: 'Tabung praktis rumah tangga modern, tinggi 46 cm, mudah dibawa & dipasang.',
    fitur_keamanan: 'Katup Ganda DSVS + Segel Hologram OCS Resmi Pertamina',
    warna_aksen: '#DE3371',
    is_active: true,
  },
  {
    id: 2,
    kode_sku: 'BG-12-REFILL',
    nama_produk: 'Bright Gas 12 kg (Refill Isi Ulang)',
    nama_singkat: 'Bright Gas 12 kg',
    berat_kg: 12.0,
    kategori: 'Refill',
    harga_het: 192000,
    spesifikasi: 'Kapasitas besar untuk keluarga aktif dan usaha kuliner menengah di Bandung Raya.',
    fitur_keamanan: 'Katup Ganda DSVS + Segel Hologram OCS + QR Code SPPBE',
    warna_aksen: '#E52233',
    is_active: true,
  },
  {
    id: 3,
    kode_sku: 'LPG-50-REFILL',
    nama_produk: 'Elpiji Non-Subsidi 50 kg (Komersil Horeka)',
    nama_singkat: 'Elpiji 50 kg',
    berat_kg: 50.0,
    kategori: 'Komersil',
    harga_het: 765000,
    spesifikasi: 'Tabung industri, hotel, restoran, dan katering skala besar Bandung Raya.',
    fitur_keamanan: 'Segel Sicherheitsventil Tekanan Tinggi + Sertifikat Uji Tera',
    warna_aksen: '#0B1B3D',
    is_active: true,
  },
  {
    id: 4,
    kode_sku: 'BG-55-PERDANA',
    nama_produk: 'Bright Gas 5.5 kg (Tabung Perdana + Isi)',
    nama_singkat: 'Perdana 5.5 kg',
    berat_kg: 5.5,
    kategori: 'Tabung Perdana',
    harga_het: 360000,
    spesifikasi: 'Paket tabung baja baru SNI + isi penuh 5.5 kg. Mendukung program Trade-In.',
    fitur_keamanan: 'Tabung Baja Baru Uji Hidrostatik + Katup DSVS',
    warna_aksen: '#DE3371',
    is_active: true,
  },
  {
    id: 5,
    kode_sku: 'BG-12-PERDANA',
    nama_produk: 'Bright Gas 12 kg (Tabung Perdana + Isi)',
    nama_singkat: 'Perdana 12 kg',
    berat_kg: 12.0,
    kategori: 'Tabung Perdana',
    harga_het: 650000,
    spesifikasi: 'Paket tabung baja baru SNI + isi penuh 12 kg untuk instalasi dapur baru.',
    fitur_keamanan: 'Tabung Baja Baru Uji Hidrostatik + Katup DSVS',
    warna_aksen: '#E52233',
    is_active: true,
  },
  {
    id: 6,
    kode_sku: 'BGC-220-CAN',
    nama_produk: 'Bright Gas Can 220 gr (Portabel)',
    nama_singkat: 'BG Can 220 gr',
    berat_kg: 0.22,
    kategori: 'Canister',
    harga_het: 21000,
    spesifikasi: 'Kemasan kaleng portabel untuk kompor meja, glamping Lembang/Ciwidey, dan darurat.',
    fitur_keamanan: 'Teknologi Anti-Ledak CRV (Countersink Release Vent)',
    warna_aksen: '#B45309',
    is_active: true,
  },
  {
    id: 7,
    kode_sku: 'ACC-REG-SNI',
    nama_produk: 'Paket Regulator & Selang Lapis Baja SNI',
    nama_singkat: 'Regulator SNI',
    berat_kg: 0.85,
    kategori: 'Aksesori',
    harga_het: 145000,
    spesifikasi: 'Regulator tekanan rendah dengan manometer presisi + selang anti gigitan tikus 1.8m.',
    fitur_keamanan: 'Auto Cut-Off saat terdeteksi kebocoran arus gas',
    warna_aksen: '#0D8A50',
    is_active: true,
  },
];

export function initializeMockStore(forceReset = false) {
  if (typeof window === 'undefined') return;

  const existingVersion = getStorage(STORAGE_KEYS.VERSION);
  if (!forceReset && existingVersion === CURRENT_SEED_VERSION && getStorage(STORAGE_KEYS.USERS)) {
    return;
  }

  const nowIso = new Date().toISOString();
  const minAgo = (m: number) => new Date(Date.now() - m * 60 * 1000).toISOString();
  const hoursAgo = (h: number) => new Date(Date.now() - h * 3600 * 1000).toISOString();

  // 1. Seed Users across all 4 Roles
  const initialUsers: UserProfile[] = [
    {
      id: 'pertamina-auditor-001',
      email: 'auditor.bandung@pertamina.com',
      no_telepon: '08112000135',
      nama_lengkap: 'Ir. Satria Wibowo (SAM Retail Bandung)',
      role: 'Pertamina',
      is_active: true,
      created_at: '2026-01-05 08:00:00',
    },
    {
      id: 'admin-root-001',
      email: 'admin@admin.com',
      no_telepon: '081234567890',
      nama_lengkap: 'Admin Command Center Bandung',
      role: 'Pertamina',
      is_active: true,
      created_at: '2026-01-10 09:00:00',
    },
    {
      id: 'agent-bandung-001',
      email: 'agen.bandungkota@pertamina-mitra.id',
      no_telepon: '081298765432',
      nama_lengkap: 'Ahmad Fauzi (Manajer Area Gas Delivery)',
      role: 'Agent',
      is_active: true,
      created_at: '2026-01-15 10:00:00',
      linked_mitra_id: 1,
    },
    {
      id: 'agent-bandung-002',
      email: 'agen.bandungraya@pertamina-mitra.id',
      no_telepon: '081322114455',
      nama_lengkap: 'Raden Gilang Permana (PT Priangan Gas)',
      role: 'Agent',
      is_active: true,
      created_at: '2026-01-18 11:15:00',
      linked_mitra_id: 2,
    },
    {
      id: 'outlet-dago-001',
      email: 'pangkalan.dago@mitra.id',
      no_telepon: '081399887766',
      nama_lengkap: 'Siti Rahmawati (Pangkalan Dago)',
      role: 'Outlet',
      is_active: true,
      created_at: '2026-02-01 08:30:00',
      linked_outlet_id: 1,
      linked_mitra_id: 1,
    },
    {
      id: 'outlet-buahbatu-002',
      email: 'berkah.buahbatu@mitra.id',
      no_telepon: '081233445566',
      nama_lengkap: 'Hendra Gunawan (Pangkalan Buahbatu)',
      role: 'Outlet',
      is_active: true,
      created_at: '2026-02-02 09:00:00',
      linked_outlet_id: 2,
      linked_mitra_id: 1,
    },
    {
      id: 'konsumen-bandung-001',
      email: 'konsumen.bandung@pds.id',
      no_telepon: '081122334455',
      nama_lengkap: 'Dewi Sartika (Warga Coblong)',
      role: 'Konsumen',
      is_active: true,
      created_at: '2026-02-10 14:20:00',
    },
  ];
  setStorage(STORAGE_KEYS.USERS, JSON.stringify(initialUsers));

  // 2. Seed Products
  setStorage(STORAGE_KEYS.PRODUCTS, JSON.stringify(INITIAL_PRODUCTS));

  // 3. Seed Agents (2 Major Agents in Bandung Raya)
  const initialMitra: MitraAgen[] = [
    {
      mitra_id: 1,
      user_id: 'agent-bandung-001',
      nama_agen: 'PT Gas Delivery Pasundan',
      kode_agen: 'AGN-BDG-001',
      kota_kab: 'KOTA BANDUNG',
      keagenan: 'Agen Resmi LPG Non-Subsidi Wilayah Kota Bandung & Cimahi',
      sold_to: 'SLD-BDG-8801',
      nama_manager: 'Ahmad Fauzi',
      no_hp_manager: '081298765432',
      email_agen: 'agen.bandungkota@pertamina-mitra.id',
      kapasitas_gudang_tabung: 2500,
      kuota_bulanan_tabung: 9500,
      sppbe_asal: 'SPPBE PT Pertamina Patra Niaga Gedebage',
      nama_jalan: 'Jl. Soekarno Hatta No. 590',
      kecamatan: 'Batununggal',
      kelurahan: 'Sekejati',
      kode_pos: '40286',
      provinsi: 'JAWA BARAT',
      alamat_lengkap: 'Jl. Soekarno Hatta No. 590, Kel. Sekejati, Kec. Batununggal, KOTA BANDUNG, JAWA BARAT 40286',
      latitude: -6.9482,
      longitude: 107.6492,
      status: 'Valid',
      created_at: '2026-01-15 10:30:00',
    },
    {
      mitra_id: 2,
      user_id: 'agent-bandung-002',
      nama_agen: 'PT Priangan Gas Mandiri',
      kode_agen: 'AGN-BDG-002',
      kota_kab: 'KABUPATEN BANDUNG',
      keagenan: 'Agen Resmi LPG Non-Subsidi Wilayah Bandung Raya & KBB',
      sold_to: 'SLD-BDG-8802',
      nama_manager: 'Raden Gilang Permana',
      no_hp_manager: '081322114455',
      email_agen: 'agen.bandungraya@pertamina-mitra.id',
      kapasitas_gudang_tabung: 2000,
      kuota_bulanan_tabung: 7500,
      sppbe_asal: 'SPPBE Padalarang & Rancaekek',
      nama_jalan: 'Jl. Terusan Kopo Ketapang No. 312',
      kecamatan: 'Margahayu',
      kelurahan: 'amenak',
      kode_pos: '40227',
      provinsi: 'JAWA BARAT',
      alamat_lengkap: 'Jl. Terusan Kopo Ketapang No. 312, Kec. Margahayu, KABUPATEN BANDUNG, JAWA BARAT 40227',
      latitude: -6.9765,
      longitude: 107.5762,
      status: 'Valid',
      created_at: '2026-01-18 11:30:00',
    },
  ];
  setStorage(STORAGE_KEYS.MITRA, JSON.stringify(initialMitra));

  // 4. Seed 12 Authentic Bandung Raya Outlets (8 under Agent 1, 4 under Agent 2)
  const initialOutlets: Outlet[] = [
    {
      outlet_id: 1,
      user_id: 'outlet-dago-001',
      mitra_id: 1,
      tipe_outlet: 'Modern Outlet',
      id_registrasi: 'PDS-BDG-101',
      nama_outlet: 'Pangkalan Bright Gas Mitra Mart Dago',
      email_outlet: 'pangkalan.dago@mitra.id',
      no_hp_outlet: '081399887766',
      nama_penanggungjawab: 'Siti Rahmawati',
      jam_buka: '07:00',
      jam_tutup: '21:00',
      is_open_now: true,
      stock_status: 'Tersedia',
      last_stock_update: minAgo(14),
      nama_jalan: 'Jl. Ir. H. Juanda No. 84 (Dago)',
      kecamatan: 'Coblong',
      kelurahan: 'Lebak Siliwangi',
      kota_kabupaten: 'KOTA BANDUNG',
      kode_pos: '40132',
      provinsi: 'JAWA BARAT',
      alamat_lengkap: 'Jl. Ir. H. Juanda No. 84, Kel. Lebak Siliwangi, Kec. Coblong, KOTA BANDUNG 40132',
      latitude: -6.8924,
      longitude: 107.6128,
      status_outlet: 'Aktif',
      created_at: '2026-02-01 09:00:00',
    },
    {
      outlet_id: 2,
      user_id: 'outlet-buahbatu-002',
      mitra_id: 1,
      tipe_outlet: 'Reguler',
      id_registrasi: 'PDS-BDG-102',
      nama_outlet: 'Outlet Berkah Gas Buahbatu',
      email_outlet: 'berkah.buahbatu@mitra.id',
      no_hp_outlet: '081233445566',
      nama_penanggungjawab: 'Hendra Gunawan',
      jam_buka: '07:30',
      jam_tutup: '20:00',
      is_open_now: true,
      stock_status: 'Tersedia',
      last_stock_update: minAgo(28),
      nama_jalan: 'Jl. Buah Batu No. 120',
      kecamatan: 'Lengkong',
      kelurahan: 'Cijagra',
      kota_kabupaten: 'KOTA BANDUNG',
      kode_pos: '40265',
      provinsi: 'JAWA BARAT',
      alamat_lengkap: 'Jl. Buah Batu No. 120, Kel. Cijagra, Kec. Lengkong, KOTA BANDUNG 40265',
      latitude: -6.9389,
      longitude: 107.6258,
      status_outlet: 'Aktif',
      created_at: '2026-02-02 09:30:00',
    },
    {
      outlet_id: 3,
      mitra_id: 1,
      tipe_outlet: 'Reguler',
      id_registrasi: 'PDS-BDG-103',
      nama_outlet: 'Pangkalan Gas Pasundan Antapani',
      email_outlet: 'pasundan.antapani@gmail.com',
      no_hp_outlet: '081220011223',
      nama_penanggungjawab: 'Kang Asep Sunandar',
      jam_buka: '08:00',
      jam_tutup: '19:30',
      is_open_now: true,
      stock_status: 'Menipis',
      last_stock_update: minAgo(45),
      nama_jalan: 'Jl. Terusan Jakarta No. 175',
      kecamatan: 'Antapani',
      kelurahan: 'Antapani Kulon',
      kota_kabupaten: 'KOTA BANDUNG',
      kode_pos: '40291',
      provinsi: 'JAWA BARAT',
      alamat_lengkap: 'Jl. Terusan Jakarta No. 175, Kel. Antapani Kulon, Kec. Antapani, KOTA BANDUNG 40291',
      latitude: -6.9148,
      longitude: 107.6584,
      status_outlet: 'Aktif',
      created_at: '2026-02-03 10:00:00',
    },
    {
      outlet_id: 4,
      mitra_id: 1,
      tipe_outlet: 'Modern Outlet',
      id_registrasi: 'PDS-BDG-104',
      nama_outlet: 'Depo Bright Gas Sukajadi Pasteur',
      email_outlet: 'sukajadi.gas@mitra.id',
      no_hp_outlet: '081321445588',
      nama_penanggungjawab: 'Yosep Setiawan',
      jam_buka: '07:00',
      jam_tutup: '21:30',
      is_open_now: true,
      stock_status: 'Tersedia',
      last_stock_update: minAgo(9),
      nama_jalan: 'Jl. Sukajadi No. 198',
      kecamatan: 'Sukajadi',
      kelurahan: 'Cipedes',
      kota_kabupaten: 'KOTA BANDUNG',
      kode_pos: '40162',
      provinsi: 'JAWA BARAT',
      alamat_lengkap: 'Jl. Sukajadi No. 198, Kel. Cipedes, Kec. Sukajadi, KOTA BANDUNG 40162',
      latitude: -6.8852,
      longitude: 107.5956,
      status_outlet: 'Aktif',
      created_at: '2026-02-04 11:00:00',
    },
    {
      outlet_id: 5,
      mitra_id: 1,
      tipe_outlet: 'Reguler',
      id_registrasi: 'PDS-BDG-105',
      nama_outlet: 'Toko Gas Sinar Margacinta Ciwastra',
      email_outlet: 'sinar.margacinta@gmail.com',
      no_hp_outlet: '081223344990',
      nama_penanggungjawab: 'Hj. Nenden Rostini',
      jam_buka: '08:00',
      jam_tutup: '18:00',
      is_open_now: true,
      stock_status: 'Tersedia',
      last_stock_update: hoursAgo(2),
      nama_jalan: 'Jl. Margacinta No. 92',
      kecamatan: 'Buahbatu',
      kelurahan: 'Cijaura',
      kota_kabupaten: 'KOTA BANDUNG',
      kode_pos: '40287',
      provinsi: 'JAWA BARAT',
      alamat_lengkap: 'Jl. Margacinta No. 92, Kel. Cijaura, Kec. Buahbatu, KOTA BANDUNG 40287',
      latitude: -6.9531,
      longitude: 107.6591,
      status_outlet: 'Aktif',
      created_at: '2026-02-05 12:00:00',
    },
    {
      outlet_id: 6,
      mitra_id: 1,
      tipe_outlet: 'Reguler',
      id_registrasi: 'PDS-BDG-106',
      nama_outlet: 'Pangkalan Elpiji Pajajaran Cicendo',
      email_outlet: 'pajajaran.gas@gmail.com',
      no_hp_outlet: '081394001122',
      nama_penanggungjawab: 'Dadan Ramdani',
      jam_buka: '08:00',
      jam_tutup: '17:00',
      is_open_now: false,
      stock_status: 'Habis',
      last_stock_update: hoursAgo(52),
      nama_jalan: 'Jl. Pajajaran No. 65',
      kecamatan: 'Cicendo',
      kelurahan: 'Pasirkaliki',
      kota_kabupaten: 'KOTA BANDUNG',
      kode_pos: '40171',
      provinsi: 'JAWA BARAT',
      alamat_lengkap: 'Jl. Pajajaran No. 65, Kel. Pasirkaliki, Kec. Cicendo, KOTA BANDUNG 40171',
      latitude: -6.9062,
      longitude: 107.5934,
      status_outlet: 'Aktif',
      created_at: '2026-02-06 09:15:00',
    },
    {
      outlet_id: 7,
      mitra_id: 1,
      tipe_outlet: 'Reguler',
      id_registrasi: 'PDS-BDG-107',
      nama_outlet: 'Pangkalan Gas Sriwijaya Regol',
      email_outlet: 'sriwijaya.regol@mitra.id',
      no_hp_outlet: '081288776655',
      nama_penanggungjawab: 'Tatang Sudrajat',
      jam_buka: '07:30',
      jam_tutup: '19:30',
      is_open_now: true,
      stock_status: 'Tersedia',
      last_stock_update: minAgo(37),
      nama_jalan: 'Jl. Sriwijaya No. 44 (Bkr)',
      kecamatan: 'Regol',
      kelurahan: 'Ciseureuh',
      kota_kabupaten: 'KOTA BANDUNG',
      kode_pos: '40255',
      provinsi: 'JAWA BARAT',
      alamat_lengkap: 'Jl. Sriwijaya No. 44, Kel. Ciseureuh, Kec. Regol, KOTA BANDUNG 40255',
      latitude: -6.9425,
      longitude: 107.6145,
      status_outlet: 'Aktif',
      created_at: '2026-02-07 10:00:00',
    },
    {
      outlet_id: 8,
      mitra_id: 1,
      tipe_outlet: 'Modern Outlet',
      id_registrasi: 'PDS-CMH-108',
      nama_outlet: 'Sentra Bright Gas Cibabat Cimahi',
      email_outlet: 'cibabat.gas@mitra.id',
      no_hp_outlet: '081312349876',
      nama_penanggungjawab: 'Rina Marlina',
      jam_buka: '07:00',
      jam_tutup: '20:30',
      is_open_now: true,
      stock_status: 'Tersedia',
      last_stock_update: minAgo(22),
      nama_jalan: 'Jl. Raya Cibabat No. 310',
      kecamatan: 'Cimahi Utara',
      kelurahan: 'Cibabat',
      kota_kabupaten: 'KOTA CIMAHI',
      kode_pos: '40513',
      provinsi: 'JAWA BARAT',
      alamat_lengkap: 'Jl. Raya Cibabat No. 310, Kel. Cibabat, Kec. Cimahi Utara, KOTA CIMAHI 40513',
      latitude: -6.8794,
      longitude: 107.5512,
      status_outlet: 'Aktif',
      created_at: '2026-02-08 11:00:00',
    },
    {
      outlet_id: 9,
      mitra_id: 2,
      tipe_outlet: 'Reguler',
      id_registrasi: 'PDS-KBB-201',
      nama_outlet: 'Pangkalan Gas Lembang Asri',
      email_outlet: 'lembang.asri@mitra.id',
      no_hp_outlet: '081224466880',
      nama_penanggungjawab: 'Ujang Suryana',
      jam_buka: '07:00',
      jam_tutup: '19:00',
      is_open_now: true,
      stock_status: 'Tersedia',
      last_stock_update: minAgo(18),
      nama_jalan: 'Jl. Raya Lembang No. 242',
      kecamatan: 'Lembang',
      kelurahan: 'Jayagiri',
      kota_kabupaten: 'KABUPATEN BANDUNG BARAT',
      kode_pos: '40391',
      provinsi: 'JAWA BARAT',
      alamat_lengkap: 'Jl. Raya Lembang No. 242, Desa Jayagiri, Kec. Lembang, KABUPATEN BANDUNG BARAT 40391',
      latitude: -6.8162,
      longitude: 107.6178,
      status_outlet: 'Aktif',
      created_at: '2026-02-09 08:30:00',
    },
    {
      outlet_id: 10,
      mitra_id: 2,
      tipe_outlet: 'Modern Outlet',
      id_registrasi: 'PDS-KBB-202',
      nama_outlet: 'Hub Bright Gas Kota Baru Padalarang',
      email_outlet: 'padalarang.hub@mitra.id',
      no_hp_outlet: '081388990011',
      nama_penanggungjawab: 'Ferry Irawan',
      jam_buka: '07:30',
      jam_tutup: '21:00',
      is_open_now: true,
      stock_status: 'Menipis',
      last_stock_update: minAgo(55),
      nama_jalan: 'Jl. Raya Padalarang No. 418',
      kecamatan: 'Padalarang',
      kelurahan: 'Kertamulya',
      kota_kabupaten: 'KABUPATEN BANDUNG BARAT',
      kode_pos: '40553',
      provinsi: 'JAWA BARAT',
      alamat_lengkap: 'Jl. Raya Padalarang No. 418, Kec. Padalarang, KABUPATEN BANDUNG BARAT 40553',
      latitude: -6.8436,
      longitude: 107.4784,
      status_outlet: 'Aktif',
      created_at: '2026-02-10 09:00:00',
    },
    {
      outlet_id: 11,
      mitra_id: 2,
      tipe_outlet: 'Reguler',
      id_registrasi: 'PDS-KBD-203',
      nama_outlet: 'Pangkalan Gas Telkom Bojongsoang',
      email_outlet: 'bojongsoang.gas@mitra.id',
      no_hp_outlet: '081299008877',
      nama_penanggungjawab: 'Cecep Supriatna',
      jam_buka: '07:30',
      jam_tutup: '20:30',
      is_open_now: true,
      stock_status: 'Tersedia',
      last_stock_update: minAgo(31),
      nama_jalan: 'Jl. Raya Bojongsoang No. 154',
      kecamatan: 'Bojongsoang',
      kelurahan: 'Lengkong',
      kota_kabupaten: 'KABUPATEN BANDUNG',
      kode_pos: '40288',
      provinsi: 'JAWA BARAT',
      alamat_lengkap: 'Jl. Raya Bojongsoang No. 154, Kec. Bojongsoang, KABUPATEN BANDUNG 40288',
      latitude: -6.9742,
      longitude: 107.6361,
      status_outlet: 'Aktif',
      created_at: '2026-02-11 10:00:00',
    },
    {
      outlet_id: 12,
      mitra_id: 2,
      tipe_outlet: 'Modern Outlet',
      id_registrasi: 'PDS-SMD-204',
      nama_outlet: 'Depo Bright Gas EduTown Jatinangor',
      email_outlet: 'jatinangor.gas@mitra.id',
      no_hp_outlet: '081377665544',
      nama_penanggungjawab: 'Wawan Setiawan',
      jam_buka: '07:00',
      jam_tutup: '21:00',
      is_open_now: true,
      stock_status: 'Tersedia',
      last_stock_update: minAgo(19),
      nama_jalan: 'Jl. Raya Jatinangor No. 108',
      kecamatan: 'Jatinangor',
      kelurahan: 'Cikeruh',
      kota_kabupaten: 'KABUPATEN SUMEDANG',
      kode_pos: '45363',
      provinsi: 'JAWA BARAT',
      alamat_lengkap: 'Jl. Raya Jatinangor No. 108, Desa Cikeruh, Kec. Jatinangor, KABUPATEN SUMEDANG 45363',
      latitude: -6.9328,
      longitude: 107.7712,
      status_outlet: 'Aktif',
      created_at: '2026-02-12 11:00:00',
    },
    {
      outlet_id: 13,
      mitra_id: 2,
      tipe_outlet: 'Reguler',
      id_registrasi: 'PDS-GRT-301',
      nama_outlet: 'Pangkalan Bright Gas Garut Kota Intan',
      email_outlet: 'garut.intan@mitra.id',
      no_hp_outlet: '081223344550',
      nama_penanggungjawab: 'H. Cecep Supriatna',
      jam_buka: '07:30',
      jam_tutup: '20:30',
      is_open_now: true,
      stock_status: 'Tersedia',
      last_stock_update: minAgo(14),
      nama_jalan: 'Jl. Otista No. 45',
      kecamatan: 'Tarogong Kidul',
      kelurahan: 'Sukagalih',
      kota_kabupaten: 'KABUPATEN GARUT',
      kode_pos: '44151',
      provinsi: 'JAWA BARAT',
      alamat_lengkap: 'Jl. Otista No. 45, Desa Sukagalih, Kec. Tarogong Kidul, KABUPATEN GARUT 44151',
      latitude: -7.2185,
      longitude: 107.8974,
      status_outlet: 'Aktif',
      created_at: '2026-02-14 09:00:00',
    },
    {
      outlet_id: 14,
      mitra_id: 2,
      tipe_outlet: 'Modern Outlet',
      id_registrasi: 'PDS-GRT-302',
      nama_outlet: 'Pangkalan LPG Non-PSO Garut Cimanuk',
      email_outlet: 'garut.cimanuk@mitra.id',
      no_hp_outlet: '081399887766',
      nama_penanggungjawab: 'Asep Saepuloh',
      jam_buka: '08:00',
      jam_tutup: '21:00',
      is_open_now: true,
      stock_status: 'Tersedia',
      last_stock_update: minAgo(28),
      nama_jalan: 'Jl. Cimanuk No. 88',
      kecamatan: 'Garut Kota',
      kelurahan: 'Muara Sanding',
      kota_kabupaten: 'KABUPATEN GARUT',
      kode_pos: '44118',
      provinsi: 'JAWA BARAT',
      alamat_lengkap: 'Jl. Cimanuk No. 88, Muara Sanding, Kec. Garut Kota, KABUPATEN GARUT 44118',
      latitude: -7.2272,
      longitude: 107.9045,
      status_outlet: 'Aktif',
      created_at: '2026-02-15 10:30:00',
    },
    {
      outlet_id: 15,
      mitra_id: 2,
      tipe_outlet: 'Reguler',
      id_registrasi: 'PDS-SMD-205',
      nama_outlet: 'Pangkalan Bright Gas Sumedang Kota',
      email_outlet: 'sumedangkota.gas@mitra.id',
      no_hp_outlet: '081234567815',
      nama_penanggungjawab: 'Dadan Ramdani',
      jam_buka: '07:00',
      jam_tutup: '20:00',
      is_open_now: true,
      stock_status: 'Tersedia',
      last_stock_update: minAgo(16),
      nama_jalan: 'Jl. Mayor Abdurrahman No. 32',
      kecamatan: 'Sumedang Selatan',
      kelurahan: 'Regol Wetan',
      kota_kabupaten: 'KABUPATEN SUMEDANG',
      kode_pos: '45311',
      provinsi: 'JAWA BARAT',
      alamat_lengkap: 'Jl. Mayor Abdurrahman No. 32, Regol Wetan, Kec. Sumedang Selatan, KABUPATEN SUMEDANG 45311',
      latitude: -6.8585,
      longitude: 107.9268,
      status_outlet: 'Aktif',
      created_at: '2026-02-16 08:00:00',
    },
  ];
  setStorage(STORAGE_KEYS.OUTLET, JSON.stringify(initialOutlets));

  // 5. Seed Multi-Tier Inventory Balances (Agents + All 12 Outlets)
  const inventoryRows: InventoryBalance[] = [];
  let invId = 1;

  // Agent 1 & Agent 2 Warehouse Stock (Hundreds to Thousands of Cylinders)
  const agentStockConfig: Record<number, { ready: number[]; empty: number[]; quar: number[]; target: number[] }> = {
    1: {
      ready: [640, 480, 145, 120, 85, 320, 110],
      empty: [210, 175, 42, 0, 0, 0, 0],
      quar: [4, 3, 1, 0, 0, 0, 0],
      target: [800, 600, 200, 150, 100, 400, 150],
    },
    2: {
      ready: [490, 360, 110, 95, 60, 240, 85],
      empty: [155, 130, 30, 0, 0, 0, 0],
      quar: [2, 2, 0, 0, 0, 0, 0],
      target: [650, 500, 150, 120, 80, 300, 120],
    },
  };

  for (const m of initialMitra) {
    const cfg = agentStockConfig[m.mitra_id];
    INITIAL_PRODUCTS.forEach((prod, idx) => {
      inventoryRows.push({
        id: invId++,
        owner_type: 'Agent',
        owner_id: m.mitra_id,
        product_id: prod.id,
        kode_sku: prod.kode_sku,
        nama_produk: prod.nama_produk,
        berat_kg: prod.berat_kg,
        harga_het: prod.harga_het,
        stock_ready: cfg.ready[idx],
        stock_empty: cfg.empty[idx],
        stock_quarantined: cfg.quar[idx],
        kapasitas_target: cfg.target[idx],
        last_updated_at: minAgo(20),
      });
    });
  }

  // Outlet Stock Profiles
  const outletStockPresets: Record<number, { ready: number[]; empty: number[]; quar: number[] }> = {
    1: { ready: [42, 28, 8, 12, 6, 35, 14], empty: [18, 14, 3, 0, 0, 0, 0], quar: [1, 2, 0, 0, 0, 0, 0] },
    2: { ready: [30, 22, 5, 8, 4, 20, 9], empty: [12, 9, 2, 0, 0, 0, 0], quar: [0, 0, 0, 0, 0, 0, 0] },
    3: { ready: [4, 3, 0, 2, 1, 8, 4], empty: [36, 25, 4, 0, 0, 0, 0], quar: [0, 1, 0, 0, 0, 0, 0] }, // Menipis
    4: { ready: [48, 34, 12, 14, 8, 40, 16], empty: [14, 10, 4, 0, 0, 0, 0], quar: [0, 0, 0, 0, 0, 0, 0] },
    5: { ready: [25, 19, 4, 6, 3, 18, 8], empty: [15, 11, 1, 0, 0, 0, 0], quar: [0, 0, 0, 0, 0, 0, 0] },
    6: { ready: [0, 0, 0, 0, 0, 0, 2], empty: [40, 28, 6, 0, 0, 0, 0], quar: [2, 1, 0, 0, 0, 0, 0] }, // Habis & Tutup
    7: { ready: [28, 20, 6, 7, 4, 22, 10], empty: [11, 8, 2, 0, 0, 0, 0], quar: [0, 0, 0, 0, 0, 0, 0] },
    8: { ready: [36, 26, 9, 10, 5, 28, 12], empty: [14, 12, 3, 0, 0, 0, 0], quar: [0, 0, 0, 0, 0, 0, 0] },
    9: { ready: [32, 24, 10, 9, 5, 45, 11], empty: [16, 12, 4, 0, 0, 0, 0], quar: [0, 0, 0, 0, 0, 0, 0] },
    10: { ready: [5, 2, 1, 2, 1, 6, 3], empty: [32, 26, 5, 0, 0, 0, 0], quar: [1, 0, 0, 0, 0, 0, 0] }, // Menipis
    11: { ready: [29, 21, 5, 8, 4, 24, 9], empty: [13, 10, 2, 0, 0, 0, 0], quar: [0, 0, 0, 0, 0, 0, 0] },
    12: { ready: [38, 27, 7, 11, 6, 36, 13], empty: [15, 11, 3, 0, 0, 0, 0], quar: [0, 0, 0, 0, 0, 0, 0] },
    13: { ready: [35, 24, 6, 9, 5, 30, 11], empty: [14, 10, 2, 0, 0, 0, 0], quar: [0, 0, 0, 0, 0, 0, 0] },
    14: { ready: [40, 30, 8, 12, 6, 32, 14], empty: [16, 12, 3, 0, 0, 0, 0], quar: [0, 0, 0, 0, 0, 0, 0] },
    15: { ready: [32, 22, 5, 8, 4, 26, 10], empty: [12, 9, 2, 0, 0, 0, 0], quar: [0, 0, 0, 0, 0, 0, 0] },
  };

  for (const o of initialOutlets) {
    const oid = o.outlet_id!;
    const preset = outletStockPresets[oid] || outletStockPresets[1];
    INITIAL_PRODUCTS.forEach((prod, idx) => {
      inventoryRows.push({
        id: invId++,
        owner_type: 'Outlet',
        owner_id: oid,
        product_id: prod.id,
        kode_sku: prod.kode_sku,
        nama_produk: prod.nama_produk,
        berat_kg: prod.berat_kg,
        harga_het: prod.harga_het,
        stock_ready: preset.ready[idx],
        stock_empty: preset.empty[idx],
        stock_quarantined: preset.quar[idx],
        kapasitas_target: idx < 2 ? 50 : 20,
        last_updated_at: o.last_stock_update || nowIso,
      });
    });
  }
  setStorage(STORAGE_KEYS.INVENTORY, JSON.stringify(inventoryRows));

  // 6. Seed Two-Way Tickets (Outlet <-> Agent & Agent <-> Pertamina)
  const initialTickets: TicketRecord[] = [];
  setStorage(STORAGE_KEYS.TICKETS, JSON.stringify(initialTickets));

  // 7. Seed Initial Consumer WhatsApp Order Logs
  const initialOrders: ConsumerOrderLog[] = [];
  setStorage(STORAGE_KEYS.ORDER_LOGS, JSON.stringify(initialOrders));
  setStorage(STORAGE_KEYS.VERSION, CURRENT_SEED_VERSION);
}

initializeMockStore();

export function resetToDefaultBandungData(): void {
  initializeMockStore(true);
}

// ==============================================================================
// DEMO ACCOUNTS HELPER (For 1-Click Role Switching & Testing)
// ==============================================================================
export function getDemoRoleAccounts(): Array<{
  role: 'Konsumen' | 'Outlet' | 'Agent' | 'Pertamina';
  label: string;
  subtitle: string;
  email: string;
  phone: string;
}> {
  return [
    {
      role: 'Konsumen',
      label: 'Konsumen (End-User)',
      subtitle: 'Dewi Sartika — Warga Coblong, Kota Bandung',
      email: 'konsumen.bandung@pds.id',
      phone: '081122334455',
    },
    {
      role: 'Outlet',
      label: 'Outlet / Pangkalan PDS',
      subtitle: 'Pangkalan Bright Gas Mitra Mart Dago (Coblong)',
      email: 'pangkalan.dago@mitra.id',
      phone: '081399887766',
    },
    {
      role: 'Agent',
      label: 'Agent (Manajer Area)',
      subtitle: 'PT Gas Delivery Pasundan (8 Outlet Binaan)',
      email: 'agen.bandungkota@pertamina-mitra.id',
      phone: '081298765432',
    },
    {
      role: 'Pertamina',
      label: 'Pertamina (SAM Retail & Auditor)',
      subtitle: 'Ir. Satria Wibowo — Command Center Bandung Raya',
      email: 'auditor.bandung@pertamina.com',
      phone: '08112000135',
    },
  ];
}

// ==============================================================================
// HAVERSINE DISTANCE CALCULATION (Zero API Rate-Limit Risk)
// ==============================================================================
export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371; // Earth radius in km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

// ==============================================================================
// AUTHENTICATION & PROFILE METHODS
// ==============================================================================

export async function checkAdminExists(): Promise<boolean> {
  initializeMockStore();
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('id')
        .in('role', ['Admin', 'Pertamina'])
        .limit(1);
      if (!error && data && data.length > 0) return true;
    } catch {}
  }

  const rawUsers = getStorage(STORAGE_KEYS.USERS);
  if (!rawUsers) return false;
  const users: UserProfile[] = JSON.parse(rawUsers);
  return users.some(u => u.role === 'Admin' || u.role === 'Pertamina');
}

export async function checkEmailExists(email: string, excludeUserId?: string): Promise<boolean> {
  initializeMockStore();
  const normEmail = email.trim().toLowerCase();
  if (isSupabaseConfigured) {
    try {
      let query = supabase.from('users').select('id').ilike('email', normEmail);
      if (excludeUserId) query = query.neq('id', excludeUserId);
      const { data } = await query.limit(1);
      if (data && data.length > 0) return true;
    } catch {}
  }

  const users: UserProfile[] = JSON.parse(getStorage(STORAGE_KEYS.USERS) || '[]');
  return users.some(u => u.email.toLowerCase() === normEmail && u.id !== excludeUserId);
}

export async function checkPhoneExists(phone: string, excludeUserId?: string): Promise<boolean> {
  initializeMockStore();
  const normPhone = phone.trim();
  if (isSupabaseConfigured) {
    try {
      let query = supabase.from('users').select('id').eq('no_telepon', normPhone);
      if (excludeUserId) query = query.neq('id', excludeUserId);
      const { data } = await query.limit(1);
      if (data && data.length > 0) return true;
    } catch {}
  }

  const users: UserProfile[] = JSON.parse(getStorage(STORAGE_KEYS.USERS) || '[]');
  return users.some(u => u.no_telepon === normPhone && u.id !== excludeUserId);
}

export async function authenticate(
  identifier: string,
  password: string
): Promise<{ user: UserProfile | null; error: string | null }> {
  initializeMockStore();
  const ident = identifier.trim().toLowerCase();

  if (isSupabaseConfigured) {
    try {
      let emailToUse = ident;
      if (!ident.includes('@')) {
        const { data } = await supabase
          .from('users')
          .select('email')
          .eq('no_telepon', ident)
          .single();
        if (data && data.email) {
          emailToUse = data.email;
        }
      }

      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email: emailToUse,
        password: password,
      });

      if (authError || !authData.user) {
        return {
          user: null,
          error:
            authError?.message === 'Invalid login credentials'
              ? 'Email atau kata sandi tidak sesuai.'
              : authError?.message || 'Login gagal.',
        };
      }

      const { data: profile } = await supabase
        .from('users')
        .select('*')
        .eq('id', authData.user.id)
        .single();

      if (profile) {
        if (!profile.is_active) {
          await supabase.auth.signOut();
          return { user: null, error: 'Akun ini sedang nonaktif. Silakan hubungi Admin Pertamina.' };
        }
        return { user: profile as UserProfile, error: null };
      }

      return {
        user: {
          id: authData.user.id,
          email: authData.user.email || emailToUse,
          nama_lengkap:
            authData.user.user_metadata?.nama_lengkap ||
            authData.user.email?.split('@')[0] ||
            'Pengguna',
          role: authData.user.user_metadata?.role || 'Outlet',
          no_telepon: authData.user.user_metadata?.no_telepon || '',
          created_at: authData.user.created_at || new Date().toISOString(),
          is_active: true,
        },
        error: null,
      };
    } catch (err: any) {
      return { user: null, error: err?.message || 'Terjadi kesalahan sistem autentikasi.' };
    }
  }

  // Local fallback
  const users: UserProfile[] = JSON.parse(getStorage(STORAGE_KEYS.USERS) || '[]');
  const found = users.find(u => u.email.toLowerCase() === ident || u.no_telepon === ident);

  if (!found) {
    return { user: null, error: 'Email/No. HP atau password tidak ditemukan.' };
  }
  if (!found.is_active) {
    return { user: null, error: 'Akun ini sedang nonaktif. Silakan hubungi Admin Pertamina.' };
  }

  return { user: found, error: null };
}

export async function registerUser(
  email: string,
  phone: string,
  password: string,
  role: UserRole,
  namaLengkap?: string
): Promise<UserProfile> {
  initializeMockStore();
  const normEmail = email.trim().toLowerCase();
  const normPhone = phone.trim();

  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase.auth.signUp({
        email: normEmail,
        password: password,
        options: {
          data: {
            role: role,
            no_telepon: normPhone,
            nama_lengkap: namaLengkap || '',
          },
        },
      });

      if (!error && data.user) {
        const profile: UserProfile = {
          id: data.user.id,
          email: normEmail,
          no_telepon: normPhone,
          nama_lengkap: namaLengkap,
          role: role,
          is_active: true,
          created_at: new Date().toISOString(),
        };
        await supabase.from('users').upsert(profile);
        return profile;
      }
    } catch (err: any) {
      console.warn('Supabase signup fallback to local store:', err);
    }
  }

  const users: UserProfile[] = JSON.parse(getStorage(STORAGE_KEYS.USERS) || '[]');
  const newProfile: UserProfile = {
    id: `user-${Date.now()}`,
    email: normEmail,
    no_telepon: normPhone,
    nama_lengkap: namaLengkap || normEmail.split('@')[0],
    role: role,
    is_active: true,
    created_at: new Date().toISOString().replace('T', ' ').slice(0, 19),
  };
  users.push(newProfile);
  setStorage(STORAGE_KEYS.USERS, JSON.stringify(users));
  return newProfile;
}

export async function changePassword(newPassword: string): Promise<boolean> {
  if (isSupabaseConfigured) {
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (!error) return true;
    } catch {}
  }
  return true;
}

export async function updateUserProfile(
  userId: string,
  updates: Partial<UserProfile>
): Promise<UserProfile | null> {
  initializeMockStore();
  if (isSupabaseConfigured) {
    try {
      await supabase.from('users').update(updates).eq('id', userId);
    } catch (err) {
      console.warn('updateUserProfile Supabase error:', err);
    }
  }

  const users: UserProfile[] = JSON.parse(getStorage(STORAGE_KEYS.USERS) || '[]');
  const idx = users.findIndex(u => u.id === userId);
  if (idx === -1) return null;

  const current = users[idx];
  const updatedUser: UserProfile = {
    ...current,
    ...updates,
  };
  users[idx] = updatedUser;
  setStorage(STORAGE_KEYS.USERS, JSON.stringify(users));

  // If user is linked to an outlet, sync outlet record as well
  if (updatedUser.linked_outlet_id || updatedUser.role === 'Outlet') {
    const outlets: Outlet[] = JSON.parse(getStorage(STORAGE_KEYS.OUTLET) || '[]');
    const oIdx = outlets.findIndex(
      o => o.outlet_id === updatedUser.linked_outlet_id || o.user_id === userId
    );
    if (oIdx !== -1) {
      outlets[oIdx] = {
        ...outlets[oIdx],
        nama_outlet: updatedUser.nama_outlet || outlets[oIdx].nama_outlet,
        nama_penanggungjawab:
          updatedUser.nama_penanggungjawab ||
          updatedUser.nama_lengkap ||
          outlets[oIdx].nama_penanggungjawab,
        no_hp_outlet: updatedUser.no_telepon || outlets[oIdx].no_hp_outlet,
        alamat_lengkap: updatedUser.alamat_lengkap || outlets[oIdx].alamat_lengkap,
        nama_jalan: updatedUser.nama_jalan || outlets[oIdx].nama_jalan,
        kecamatan: updatedUser.kecamatan || outlets[oIdx].kecamatan,
        kelurahan: updatedUser.kelurahan || outlets[oIdx].kelurahan,
        kota_kabupaten: updatedUser.kota_kabupaten || outlets[oIdx].kota_kabupaten,
        kode_pos: updatedUser.kode_pos || outlets[oIdx].kode_pos,
        provinsi: updatedUser.provinsi || outlets[oIdx].provinsi,
        jam_buka: updatedUser.jam_buka || outlets[oIdx].jam_buka,
        jam_tutup: updatedUser.jam_tutup || outlets[oIdx].jam_tutup,
        latitude:
          updatedUser.latitude !== undefined && updatedUser.latitude !== null
            ? updatedUser.latitude
            : outlets[oIdx].latitude,
        longitude:
          updatedUser.longitude !== undefined && updatedUser.longitude !== null
            ? updatedUser.longitude
            : outlets[oIdx].longitude,
        updated_at: new Date().toISOString(),
      };
      setStorage(STORAGE_KEYS.OUTLET, JSON.stringify(outlets));
    }
  }

  // If user is linked to a mitra (Agent), sync mitra record as well
  if (updatedUser.linked_mitra_id || updatedUser.role === 'Agent') {
    const mitras: MitraAgen[] = JSON.parse(getStorage(STORAGE_KEYS.MITRA) || '[]');
    const mIdx = mitras.findIndex(
      m => m.mitra_id === updatedUser.linked_mitra_id || m.user_id === userId
    );
    if (mIdx !== -1) {
      mitras[mIdx] = {
        ...mitras[mIdx],
        nama_agen: updatedUser.nama_agen || mitras[mIdx].nama_agen,
        nama_manager:
          updatedUser.nama_manager || updatedUser.nama_lengkap || mitras[mIdx].nama_manager,
        no_hp_manager:
          updatedUser.no_hp_manager || updatedUser.no_telepon || mitras[mIdx].no_hp_manager,
        alamat_lengkap: updatedUser.alamat_lengkap || mitras[mIdx].alamat_lengkap,
        nama_jalan: updatedUser.nama_jalan || mitras[mIdx].nama_jalan,
        kecamatan: updatedUser.kecamatan || mitras[mIdx].kecamatan,
        kelurahan: updatedUser.kelurahan || mitras[mIdx].kelurahan,
        kota_kab: updatedUser.kota_kabupaten || mitras[mIdx].kota_kab,
        kode_pos: updatedUser.kode_pos || mitras[mIdx].kode_pos,
        provinsi: updatedUser.provinsi || mitras[mIdx].provinsi,
        kapasitas_gudang_tabung:
          updatedUser.kapasitas_gudang_tabung || mitras[mIdx].kapasitas_gudang_tabung,
        kuota_bulanan_tabung:
          updatedUser.kuota_bulanan_tabung || mitras[mIdx].kuota_bulanan_tabung,
        sppbe_asal: updatedUser.sppbe_asal || mitras[mIdx].sppbe_asal,
        latitude:
          updatedUser.latitude !== undefined && updatedUser.latitude !== null
            ? updatedUser.latitude
            : mitras[mIdx].latitude,
        longitude:
          updatedUser.longitude !== undefined && updatedUser.longitude !== null
            ? updatedUser.longitude
            : mitras[mIdx].longitude,
        updated_at: new Date().toISOString(),
      };
      setStorage(STORAGE_KEYS.MITRA, JSON.stringify(mitras));
    }
  }

  return updatedUser;
}

export async function getAllAdmins(): Promise<UserProfile[]> {
  initializeMockStore();
  const users: UserProfile[] = JSON.parse(getStorage(STORAGE_KEYS.USERS) || '[]');
  return users.filter(u => u.role === 'Admin' || u.role === 'Pertamina');
}

export async function getAllUsers(): Promise<UserProfile[]> {
  initializeMockStore();
  return JSON.parse(getStorage(STORAGE_KEYS.USERS) || '[]');
}

export async function setAdminActiveStatus(adminId: string, isActive: boolean): Promise<void> {
  if (isSupabaseConfigured) {
    try {
      await supabase.from('users').update({ is_active: isActive }).eq('id', adminId);
    } catch {}
  }

  const users: UserProfile[] = JSON.parse(getStorage(STORAGE_KEYS.USERS) || '[]');
  const idx = users.findIndex(u => u.id === adminId);
  if (idx !== -1) {
    users[idx].is_active = isActive;
    setStorage(STORAGE_KEYS.USERS, JSON.stringify(users));
  }
}

// ==============================================================================
// MASTER PRODUCTS & MULTI-TIER INVENTORY METHODS
// ==============================================================================

export async function getProducts(): Promise<ProductItem[]> {
  initializeMockStore();
  const raw = getStorage(STORAGE_KEYS.PRODUCTS);
  if (!raw) return INITIAL_PRODUCTS;
  return JSON.parse(raw);
}

export async function getAllInventoryBalances(): Promise<InventoryBalance[]> {
  initializeMockStore();
  return JSON.parse(getStorage(STORAGE_KEYS.INVENTORY) || '[]');
}

export async function getOwnerInventory(
  ownerType: 'Agent' | 'Outlet',
  ownerId: number
): Promise<InventoryBalance[]> {
  initializeMockStore();
  const allInv: InventoryBalance[] = JSON.parse(getStorage(STORAGE_KEYS.INVENTORY) || '[]');
  const products = await getProducts();
  const ownerRows = allInv.filter(r => r.owner_type === ownerType && r.owner_id === ownerId);

  if (ownerRows.length > 0) {
    return ownerRows;
  }

  // Generate default rows if a newly created outlet/agent has none yet
  const nowIso = new Date().toISOString();
  let nextId = allInv.length > 0 ? Math.max(...allInv.map(i => i.id)) + 1 : 1;
  const created: InventoryBalance[] = products.map(p => ({
    id: nextId++,
    owner_type: ownerType,
    owner_id: ownerId,
    product_id: p.id,
    kode_sku: p.kode_sku,
    nama_produk: p.nama_produk,
    berat_kg: p.berat_kg,
    harga_het: p.harga_het,
    stock_ready: ownerType === 'Agent' ? 200 : 15,
    stock_empty: 0,
    stock_quarantined: 0,
    kapasitas_target: ownerType === 'Agent' ? 500 : 40,
    last_updated_at: nowIso,
  }));

  allInv.push(...created);
  setStorage(STORAGE_KEYS.INVENTORY, JSON.stringify(allInv));
  return created;
}

export function deriveStockStatusFromInventory(inv: InventoryBalance[]): StockAvailabilityStatus {
  // Focus on main LPG cylinders (5.5kg, 12kg, 50kg)
  const mainGasReady = inv
    .filter(i => i.product_id === 1 || i.product_id === 2 || i.product_id === 3)
    .reduce((sum, i) => sum + i.stock_ready, 0);

  if (mainGasReady <= 0) return 'Habis';
  if (mainGasReady <= 10) return 'Menipis';
  return 'Tersedia';
}

export async function batchUpdateInventory(
  ownerType: 'Agent' | 'Outlet',
  ownerId: number,
  updates: Array<{
    product_id: number;
    stock_ready: number;
    stock_empty: number;
    stock_quarantined: number;
  }>
): Promise<InventoryBalance[]> {
  initializeMockStore();
  const nowIso = new Date().toISOString();
  const allInv: InventoryBalance[] = JSON.parse(getStorage(STORAGE_KEYS.INVENTORY) || '[]');

  for (const u of updates) {
    const idx = allInv.findIndex(
      r => r.owner_type === ownerType && r.owner_id === ownerId && r.product_id === u.product_id
    );
    if (idx !== -1) {
      allInv[idx].stock_ready = Math.max(0, Number(u.stock_ready) || 0);
      allInv[idx].stock_empty = Math.max(0, Number(u.stock_empty) || 0);
      allInv[idx].stock_quarantined = Math.max(0, Number(u.stock_quarantined) || 0);
      allInv[idx].last_updated_at = nowIso;
    }
  }

  setStorage(STORAGE_KEYS.INVENTORY, JSON.stringify(allInv));

  // If Outlet, automatically sync stock_status and last_stock_update on the Outlet record
  const updatedOwnerInv = allInv.filter(r => r.owner_type === ownerType && r.owner_id === ownerId);
  if (ownerType === 'Outlet') {
    const outlets: Outlet[] = JSON.parse(getStorage(STORAGE_KEYS.OUTLET) || '[]');
    const oIdx = outlets.findIndex(o => o.outlet_id === ownerId);
    if (oIdx !== -1) {
      outlets[oIdx].stock_status = deriveStockStatusFromInventory(updatedOwnerInv);
      outlets[oIdx].last_stock_update = nowIso;
      outlets[oIdx].updated_at = nowIso;
      setStorage(STORAGE_KEYS.OUTLET, JSON.stringify(outlets));
    }
  }

  return updatedOwnerInv;
}

export async function updateOutletOperationalStatus(
  outletId: number,
  isOpenNow: boolean,
  stockStatus?: StockAvailabilityStatus
): Promise<Outlet | null> {
  initializeMockStore();
  const nowIso = new Date().toISOString();
  const outlets: Outlet[] = JSON.parse(getStorage(STORAGE_KEYS.OUTLET) || '[]');
  const idx = outlets.findIndex(o => o.outlet_id === outletId);
  if (idx === -1) return null;

  outlets[idx].is_open_now = isOpenNow;
  if (stockStatus) {
    outlets[idx].stock_status = stockStatus;
  }
  outlets[idx].last_stock_update = nowIso;
  outlets[idx].updated_at = nowIso;
  setStorage(STORAGE_KEYS.OUTLET, JSON.stringify(outlets));
  return getOutletById(outletId);
}

export async function triggerEmergencyEmptyStock(outletId: number): Promise<Outlet | null> {
  initializeMockStore();
  const nowIso = new Date().toISOString();
  const allInv: InventoryBalance[] = JSON.parse(getStorage(STORAGE_KEYS.INVENTORY) || '[]');

  for (let i = 0; i < allInv.length; i++) {
    if (allInv[i].owner_type === 'Outlet' && allInv[i].owner_id === outletId) {
      // Move ready cylinders to empty return when sold out offline
      if (allInv[i].product_id <= 3) {
        allInv[i].stock_empty += allInv[i].stock_ready;
      }
      allInv[i].stock_ready = 0;
      allInv[i].last_updated_at = nowIso;
    }
  }
  setStorage(STORAGE_KEYS.INVENTORY, JSON.stringify(allInv));

  const outlets: Outlet[] = JSON.parse(getStorage(STORAGE_KEYS.OUTLET) || '[]');
  const idx = outlets.findIndex(o => o.outlet_id === outletId);
  if (idx !== -1) {
    outlets[idx].stock_status = 'Habis';
    outlets[idx].last_stock_update = nowIso;
    outlets[idx].updated_at = nowIso;
    setStorage(STORAGE_KEYS.OUTLET, JSON.stringify(outlets));
  }

  return getOutletById(outletId);
}

// ==============================================================================
// MITRA (DATA AGEN) & OUTLET DATABASE METHODS (ENRICHED WITH INVENTORY)
// ==============================================================================

export async function getAllMitra(): Promise<MitraAgen[]> {
  initializeMockStore();
  const mitras: MitraAgen[] = JSON.parse(getStorage(STORAGE_KEYS.MITRA) || '[]');
  const outlets: Outlet[] = JSON.parse(getStorage(STORAGE_KEYS.OUTLET) || '[]');
  const allInv: InventoryBalance[] = JSON.parse(getStorage(STORAGE_KEYS.INVENTORY) || '[]');

  return mitras.map(m => {
    const mInv = allInv.filter(r => r.owner_type === 'Agent' && r.owner_id === m.mitra_id);
    const totalReady = mInv.reduce((sum, i) => sum + i.stock_ready, 0);
    const totalEmpty = mInv.reduce((sum, i) => sum + i.stock_empty, 0);
    const totalQuar = mInv.reduce((sum, i) => sum + i.stock_quarantined, 0);

    return {
      ...m,
      jumlah_outlet: outlets.filter(o => o.mitra_id === m.mitra_id).length,
      inventory: mInv,
      total_ready_stock: totalReady,
      total_empty_stock: totalEmpty,
      total_quarantined_stock: totalQuar,
    };
  });
}

export async function getAllOutlets(): Promise<Outlet[]> {
  initializeMockStore();
  const mitras: MitraAgen[] = JSON.parse(getStorage(STORAGE_KEYS.MITRA) || '[]');
  const outlets: Outlet[] = JSON.parse(getStorage(STORAGE_KEYS.OUTLET) || '[]');
  const allInv: InventoryBalance[] = JSON.parse(getStorage(STORAGE_KEYS.INVENTORY) || '[]');

  const mitraMap = new Map(mitras.map(m => [m.mitra_id, m]));

  return outlets.map(o => {
    const parent = o.mitra_id ? mitraMap.get(o.mitra_id) : undefined;
    const oInv = allInv.filter(r => r.owner_type === 'Outlet' && r.owner_id === o.outlet_id);
    const totalReady = oInv.reduce((sum, i) => sum + i.stock_ready, 0);
    const totalEmpty = oInv.reduce((sum, i) => sum + i.stock_empty, 0);
    const totalQuar = oInv.reduce((sum, i) => sum + i.stock_quarantined, 0);
    const computedStatus = o.stock_status || deriveStockStatusFromInventory(oInv);

    return {
      ...o,
      nama_agen: parent?.nama_agen || 'PT Gas Delivery Pasundan',
      sold_to_agen: parent?.sold_to || 'SLD-BDG-8801',
      no_hp_agen: parent?.no_hp_manager || '081298765432',
      jam_buka: o.jam_buka || '07:30',
      jam_tutup: o.jam_tutup || '20:00',
      is_open_now: o.is_open_now ?? true,
      stock_status: computedStatus,
      inventory: oInv,
      total_ready_stock: totalReady,
      total_empty_stock: totalEmpty,
      total_quarantined_stock: totalQuar,
    };
  });
}

export async function getOutletById(outletId: number): Promise<Outlet | null> {
  const all = await getAllOutlets();
  return all.find(o => o.outlet_id === outletId) || null;
}

export async function getOutletForUser(user: UserProfile): Promise<Outlet | null> {
  const all = await getAllOutlets();
  if (user.linked_outlet_id) {
    const byLinked = all.find(o => o.outlet_id === user.linked_outlet_id);
    if (byLinked) return byLinked;
  }
  const byUserOrEmail = all.find(
    o =>
      o.user_id === user.id ||
      o.email_outlet.toLowerCase() === user.email.toLowerCase() ||
      o.no_hp_outlet === user.no_telepon
  );
  if (byUserOrEmail) return byUserOrEmail;

  // Fallback to Outlet #1 (Dago) for demo experience if newly registered outlet user
  return all[0] || null;
}

export async function getDashboardSummary() {
  const mitras = await getAllMitra();
  const outlets = await getAllOutlets();
  const tickets = await getAllTickets();

  const totalMitra = mitras.length;
  const totalOutlet = outlets.length;
  const baru = mitras.filter(m => m.status === 'Baru').length;
  const valid = mitras.filter(m => m.status === 'Valid').length;
  const review = mitras.filter(m => m.status === 'Perlu Review').length;

  const totalReadyAgent = mitras.reduce((s, m) => s + (m.total_ready_stock || 0), 0);
  const totalReadyOutlet = outlets.reduce((s, o) => s + (o.total_ready_stock || 0), 0);
  const totalQuarantined =
    mitras.reduce((s, m) => s + (m.total_quarantined_stock || 0), 0) +
    outlets.reduce((s, o) => s + (o.total_quarantined_stock || 0), 0);
  const pendingDoTickets = tickets.filter(
    t => t.recipient_role === 'Pertamina' && (t.status === 'Diajukan' || t.status === 'Ditinjau')
  ).length;
  const urgentSafetyTickets = tickets.filter(
    t => t.priority === 'Urgent_Safety' && t.status !== 'Selesai' && t.status !== 'Ditolak'
  ).length;

  return {
    totalMitra,
    totalOutlet,
    baru,
    valid,
    review,
    totalReadyAgent,
    totalReadyOutlet,
    totalQuarantined,
    pendingDoTickets,
    urgentSafetyTickets,
  };
}

export async function getRecentMitra(limit = 5): Promise<MitraAgen[]> {
  const all = await getAllMitra();
  return all.slice(0, limit);
}

export async function getMitraDetail(mitraId: number): Promise<{ mitra: MitraAgen | null; outlets: Outlet[] }> {
  const mitras = await getAllMitra();
  const outlets = await getAllOutlets();

  const mitra = mitras.find(m => m.mitra_id === mitraId) || null;
  const filteredOutlets = outlets.filter(o => o.mitra_id === mitraId);

  return { mitra, outlets: filteredOutlets };
}

export async function updateMitraStatus(mitraId: number, status: ValidationStatus): Promise<void> {
  const mitras: MitraAgen[] = JSON.parse(getStorage(STORAGE_KEYS.MITRA) || '[]');
  const idx = mitras.findIndex(m => m.mitra_id === mitraId);
  if (idx !== -1) {
    mitras[idx].status = status;
    mitras[idx].updated_at = new Date().toISOString();
    setStorage(STORAGE_KEYS.MITRA, JSON.stringify(mitras));
  }
}

export async function deleteMitraAgen(mitraId: number): Promise<string> {
  let deletedName = `ID ${mitraId}`;
  const mitras: MitraAgen[] = JSON.parse(getStorage(STORAGE_KEYS.MITRA) || '[]');
  const outlets: Outlet[] = JSON.parse(getStorage(STORAGE_KEYS.OUTLET) || '[]');

  const found = mitras.find(m => m.mitra_id === mitraId);
  if (found) {
    deletedName = found.nama_agen;
    const remainingMitra = mitras.filter(m => m.mitra_id !== mitraId);
    const remainingOutlets = outlets.filter(o => o.mitra_id !== mitraId);

    setStorage(STORAGE_KEYS.MITRA, JSON.stringify(remainingMitra));
    setStorage(STORAGE_KEYS.OUTLET, JSON.stringify(remainingOutlets));
    deleteMitraDraft(found.user_id);
  }

  return deletedName;
}

export async function getUserMitra(userId: string): Promise<MitraAgen | null> {
  const mitras = await getAllMitra();
  const users: UserProfile[] = JSON.parse(getStorage(STORAGE_KEYS.USERS) || '[]');
  const userObj = users.find(u => u.id === userId);
  if (userObj?.linked_mitra_id) {
    const byLinked = mitras.find(m => m.mitra_id === userObj.linked_mitra_id);
    if (byLinked) return byLinked;
  }
  return mitras.find(m => m.user_id === userId) || mitras[0] || null;
}

export async function saveMitraSubmission(
  userId: string,
  data: {
    nama_agen: string;
    kota_kab: string;
    keagenan: string;
    sold_to: string;
    nama_manager: string;
    no_hp_manager: string;
    email_agen: string;
    nama_jalan: string;
    kecamatan: string;
    kelurahan: string;
    kode_pos: string;
    provinsi: string;
    alamat_lengkap: string;
    outlet: Outlet[];
  },
  latitude: number,
  longitude: number
): Promise<number> {
  const createdAt = new Date().toISOString().replace('T', ' ').slice(0, 19);
  const mitras: MitraAgen[] = JSON.parse(getStorage(STORAGE_KEYS.MITRA) || '[]');
  const outlets: Outlet[] = JSON.parse(getStorage(STORAGE_KEYS.OUTLET) || '[]');

  const newMitraId = mitras.length > 0 ? Math.max(...mitras.map(m => m.mitra_id)) + 1 : 1;
  const newMitraObj: MitraAgen = {
    mitra_id: newMitraId,
    user_id: userId,
    nama_agen: data.nama_agen,
    kode_agen: `AGN-BDG-00${newMitraId}`,
    kota_kab: data.kota_kab,
    keagenan: data.keagenan,
    sold_to: data.sold_to,
    nama_manager: data.nama_manager,
    no_hp_manager: data.no_hp_manager,
    email_agen: data.email_agen,
    kapasitas_gudang_tabung: 1500,
    kuota_bulanan_tabung: 6000,
    sppbe_asal: 'SPPBE Gedebage Bandung',
    nama_jalan: data.nama_jalan,
    kecamatan: data.kecamatan,
    kelurahan: data.kelurahan,
    kode_pos: data.kode_pos,
    provinsi: data.provinsi,
    alamat_lengkap: data.alamat_lengkap,
    latitude,
    longitude,
    status: 'Baru',
    created_at: createdAt,
  };

  mitras.push(newMitraObj);

  let nextOutletId = outlets.length > 0 ? Math.max(...outlets.map(o => o.outlet_id || 0)) + 1 : 1;
  for (const o of data.outlet) {
    outlets.push({
      ...o,
      outlet_id: nextOutletId++,
      mitra_id: newMitraId,
      jam_buka: o.jam_buka || '07:30',
      jam_tutup: o.jam_tutup || '20:00',
      is_open_now: true,
      stock_status: 'Tersedia',
      last_stock_update: new Date().toISOString(),
      status_outlet: 'Aktif',
      created_at: createdAt,
    });
  }

  setStorage(STORAGE_KEYS.MITRA, JSON.stringify(mitras));
  setStorage(STORAGE_KEYS.OUTLET, JSON.stringify(outlets));
  deleteMitraDraft(userId);

  return newMitraId;
}

export async function updateMitraProfile(
  mitraId: number,
  data: Partial<MitraAgen>,
  latitude: number,
  longitude: number
): Promise<void> {
  const mitras: MitraAgen[] = JSON.parse(getStorage(STORAGE_KEYS.MITRA) || '[]');
  const idx = mitras.findIndex(m => m.mitra_id === mitraId);
  if (idx !== -1) {
    mitras[idx] = {
      ...mitras[idx],
      ...data,
      latitude,
      longitude,
      updated_at: new Date().toISOString(),
    };
    setStorage(STORAGE_KEYS.MITRA, JSON.stringify(mitras));
  }
}

export async function getUserOutlets(mitraId: number): Promise<Outlet[]> {
  const all = await getAllOutlets();
  return all.filter(o => o.mitra_id === mitraId);
}

export async function addOutlet(mitraId: number, outletData: Omit<Outlet, 'outlet_id' | 'mitra_id'>): Promise<Outlet> {
  const createdAt = new Date().toISOString();
  const outlets: Outlet[] = JSON.parse(getStorage(STORAGE_KEYS.OUTLET) || '[]');
  const nextId = outlets.length > 0 ? Math.max(...outlets.map(o => o.outlet_id || 0)) + 1 : 1;
  const newOutlet: Outlet = {
    ...outletData,
    outlet_id: nextId,
    mitra_id: mitraId,
    jam_buka: outletData.jam_buka || '07:30',
    jam_tutup: outletData.jam_tutup || '20:00',
    is_open_now: outletData.is_open_now ?? true,
    stock_status: outletData.stock_status || 'Tersedia',
    last_stock_update: createdAt,
    status_outlet: 'Aktif',
    created_at: createdAt,
  };
  outlets.push(newOutlet);
  setStorage(STORAGE_KEYS.OUTLET, JSON.stringify(outlets));

  // Initialize default inventory for this new outlet
  await getOwnerInventory('Outlet', nextId);
  return (await getOutletById(nextId)) || newOutlet;
}

export async function updateOutlet(
  outletId: number,
  mitraId: number,
  outletData: Partial<Outlet>,
  statusOutlet: OutletStatus
): Promise<void> {
  const outlets: Outlet[] = JSON.parse(getStorage(STORAGE_KEYS.OUTLET) || '[]');
  const idx = outlets.findIndex(o => o.outlet_id === outletId && (!mitraId || o.mitra_id === mitraId));
  if (idx !== -1) {
    outlets[idx] = {
      ...outlets[idx],
      ...outletData,
      status_outlet: statusOutlet,
      updated_at: new Date().toISOString(),
    };
    setStorage(STORAGE_KEYS.OUTLET, JSON.stringify(outlets));
  }
}

export async function setOutletStatus(outletId: number, mitraId: number, status: OutletStatus): Promise<void> {
  const outlets: Outlet[] = JSON.parse(getStorage(STORAGE_KEYS.OUTLET) || '[]');
  const idx = outlets.findIndex(o => o.outlet_id === outletId && (!mitraId || o.mitra_id === mitraId));
  if (idx !== -1) {
    outlets[idx].status_outlet = status;
    outlets[idx].updated_at = new Date().toISOString();
    setStorage(STORAGE_KEYS.OUTLET, JSON.stringify(outlets));
  }
}

// ==============================================================================
// TWO-WAY HIERARCHICAL TICKETING ENGINE (Outlet <-> Agent <-> Pertamina)
// ==============================================================================

export async function getAllTickets(): Promise<TicketRecord[]> {
  initializeMockStore();
  const tickets: TicketRecord[] = JSON.parse(getStorage(STORAGE_KEYS.TICKETS) || '[]');
  return tickets.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

export async function getTicketsForOutlet(outletId: number): Promise<TicketRecord[]> {
  const all = await getAllTickets();
  return all.filter(t => t.sender_role === 'Outlet' && t.sender_id === outletId);
}

export async function getTicketsForAgent(mitraId: number): Promise<{
  inbound: TicketRecord[];
  outbound: TicketRecord[];
}> {
  const all = await getAllTickets();
  return {
    inbound: all.filter(t => t.recipient_role === 'Agent' && t.recipient_id === mitraId),
    outbound: all.filter(t => t.sender_role === 'Agent' && t.sender_id === mitraId),
  };
}

export async function createTicket(payload: {
  sender_role: 'Outlet' | 'Agent';
  sender_id: number;
  sender_name: string;
  sender_kecamatan?: string;
  recipient_role: 'Agent' | 'Pertamina';
  recipient_id: number | null;
  recipient_name: string;
  kategori: TicketCategory;
  priority?: TicketPriority;
  judul: string;
  catatan_pengirim: string;
  sppbe_titik_serah?: string;
  items: Array<{ product_id: number; jumlah_diminta: number }>;
}): Promise<TicketRecord> {
  initializeMockStore();
  const allTickets: TicketRecord[] = JSON.parse(getStorage(STORAGE_KEYS.TICKETS) || '[]');
  const products = await getProducts();
  const nowIso = new Date().toISOString();

  const nextId = allTickets.length > 0 ? Math.max(...allTickets.map(t => t.id)) + 1 : 301;
  const prefix =
    payload.kategori === 'Tabung_Bocor_Cacat'
      ? 'SAFE'
      : payload.sender_role === 'Agent'
      ? 'DO-A2P'
      : 'TKT-O2A';
  const nomorTiket = `${prefix}-2610-${String(nextId).padStart(3, '0')}`;

  const priority: TicketPriority =
    payload.kategori === 'Tabung_Bocor_Cacat' ? 'Urgent_Safety' : payload.priority || 'Normal';

  const ticketItems: TicketItem[] = payload.items
    .filter(i => i.jumlah_diminta > 0)
    .map(i => {
      const p = products.find(prod => prod.id === i.product_id) || products[0];
      return {
        product_id: p.id,
        kode_sku: p.kode_sku,
        nama_produk: p.nama_produk,
        jumlah_diminta: i.jumlah_diminta,
        jumlah_disetujui: i.jumlah_diminta,
      };
    });

  const newTicket: TicketRecord = {
    id: nextId,
    nomor_tiket: nomorTiket,
    sender_role: payload.sender_role,
    sender_id: payload.sender_id,
    sender_name: payload.sender_name,
    sender_kecamatan: payload.sender_kecamatan,
    recipient_role: payload.recipient_role,
    recipient_id: payload.recipient_id,
    recipient_name: payload.recipient_name,
    kategori: payload.kategori,
    priority,
    status: 'Diajukan',
    judul: payload.judul,
    catatan_pengirim: payload.catatan_pengirim,
    sppbe_titik_serah: payload.sppbe_titik_serah,
    items: ticketItems,
    created_at: nowIso,
    updated_at: nowIso,
  };

  allTickets.unshift(newTicket);
  setStorage(STORAGE_KEYS.TICKETS, JSON.stringify(allTickets));

  // Mitigasi Risiko 2 (Safety): Jika tiket Tabung Bocor/Cacat dari Outlet, otomatis karantina stok tersebut dari stok jual!
  if (payload.sender_role === 'Outlet' && payload.kategori === 'Tabung_Bocor_Cacat') {
    const allInv: InventoryBalance[] = JSON.parse(getStorage(STORAGE_KEYS.INVENTORY) || '[]');
    for (const item of ticketItems) {
      const idx = allInv.findIndex(
        r => r.owner_type === 'Outlet' && r.owner_id === payload.sender_id && r.product_id === item.product_id
      );
      if (idx !== -1) {
        const deduct = Math.min(allInv[idx].stock_ready, item.jumlah_diminta);
        allInv[idx].stock_ready = Math.max(0, allInv[idx].stock_ready - deduct);
        allInv[idx].stock_quarantined += deduct;
        allInv[idx].last_updated_at = nowIso;
        if (deduct > 0 && deduct < item.jumlah_diminta) {
          item.jumlah_diminta = deduct;
          item.jumlah_disetujui = deduct;
        }
      }
    }
    setStorage(STORAGE_KEYS.INVENTORY, JSON.stringify(allInv));
    setStorage(STORAGE_KEYS.TICKETS, JSON.stringify(allTickets));

    // Refresh Outlet stock_status after quarantining cylinders
    const outletInv = allInv.filter(r => r.owner_type === 'Outlet' && r.owner_id === payload.sender_id);
    const outlets: Outlet[] = JSON.parse(getStorage(STORAGE_KEYS.OUTLET) || '[]');
    const outIdx = outlets.findIndex(o => o.outlet_id === payload.sender_id);
    if (outIdx !== -1) {
      outlets[outIdx].stock_status = deriveStockStatusFromInventory(outletInv);
      outlets[outIdx].last_stock_update = nowIso;
      setStorage(STORAGE_KEYS.OUTLET, JSON.stringify(outlets));
    }
  }

  return newTicket;
}

export async function updateTicketWorkflow(
  ticketId: number,
  updates: {
    status: TicketStatus;
    catatan_tanggapan?: string;
    sppbe_titik_serah?: string;
    armada_pengangkut?: string;
    jadwal_dropping?: string;
    approved_quantities?: Record<number, number>; // product_id -> jumlah_disetujui
  }
): Promise<TicketRecord | null> {
  initializeMockStore();
  const allTickets: TicketRecord[] = JSON.parse(getStorage(STORAGE_KEYS.TICKETS) || '[]');
  const idx = allTickets.findIndex(t => t.id === ticketId);
  if (idx === -1) return null;

  const prevStatus = allTickets[idx].status;
  const ticket = allTickets[idx];
  const nowIso = new Date().toISOString();

  // Prevent re-opening or re-applying inventory on already terminal tickets
  const isAlreadyTerminal = prevStatus === 'Selesai' || prevStatus === 'Ditolak' || Boolean(ticket.inventory_applied);

  if (updates.approved_quantities && !isAlreadyTerminal) {
    ticket.items = ticket.items.map(item => ({
      ...item,
      jumlah_disetujui:
        updates.approved_quantities![item.product_id] !== undefined
          ? Math.max(0, Number(updates.approved_quantities![item.product_id]))
          : item.jumlah_disetujui,
    }));
  }

  if (!isAlreadyTerminal) {
    ticket.status = updates.status;
  }
  if (updates.catatan_tanggapan !== undefined) ticket.catatan_tanggapan = updates.catatan_tanggapan;
  if (updates.sppbe_titik_serah !== undefined) ticket.sppbe_titik_serah = updates.sppbe_titik_serah;
  if (updates.armada_pengangkut !== undefined) ticket.armada_pengangkut = updates.armada_pengangkut;
  if (updates.jadwal_dropping !== undefined) ticket.jadwal_dropping = updates.jadwal_dropping;
  ticket.updated_at = nowIso;

  // Automatic Inventory Movement when transitioning to 'Selesai' for the first time (idempotent)
  if (!isAlreadyTerminal && updates.status === 'Selesai') {
    const allInv: InventoryBalance[] = JSON.parse(getStorage(STORAGE_KEYS.INVENTORY) || '[]');

    // Case 1: Outlet <-> Agent Restock_Dropping finished -> Add to Outlet Ready Stock & Deduct from Agent Ready Stock
    if (ticket.sender_role === 'Outlet' && ticket.kategori === 'Restock_Dropping') {
      for (const item of ticket.items) {
        const requestedQty = item.jumlah_disetujui ?? item.jumlah_diminta;
        if (requestedQty <= 0) continue;

        const oIdx = allInv.findIndex(
          r => r.owner_type === 'Outlet' && r.owner_id === ticket.sender_id && r.product_id === item.product_id
        );
        const aIdx = ticket.recipient_id
          ? allInv.findIndex(
              r => r.owner_type === 'Agent' && r.owner_id === ticket.recipient_id && r.product_id === item.product_id
            )
          : -1;

        // Prevent warehouse overdraft / phantom cylinder creation
        const actualQty = aIdx !== -1 ? Math.min(requestedQty, allInv[aIdx].stock_ready) : requestedQty;
        item.jumlah_disetujui = actualQty;

        if (actualQty > 0 && oIdx !== -1) {
          allInv[oIdx].stock_ready += actualQty;
          allInv[oIdx].stock_empty = Math.max(0, allInv[oIdx].stock_empty - actualQty);
          allInv[oIdx].last_updated_at = nowIso;
        }
        if (actualQty > 0 && aIdx !== -1) {
          allInv[aIdx].stock_ready = Math.max(0, allInv[aIdx].stock_ready - actualQty);
          allInv[aIdx].stock_empty += actualQty;
          allInv[aIdx].last_updated_at = nowIso;
        }
      }
      setStorage(STORAGE_KEYS.INVENTORY, JSON.stringify(allInv));

      // Refresh Outlet stock_status
      const outletInv = allInv.filter(r => r.owner_type === 'Outlet' && r.owner_id === ticket.sender_id);
      const outlets: Outlet[] = JSON.parse(getStorage(STORAGE_KEYS.OUTLET) || '[]');
      const outIdx = outlets.findIndex(o => o.outlet_id === ticket.sender_id);
      if (outIdx !== -1) {
        outlets[outIdx].stock_status = deriveStockStatusFromInventory(outletInv);
        outlets[outIdx].last_stock_update = nowIso;
        setStorage(STORAGE_KEYS.OUTLET, JSON.stringify(outlets));
      }
    }

    // Case 2: Outlet <-> Agent Tabung_Bocor_Cacat finished -> Replace Outlet quarantined cylinders with Agent ready cylinders, move defective cylinders to Agent quarantine
    if (ticket.sender_role === 'Outlet' && ticket.kategori === 'Tabung_Bocor_Cacat') {
      for (const item of ticket.items) {
        const requestedQty = item.jumlah_disetujui ?? item.jumlah_diminta;
        if (requestedQty <= 0) continue;

        const oIdx = allInv.findIndex(
          r => r.owner_type === 'Outlet' && r.owner_id === ticket.sender_id && r.product_id === item.product_id
        );
        const aIdx = ticket.recipient_id
          ? allInv.findIndex(
              r => r.owner_type === 'Agent' && r.owner_id === ticket.recipient_id && r.product_id === item.product_id
            )
          : -1;

        const outletQuarantined = oIdx !== -1 ? Math.min(requestedQty, allInv[oIdx].stock_quarantined) : requestedQty;
        const actualQty = aIdx !== -1 ? Math.min(outletQuarantined, allInv[aIdx].stock_ready) : outletQuarantined;
        item.jumlah_disetujui = actualQty;

        if (actualQty > 0 && oIdx !== -1) {
          allInv[oIdx].stock_quarantined = Math.max(0, allInv[oIdx].stock_quarantined - actualQty);
          allInv[oIdx].stock_ready += actualQty;
          allInv[oIdx].last_updated_at = nowIso;
        }
        if (actualQty > 0 && aIdx !== -1) {
          allInv[aIdx].stock_ready = Math.max(0, allInv[aIdx].stock_ready - actualQty);
          allInv[aIdx].stock_quarantined += actualQty;
          allInv[aIdx].last_updated_at = nowIso;
        }
      }
      setStorage(STORAGE_KEYS.INVENTORY, JSON.stringify(allInv));

      // Refresh Outlet stock_status
      const outletInv = allInv.filter(r => r.owner_type === 'Outlet' && r.owner_id === ticket.sender_id);
      const outlets: Outlet[] = JSON.parse(getStorage(STORAGE_KEYS.OUTLET) || '[]');
      const outIdx = outlets.findIndex(o => o.outlet_id === ticket.sender_id);
      if (outIdx !== -1) {
        outlets[outIdx].stock_status = deriveStockStatusFromInventory(outletInv);
        outlets[outIdx].last_stock_update = nowIso;
        setStorage(STORAGE_KEYS.OUTLET, JSON.stringify(outlets));
      }
    }

    // Case 3: Agent <-> Pertamina Alokasi_DO_SPPBE finished -> Add approved DO to Agent Warehouse Ready Stock
    if (ticket.sender_role === 'Agent' && ticket.kategori === 'Alokasi_DO_SPPBE') {
      for (const item of ticket.items) {
        const qty = item.jumlah_disetujui ?? item.jumlah_diminta;
        if (qty <= 0) continue;
        const aIdx = allInv.findIndex(
          r => r.owner_type === 'Agent' && r.owner_id === ticket.sender_id && r.product_id === item.product_id
        );
        if (aIdx !== -1) {
          allInv[aIdx].stock_ready += qty;
          allInv[aIdx].stock_empty = Math.max(0, allInv[aIdx].stock_empty - qty);
          allInv[aIdx].last_updated_at = nowIso;
        }
      }
      setStorage(STORAGE_KEYS.INVENTORY, JSON.stringify(allInv));
    }

    // Case 4: Agent <-> Pertamina Tabung_Bocor_Cacat finished -> SPPBE replaces Agent quarantined cylinders with tested ready cylinders
    if (ticket.sender_role === 'Agent' && ticket.kategori === 'Tabung_Bocor_Cacat') {
      for (const item of ticket.items) {
        const qty = item.jumlah_disetujui ?? item.jumlah_diminta;
        if (qty <= 0) continue;
        const aIdx = allInv.findIndex(
          r => r.owner_type === 'Agent' && r.owner_id === ticket.sender_id && r.product_id === item.product_id
        );
        if (aIdx !== -1) {
          const actualQty = Math.min(qty, allInv[aIdx].stock_quarantined);
          item.jumlah_disetujui = actualQty;
          allInv[aIdx].stock_quarantined = Math.max(0, allInv[aIdx].stock_quarantined - actualQty);
          allInv[aIdx].stock_ready += actualQty;
          allInv[aIdx].last_updated_at = nowIso;
        }
      }
      setStorage(STORAGE_KEYS.INVENTORY, JSON.stringify(allInv));
    }

    ticket.inventory_applied = true;
  }

  allTickets[idx] = ticket;
  setStorage(STORAGE_KEYS.TICKETS, JSON.stringify(allTickets));

  return ticket;
}

// ==============================================================================
// CONSUMER WHATSAPP ORDER LOGS
// ==============================================================================

export async function getConsumerOrderLogs(): Promise<ConsumerOrderLog[]> {
  initializeMockStore();
  return JSON.parse(getStorage(STORAGE_KEYS.ORDER_LOGS) || '[]');
}

export async function addConsumerOrderLog(
  payload: Omit<ConsumerOrderLog, 'id' | 'created_at'>
): Promise<ConsumerOrderLog> {
  initializeMockStore();
  const logs: ConsumerOrderLog[] = JSON.parse(getStorage(STORAGE_KEYS.ORDER_LOGS) || '[]');
  const newLog: ConsumerOrderLog = {
    ...payload,
    id: `ORD-WA-${String(logs.length + 1).padStart(3, '0')}`,
    created_at: new Date().toISOString(),
  };
  logs.unshift(newLog);
  setStorage(STORAGE_KEYS.ORDER_LOGS, JSON.stringify(logs));
  return newLog;
}

// ==============================================================================
// VISIT LOCATIONS (RUTE LOKASI & PETA SEBARAN BANDUNG RAYA)
// ==============================================================================

export async function getVisitLocations(): Promise<VisitLocationItem[]> {
  const mitras = await getAllMitra();
  const outlets = await getAllOutlets();

  const results: VisitLocationItem[] = [];

  for (const m of mitras) {
    if (m.latitude !== null && m.longitude !== null && !isNaN(m.latitude) && !isNaN(m.longitude)) {
      results.push({
        id: `agen-${m.mitra_id}`,
        jenis_lokasi: 'Agen',
        nama_lokasi: m.nama_agen,
        nama_agen: m.nama_agen,
        provinsi: m.provinsi,
        kota_kab: m.kota_kab,
        kecamatan: m.kecamatan,
        alamat_lengkap: m.alamat_lengkap,
        latitude: m.latitude,
        longitude: m.longitude,
        status_lokasi: m.status,
        total_ready_stock: m.total_ready_stock,
        no_hp: m.no_hp_manager,
        jam_operasional: '07:00 - 18:00 WIB (Gudang Induk)',
      });
    }
  }

  for (const o of outlets) {
    if (o.latitude !== null && o.longitude !== null && !isNaN(o.latitude) && !isNaN(o.longitude)) {
      results.push({
        id: `outlet-${o.outlet_id}`,
        jenis_lokasi: 'Outlet',
        nama_lokasi: o.nama_outlet,
        nama_agen: o.nama_agen || '-',
        provinsi: o.provinsi,
        kota_kab: o.kota_kabupaten,
        kecamatan: o.kecamatan,
        alamat_lengkap: o.alamat_lengkap,
        latitude: o.latitude,
        longitude: o.longitude,
        status_lokasi: o.status_outlet,
        is_open_now: o.is_open_now,
        stock_status: o.stock_status,
        total_ready_stock: o.total_ready_stock,
        no_hp: o.no_hp_outlet,
        jam_operasional: `${o.jam_buka || '07:30'} - ${o.jam_tutup || '20:00'} WIB`,
      });
    }
  }

  return results;
}

// ==============================================================================
// MITRA DRAFT PERSISTENCE
// ==============================================================================

export async function getMitraDraft(userId: string): Promise<MitraDraftPayload | null> {
  const raw = getStorage(`${STORAGE_KEYS.DRAFTS}_${userId}`);
  return raw ? JSON.parse(raw) : null;
}

export async function saveMitraDraft(userId: string, draftPayload: MitraDraftPayload): Promise<void> {
  setStorage(`${STORAGE_KEYS.DRAFTS}_${userId}`, JSON.stringify(draftPayload));
}

export async function deleteMitraDraft(userId: string): Promise<void> {
  removeStorage(`${STORAGE_KEYS.DRAFTS}_${userId}`);
}
