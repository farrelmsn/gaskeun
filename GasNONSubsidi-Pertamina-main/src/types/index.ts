export type GasProductType =
  | "bright_gas_5_5"
  | "bright_gas_12"
  | "bright_gas_can_220"
  | "elpiji_50";

export type StockStatus = "ready" | "limited" | "out_of_stock";

export interface GasProductStock {
  productId: GasProductType;
  productName: string;
  weight: string;
  status: StockStatus;
  quantity: number;
  price?: number;
}

export type EntityCategory = "agen" | "outlet";

export type RegionArea =
  | "Kota Bandung"
  | "Kabupaten Bandung"
  | "Kota Cimahi"
  | "Kabupaten Bandung Barat"
  | "Kabupaten Sumedang"
  | "Kabupaten Garut";

export interface GasEntity {
  id: string;
  dbId?: number;
  name: string;
  type: EntityCategory;
  region: RegionArea;
  subdistrict: string; // Kecamatan
  address: string;
  latitude: number;
  longitude: number;
  phone: string;
  whatsapp: string;
  operatingHours: string;
  pdsStatus: boolean; // Pertamina Delivery Service (Layanan pesan antar)
  affiliatedAgentId?: string;
  affiliatedAgentName?: string;
  affiliatedAgentPhone?: string;
  affiliatedAgentManager?: string;
  affiliatedAgentAddress?: string;
  affiliatedAgentHours?: string;
  affiliatedAgentLatitude?: number;
  affiliatedAgentLongitude?: number;
  stocks: GasProductStock[];
  lastUpdated: string;
  verificationBadge: "Pertamina Official" | "Mitra Resmi";
  isOpenNow?: boolean;
  status?: string;

  // Payment & Delivery settings
  nama_bank?: string;
  nomor_rekening?: string;
  atas_nama_rekening?: string;
  ongkir_55?: number;
  ongkir_12?: number;
}

export interface MapFilterState {
  searchQuery: string;
  selectedRegion: "all" | RegionArea;
  selectedType: "all" | EntityCategory;
  onlyPdsDelivery: boolean;
  productAvailability: "all" | GasProductType;
}

// === BACKEND / DATABASE & 3-ROLE DASHBOARD TYPES ===
export type UserRole =
  | "Konsumen"
  | "Outlet"
  | "Agent"
  | "Pertamina"
  | "Admin"
  | "Mitra";

export type ValidationStatus = "Baru" | "Valid" | "Perlu Review" | "Tidak Aktif";

export type OutletStatus =
  | "Pending_Approval"
  | "Aktif"
  | "Ditolak"
  | "Tidak Aktif";

export type OutletType = "Reguler" | "Modern Outlet";

export type StockAvailabilityStatus = "Tersedia" | "Menipis" | "Habis";

export type TicketCategory =
  | "Restock_Dropping"
  | "Tabung_Bocor_Cacat"
  | "Alokasi_DO_SPPBE"
  | "Material_Promosi"
  | "Administrasi";

export type TicketPriority = "Normal" | "Urgent_Safety";

export type TicketStatus =
  | "Diajukan"
  | "Ditinjau"
  | "Disetujui"
  | "Dalam_Pengiriman"
  | "Selesai"
  | "Ditolak";

export interface UserProfile {
  id: string;
  email: string;
  no_telepon: string;
  nama_lengkap?: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  linked_outlet_id?: number;
  linked_mitra_id?: number;

  // Biodata & Wilayah Operasional
  nama_jalan?: string;
  alamat_lengkap?: string;
  kecamatan?: string;
  kelurahan?: string;
  kota_kabupaten?: string;
  kode_pos?: string;
  provinsi?: string;
  latitude?: number | null;
  longitude?: number | null;

  // Metadata Operasional Peran
  nama_outlet?: string;
  nama_penanggungjawab?: string;
  tipe_outlet?: OutletType | "";
  jam_buka?: string;
  jam_tutup?: string;
  nama_agen?: string;
  sold_to?: string;
  nama_manager?: string;
  no_hp_manager?: string;
  kapasitas_gudang_tabung?: number;
  kuota_bulanan_tabung?: number;
  sppbe_asal?: string;
  unit_kerja?: string;
  nip_pegawai?: string;
  jabatan?: string;
  catatan_pengiriman?: string;
}

export interface ProductItem {
  id: number;
  kode_sku: string;
  nama_produk: string;
  nama_singkat: string;
  berat_kg: number;
  kategori: "Refill" | "Tabung Perdana" | "Komersil" | "Canister" | "Aksesori";
  harga_het: number;
  spesifikasi: string;
  fitur_keamanan: string;
  warna_aksen: string;
  is_active: boolean;
}

export interface InventoryBalance {
  id: number;
  owner_type: "Agent" | "Outlet";
  owner_id: number;
  product_id: number;
  kode_sku: string;
  nama_produk: string;
  berat_kg: number;
  harga_het: number;
  harga_jual?: number;
  harga_jual_source?: "AGENT" | "HET";
  stock_ready: number;
  stock_empty: number;
  stock_quarantined: number;
  kapasitas_target: number;
  last_updated_at: string;
}

export interface TicketItem {
  id?: number;
  ticket_id?: number;
  product_id: number;
  kode_sku: string;
  nama_produk: string;
  jumlah_diminta: number;
  jumlah_disetujui: number;
}

export interface TicketRecord {
  id: number;
  nomor_tiket: string;
  sender_role: "Outlet" | "Agent";
  sender_id: number;
  sender_name: string;
  sender_kecamatan?: string;
  recipient_role: "Agent" | "Pertamina";
  recipient_id: number | null;
  recipient_name: string;
  kategori: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  judul: string;
  catatan_pengirim: string;
  catatan_tanggapan?: string;
  sppbe_titik_serah?: string;
  armada_pengangkut?: string;
  jadwal_dropping?: string;
  inventory_applied?: boolean;
  items: TicketItem[];
  created_at: string;
  updated_at: string;
}

export interface LocationCandidate {
  display_name: string;
  latitude: number;
  longitude: number;
  query_used?: string;
}

export interface Outlet {
  outlet_id?: number;
  user_id?: string | null;
  mitra_id?: number;
  nama_agen?: string;
  sold_to_agen?: string;
  no_hp_agen?: string;
  tipe_outlet: OutletType | "";
  id_registrasi: string;
  nama_outlet: string;
  email_outlet: string;
  no_hp_outlet: string;
  nama_penanggungjawab: string;
  jam_buka?: string;
  jam_tutup?: string;
  is_open_now?: boolean;
  pds_active?: boolean;
  stock_status?: StockAvailabilityStatus;
  last_stock_update?: string;
  nama_jalan: string;
  kecamatan: string;
  kelurahan: string;
  kota_kabupaten: string;
  kode_pos: string;
  provinsi: string;
  alamat_lengkap: string;
  latitude: number | null;
  longitude: number | null;
  status_outlet: OutletStatus;
  catatan_verifikasi?: string;
  created_at?: string;
  updated_at?: string;

  // Enriched inventory
  inventory?: InventoryBalance[];
  total_ready_stock?: number;
  total_empty_stock?: number;
  total_quarantined_stock?: number;
  distance_km?: number;

  // Form helper / draft fields
  provinsi_code?: string;
  kota_kab_code?: string;
  kecamatan_code?: string;
  kelurahan_code?: string;
  address_signature?: string;
  location_confirmed?: boolean;

  // Payment & Ongkir configuration
  nama_bank?: string;
  nomor_rekening?: string;
  atas_nama_rekening?: string;
  ongkir_55?: number;
  ongkir_12?: number;
  location_candidates?: LocationCandidate[];
  selected_candidate?: number | null;
}

export interface MitraAgen {
  mitra_id: number;
  user_id: string;
  nama_agen: string;
  kode_agen?: string;
  kota_kab: string;
  keagenan: string;
  sold_to: string;
  nama_manager: string;
  no_hp_manager: string;
  email_agen: string;
  kapasitas_gudang_tabung?: number;
  kuota_bulanan_tabung?: number;
  sppbe_asal?: string;
  jam_operasional?: string;
  pds_active?: boolean;
  nama_jalan: string;
  kecamatan: string;
  kelurahan: string;
  kode_pos: string;
  provinsi: string;
  alamat_lengkap: string;
  latitude: number | null;
  longitude: number | null;
  status: ValidationStatus;
  catatan_verifikasi?: string;
  created_at: string;
  updated_at?: string;

  outlets?: Outlet[];
  jumlah_outlet?: number;
  inventory?: InventoryBalance[];
  total_ready_stock?: number;
  total_empty_stock?: number;
  total_quarantined_stock?: number;
}

export interface MitraDraftPayload {
  mitra_step: "data" | "outlet";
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
  agen_provinsi_code: string;
  agen_kota_kab_code: string;
  agen_kecamatan_code: string;
  agen_kelurahan_code: string;
  agen_address_signature?: string;
  latitude: number | null;
  longitude: number | null;
  selected_latitude?: number | null;
  selected_longitude?: number | null;
  location_confirmed: boolean;
  location_candidates: LocationCandidate[];
  selected_candidate: number | null;
  jumlah_outlet: number;
  outlet_data: Outlet[];
  agent_snapshot?: Partial<MitraDraftPayload>;
}

export interface RegionItem {
  code: string;
  name: string;
}

export interface VisitLocationItem {
  id: string;
  jenis_lokasi: "Agen" | "Outlet";
  nama_lokasi: string;
  nama_agen: string;
  provinsi: string;
  kota_kab: string;
  kecamatan?: string;
  alamat_lengkap: string;
  latitude: number;
  longitude: number;
  status_lokasi: string;
  is_open_now?: boolean;
  stock_status?: StockAvailabilityStatus;
  total_ready_stock?: number;
  no_hp?: string;
  jam_operasional?: string;
}

export interface ConsumerOrderLog {
  id: string;
  outlet_id: number;
  nama_outlet: string;
  no_hp_outlet: string;
  nama_produk: string;
  jumlah: number;
  total_estimasi: number;
  metode: "Pesan Antar (COD)" | "Ambil di Pangkalan";
  catatan_alamat: string;
  created_at: string;
}

export type OrderStatus = "Inquiry" | "Selesai" | "Dibatalkan";

export type HppSnapshotSource = "AGENT_AT_ENTRY" | "AGENT_AT_IMPORT" | "HET_FALLBACK";

export interface ConsumerOrder {
  id: number;
  outlet_id: number;
  nama_outlet: string;
  product_id: number;
  nama_produk: string;
  jumlah: number;
  metode_pengiriman: string;
  catatan_lokasi: string;
  created_at: string;
  status: OrderStatus;
  cleanCatatan: string;

  // Structured consumer checkout details
  user_id?: string;
  nama_konsumen?: string;
  no_hp_konsumen?: string;
  alamat_antar?: string;
  metode_pembayaran?: "COD" | "TRANSFER";
  ongkir?: number;
  total_bayar?: number;
  harga_jual?: number;
  harga_hpp_agen?: number;
  hpp_snapshot_source?: HppSnapshotSource;
  bukti_transfer_url?: string;
  tipe_penukaran?: string;
  keterangan_tukar?: string;
}

export interface OutletExcelRow {
  id: string;
  outlet_id: number;
  tanggal: string;
  nama_pelanggan: string;
  product_id: number;
  nama_produk: string;
  jumlah: number;
  harga_jual: number;
  total_harga: number;
  keterangan: string;
  harga_hpp_agen?: number;
  hpp_snapshot_source?: HppSnapshotSource;
  source_file?: string;
}

// === ERD CLASS NOTIFICATION (Tabel IV.57–IV.59) ===
export type NotificationCategory =
  | "Penjualan"
  | "Stok & Distribusi"
  | "Jaringan & Outlet"
  | "Akun & Sistem"
  | "Pangkalan Binaan"
  | "Kemitraan Regional"
  | "Keagenan Regional";

export interface SystemNotification {
  notification_id: string;
  user_id?: string;
  recipient_role: "Pertamina" | "Agent" | "Outlet" | "Konsumen" | "All";
  recipient_id?: number | string | null;
  sender_name: string;
  sender_role: string;
  category: NotificationCategory;
  title: string;
  message: string;
  detail_metadata?: Record<string, string | number>;
  action_nav?: string;
  action_label?: string;
  created_at: string;
  is_read: boolean;
}

// === ERD CLASS CONSUMER LOCATION (Tabel IV.33–IV.35) ===
export interface ConsumerLocationItem {
  location_id: string;
  consumer_id: string;
  user_id?: string;
  label: string;
  address: string;
  kecamatan?: string;
  kota_kabupaten?: string;
  latitude: number;
  longitude: number;
  is_primary: boolean;
  created_at: string;
  recipient_name?: string;
  phone?: string;
  notes?: string;
}

// === ERD CLASS STOCK TRANSFER (Tabel IV.45–IV.47) ===
export interface StockTransferRecord {
  transfer_id: string;
  agent_id: number;
  agent_name: string;
  outlet_id: number;
  outlet_name: string;
  product_id: number;
  product_name: string;
  quantity: number;
  stock_condition: "Ready" | "Empty" | "Quarantine";
  transfer_date: string;
  transfer_status: "Selesai" | "Dikonfirmasi";
  catatan?: string;
}

// === SURAT JALAN & LOGISTIK PENGIRIMAN GAS TERPADU (1-TO-MANY) ===
export interface SuratJalanItemRecord {
  id?: number | string;
  surat_jalan_id?: string;
  product_id: number;
  kode_sku: string;
  nama_produk: string;
  jumlah: number;
  satuan?: string;
  kondisi?: "Ready" | "Empty" | "Quarantine";
}

export interface SuratJalanRecord {
  id: string;
  nomor_surat_jalan: string;
  tanggal_pengiriman: string;
  agent_id: number;
  agent_name: string;
  outlet_id: number;
  outlet_name: string;
  total_tabung: number;
  status: "Diajukan" | "Dalam_Pengiriman" | "Selesai" | "Dibatalkan";
  armada?: string;
  driver?: string;
  catatan?: string;
  items: SuratJalanItemRecord[];
  created_at?: string;
}

// === AGENT SALES REPORT SUBMISSION TO PERTAMINA (Gambar IV.23) ===
export interface AgentSalesSubmission {
  submission_id: string;
  agent_id: number;
  agent_name: string;
  kota_kab: string;
  period_label: string;
  start_date: string;
  end_date: string;
  total_outlets_reporting: number;
  total_transactions: number;
  total_tubes_sold: number;
  total_sales_rp: number;
  status: "Terkirim ke Pertamina" | "Diverifikasi Pertamina";
  submitted_at: string;
  catatan?: string;
}

// === OUTLET DELIVERY SETTINGS (Radius Max 5KM & Ongkir Pribadi) ===
export interface OutletDeliverySettings {
  id?: number;
  outlet_id: number;
  is_pds_active: boolean;
  max_distance_km: number; // Max 5.0 km
  base_fee_55: number;     // Rp 5.000 default
  base_fee_12: number;     // Rp 10.000 default
  cost_per_km: number;     // Biaya tambahan per km jika ada
  catatan_pengiriman?: string;
  created_at?: string;
  updated_at?: string;
}

// === TRADE-IN & CYLINDER EXCHANGE PRICING MATRIX ===
export interface TradeInPricingItem {
  id?: number;
  outlet_id?: number | null; // null = standard master Pertamina
  product_id: number;
  exchange_type: "REFILL" | "TRADE_IN" | "NEW_CYLINDER";
  label: string;
  deskripsi_syarat: string;
  tabung_wajib_kembali: string;
  harga_gas: number;
  biaya_tabung: number;
  total_harga_satuan: number;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

// === PERTAMINA PEJABAT PENGAWAS PROFILE (Gambar Pengaturan Akun & Profil) ===
export interface PertaminaProfileRecord {
  id?: string;
  user_id?: string;
  nama_pejabat: string;
  nip_pegawai: string;
  email_dinas: string;
  no_telepon: string;
  jabatan_struktural: string;
  unit_kerja: string;
  alamat_kantor: string;
  created_at?: string;
  updated_at?: string;
}



