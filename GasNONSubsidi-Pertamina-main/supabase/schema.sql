-- ==============================================================================
-- GAS DELIVERY (NPSO PERTAMINA BANDUNG RAYA) - SUPABASE SCHEMA, AUTH TRIGGER & RLS
-- Single Database Relational Architecture for 3 Core Roles + Public Explorer
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. CUSTOM ENUMS
DO $$ BEGIN
    CREATE TYPE user_role_type AS ENUM ('Konsumen', 'Outlet', 'Agent', 'Pertamina', 'Admin', 'Mitra');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE ticket_category_type AS ENUM ('Restock_Dropping', 'Tabung_Bocor_Cacat', 'Alokasi_DO_SPPBE', 'Material_Promosi', 'Administrasi');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE ticket_priority_type AS ENUM ('Normal', 'Urgent_Safety');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE ticket_status_type AS ENUM ('Diajukan', 'Ditinjau', 'Disetujui', 'Dalam_Pengiriman', 'Selesai', 'Ditolak');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 2. USER PROFILES TABLE (Correlated 1:1 with auth.users)
CREATE TABLE IF NOT EXISTS public.users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT UNIQUE NOT NULL,
    no_telepon TEXT,
    nama_lengkap TEXT,
    role TEXT NOT NULL DEFAULT 'Outlet' CHECK (role IN ('Konsumen', 'Outlet', 'Agent', 'Pertamina', 'Admin', 'Mitra')),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_email ON public.users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON public.users(role);

-- 3. MASTER PRODUCTS TABLE (4 Varian Utama Gas Non-Subsidi Pertamina)
CREATE TABLE IF NOT EXISTS public.products (
    id SERIAL PRIMARY KEY,
    kode_sku TEXT UNIQUE NOT NULL,
    nama_produk TEXT NOT NULL,
    berat_kg NUMERIC(5,2) NOT NULL DEFAULT 0,
    kategori TEXT NOT NULL CHECK (kategori IN ('Refill', 'Tabung Perdana', 'Komersil', 'Canister', 'Aksesori')),
    harga_het NUMERIC(12,2) NOT NULL,
    spesifikasi TEXT,
    fitur_keamanan TEXT,
    warna_aksen TEXT DEFAULT '#0037B8',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. AGENTS TABLE (Manajer Area / Hub Distribusi Regional Bandung Raya)
CREATE TABLE IF NOT EXISTS public.mitra (
    mitra_id BIGSERIAL PRIMARY KEY,
    user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    nama_agen TEXT NOT NULL,
    kode_agen TEXT UNIQUE,
    kota_kab TEXT NOT NULL,
    keagenan TEXT NOT NULL DEFAULT 'Agen Resmi LPG Non-Subsidi',
    sold_to TEXT NOT NULL,
    nama_manager TEXT NOT NULL,
    no_hp_manager TEXT NOT NULL,
    email_agen TEXT NOT NULL,
    kapasitas_gudang_tabung INT NOT NULL DEFAULT 1500,
    kuota_bulanan_tabung INT NOT NULL DEFAULT 8000,
    sppbe_asal TEXT DEFAULT 'SPPBE Gedebage Bandung',
    jam_operasional TEXT NOT NULL DEFAULT '07:00 - 17:00 WIB',
    pds_active BOOLEAN NOT NULL DEFAULT TRUE,
    nama_jalan TEXT NOT NULL,
    kecamatan TEXT NOT NULL,
    kelurahan TEXT NOT NULL,
    kode_pos TEXT NOT NULL,
    provinsi TEXT NOT NULL DEFAULT 'JAWA BARAT',
    alamat_lengkap TEXT NOT NULL,
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    status TEXT NOT NULL DEFAULT 'Valid' CHECK (status IN ('Baru', 'Valid', 'Perlu Review')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mitra_user_id ON public.mitra(user_id);
CREATE INDEX IF NOT EXISTS idx_mitra_kota_kab ON public.mitra(kota_kab);

-- 5. OUTLETS TABLE (Pangkalan Resmi - Relasi 1:N ke Regional Agent mitra_id)
CREATE TABLE IF NOT EXISTS public.outlet (
    outlet_id BIGSERIAL PRIMARY KEY,
    user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    mitra_id BIGINT NOT NULL REFERENCES public.mitra(mitra_id) ON DELETE RESTRICT,
    tipe_outlet TEXT NOT NULL DEFAULT 'Reguler' CHECK (tipe_outlet IN ('Reguler', 'Modern Outlet')),
    id_registrasi TEXT NOT NULL,
    nama_outlet TEXT NOT NULL,
    email_outlet TEXT NOT NULL,
    no_hp_outlet TEXT NOT NULL,
    nama_penanggungjawab TEXT NOT NULL,
    jam_buka TEXT NOT NULL DEFAULT '07:00',
    jam_tutup TEXT NOT NULL DEFAULT '20:00',
    is_open_now BOOLEAN NOT NULL DEFAULT TRUE,
    pds_active BOOLEAN NOT NULL DEFAULT TRUE,
    stock_status TEXT NOT NULL DEFAULT 'Tersedia' CHECK (stock_status IN ('Tersedia', 'Menipis', 'Habis')),
    last_stock_update TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    nama_jalan TEXT NOT NULL,
    kecamatan TEXT NOT NULL,
    kelurahan TEXT NOT NULL,
    kota_kabupaten TEXT NOT NULL,
    kode_pos TEXT NOT NULL,
    provinsi TEXT NOT NULL DEFAULT 'JAWA BARAT',
    alamat_lengkap TEXT NOT NULL,
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    status_outlet TEXT NOT NULL DEFAULT 'Pending_Approval' CHECK (status_outlet IN ('Pending_Approval', 'Aktif', 'Ditolak', 'Tidak Aktif')),
    catatan_verifikasi TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_outlet_mitra_id ON public.outlet(mitra_id);
CREATE INDEX IF NOT EXISTS idx_outlet_user_id ON public.outlet(user_id);
CREATE INDEX IF NOT EXISTS idx_outlet_status ON public.outlet(status_outlet);
CREATE INDEX IF NOT EXISTS idx_outlet_kota ON public.outlet(kota_kabupaten);

-- 6. MULTI-TIER INVENTORY BALANCES (Stok Gudang Agent & Stok Pangkalan Outlet)
CREATE TABLE IF NOT EXISTS public.inventory_balances (
    id BIGSERIAL PRIMARY KEY,
    owner_type TEXT NOT NULL CHECK (owner_type IN ('Agent', 'Outlet')),
    owner_id BIGINT NOT NULL,
    product_id INT NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
    stock_ready INT NOT NULL DEFAULT 0 CHECK (stock_ready >= 0),
    stock_empty INT NOT NULL DEFAULT 0 CHECK (stock_empty >= 0),
    stock_quarantined INT NOT NULL DEFAULT 0 CHECK (stock_quarantined >= 0),
    kapasitas_target INT NOT NULL DEFAULT 50,
    last_updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(owner_type, owner_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_inventory_owner ON public.inventory_balances(owner_type, owner_id);

-- 7. TWO-WAY HIERARCHICAL TICKETS (Outlet <-> Agent & Agent <-> Pertamina)
CREATE TABLE IF NOT EXISTS public.tickets (
    id BIGSERIAL PRIMARY KEY,
    nomor_tiket TEXT UNIQUE NOT NULL,
    sender_role TEXT NOT NULL CHECK (sender_role IN ('Outlet', 'Agent')),
    sender_id BIGINT NOT NULL,
    sender_name TEXT NOT NULL,
    sender_kecamatan TEXT,
    recipient_role TEXT NOT NULL CHECK (recipient_role IN ('Agent', 'Pertamina')),
    recipient_id BIGINT,
    recipient_name TEXT NOT NULL,
    kategori ticket_category_type NOT NULL,
    priority ticket_priority_type NOT NULL DEFAULT 'Normal',
    status ticket_status_type NOT NULL DEFAULT 'Diajukan',
    judul TEXT NOT NULL,
    catatan_pengirim TEXT,
    catatan_tanggapan TEXT,
    sppbe_titik_serah TEXT,
    armada_pengangkut TEXT,
    jadwal_dropping TIMESTAMPTZ,
    inventory_applied BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tickets_sender ON public.tickets(sender_role, sender_id);
CREATE INDEX IF NOT EXISTS idx_tickets_recipient ON public.tickets(recipient_role, recipient_id);
CREATE INDEX IF NOT EXISTS idx_tickets_status ON public.tickets(status);

-- 8. TICKET ITEMS DETAIL
CREATE TABLE IF NOT EXISTS public.ticket_items (
    id BIGSERIAL PRIMARY KEY,
    ticket_id BIGINT NOT NULL REFERENCES public.tickets(id) ON DELETE CASCADE,
    product_id INT NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
    kode_sku TEXT,
    nama_produk TEXT NOT NULL,
    jumlah_diminta INT NOT NULL CHECK (jumlah_diminta > 0),
    jumlah_disetujui INT NOT NULL DEFAULT 0 CHECK (jumlah_disetujui >= 0)
);

CREATE INDEX IF NOT EXISTS idx_ticket_items_ticket ON public.ticket_items(ticket_id);

-- 9. CONSUMER ORDERS LOG TABLE (Homepage WhatsApp / PDS Order Tracking)
CREATE TABLE IF NOT EXISTS public.consumer_orders (
    id BIGSERIAL PRIMARY KEY,
    outlet_id BIGINT NOT NULL REFERENCES public.outlet(outlet_id) ON DELETE CASCADE,
    nama_outlet TEXT NOT NULL,
    product_id INT REFERENCES public.products(id) ON DELETE SET NULL,
    nama_produk TEXT NOT NULL,
    jumlah INT NOT NULL DEFAULT 1,
    metode_pengiriman TEXT NOT NULL DEFAULT 'Antar_Kurir_Pangkalan',
    catatan_lokasi TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_consumer_orders_outlet ON public.consumer_orders(outlet_id);

-- 10. MITRA DRAFTS TABLE
CREATE TABLE IF NOT EXISTS public.mitra_drafts (
    user_id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
    draft_json JSONB NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. AUTH TRIGGER: AUTO-CREATE PUBLIC.USERS ON SIGNUP / GOOGLE OAUTH
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER AS $$
DECLARE
    v_role TEXT;
    v_name TEXT;
    v_phone TEXT;
BEGIN
    v_role := COALESCE(NEW.raw_user_meta_data->>'role', 'Konsumen');
    IF v_role NOT IN ('Konsumen', 'Outlet', 'Agent', 'Pertamina', 'Admin', 'Mitra') THEN
        v_role := 'Konsumen';
    END IF;

    v_name := COALESCE(
        NEW.raw_user_meta_data->>'nama_lengkap',
        NEW.raw_user_meta_data->>'full_name',
        NEW.raw_user_meta_data->>'name',
        split_part(NEW.email, '@', 1)
    );

    v_phone := NEW.raw_user_meta_data->>'no_telepon';

    INSERT INTO public.users (id, email, no_telepon, nama_lengkap, role, is_active)
    VALUES (NEW.id, NEW.email, v_phone, v_name, v_role, TRUE)
    ON CONFLICT (id) DO UPDATE
    SET email = EXCLUDED.email,
        nama_lengkap = COALESCE(public.users.nama_lengkap, EXCLUDED.nama_lengkap);

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

-- 12. HELPER FUNCTIONS FOR RLS & WORKFLOWS
CREATE OR REPLACE FUNCTION public.is_pertamina(check_user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.users
        WHERE id = check_user_id AND role IN ('Pertamina', 'Admin') AND is_active = TRUE
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.current_agent_mitra_id(check_user_id UUID)
RETURNS BIGINT AS $$
    SELECT mitra_id FROM public.mitra WHERE user_id = check_user_id LIMIT 1;
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.current_outlet_id(check_user_id UUID)
RETURNS BIGINT AS $$
    SELECT outlet_id FROM public.outlet WHERE user_id = check_user_id LIMIT 1;
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- 13. ENABLE ROW LEVEL SECURITY
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mitra ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.outlet ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_balances ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ticket_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consumer_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mitra_drafts ENABLE ROW LEVEL SECURITY;

-- 14. RLS POLICIES (Permissive for authenticated roles & public read for Explorer)
DO $$ BEGIN
    -- Drop existing policies if re-running
    DROP POLICY IF EXISTS "Public read users" ON public.users;
    DROP POLICY IF EXISTS "Users self write" ON public.users;
    DROP POLICY IF EXISTS "Public read products" ON public.products;
    DROP POLICY IF EXISTS "Pertamina write products" ON public.products;
    DROP POLICY IF EXISTS "Public read mitra" ON public.mitra;
    DROP POLICY IF EXISTS "Auth write mitra" ON public.mitra;
    DROP POLICY IF EXISTS "Public read outlet" ON public.outlet;
    DROP POLICY IF EXISTS "Auth insert outlet" ON public.outlet;
    DROP POLICY IF EXISTS "Auth update outlet" ON public.outlet;
    DROP POLICY IF EXISTS "Public read inventory" ON public.inventory_balances;
    DROP POLICY IF EXISTS "Auth write inventory" ON public.inventory_balances;
    DROP POLICY IF EXISTS "Public read tickets" ON public.tickets;
    DROP POLICY IF EXISTS "Auth write tickets" ON public.tickets;
    DROP POLICY IF EXISTS "Public read ticket_items" ON public.ticket_items;
    DROP POLICY IF EXISTS "Auth write ticket_items" ON public.ticket_items;
    DROP POLICY IF EXISTS "Public access consumer_orders" ON public.consumer_orders;
    DROP POLICY IF EXISTS "Auth access drafts" ON public.mitra_drafts;
END $$;

CREATE POLICY "Public read users" ON public.users FOR SELECT USING (TRUE);
CREATE POLICY "Users self write" ON public.users FOR ALL USING (TRUE) WITH CHECK (TRUE);

CREATE POLICY "Public read products" ON public.products FOR SELECT USING (TRUE);
CREATE POLICY "Pertamina write products" ON public.products FOR ALL USING (TRUE) WITH CHECK (TRUE);

CREATE POLICY "Public read mitra" ON public.mitra FOR SELECT USING (TRUE);
CREATE POLICY "Auth write mitra" ON public.mitra FOR ALL USING (TRUE) WITH CHECK (TRUE);

CREATE POLICY "Public read outlet" ON public.outlet FOR SELECT USING (TRUE);
CREATE POLICY "Auth insert outlet" ON public.outlet FOR INSERT WITH CHECK (TRUE);
CREATE POLICY "Auth update outlet" ON public.outlet FOR UPDATE USING (TRUE) WITH CHECK (TRUE);

CREATE POLICY "Public read inventory" ON public.inventory_balances FOR SELECT USING (TRUE);
CREATE POLICY "Auth write inventory" ON public.inventory_balances FOR ALL USING (TRUE) WITH CHECK (TRUE);

CREATE POLICY "Public read tickets" ON public.tickets FOR SELECT USING (TRUE);
CREATE POLICY "Auth write tickets" ON public.tickets FOR ALL USING (TRUE) WITH CHECK (TRUE);

CREATE POLICY "Public read ticket_items" ON public.ticket_items FOR SELECT USING (TRUE);
CREATE POLICY "Auth write ticket_items" ON public.ticket_items FOR ALL USING (TRUE) WITH CHECK (TRUE);

CREATE POLICY "Public access consumer_orders" ON public.consumer_orders FOR ALL USING (TRUE) WITH CHECK (TRUE);
CREATE POLICY "Auth access drafts" ON public.mitra_drafts FOR ALL USING (TRUE) WITH CHECK (TRUE);

-- 15. SYSTEM NOTIFICATIONS (Terkait ke public.users)
CREATE TABLE IF NOT EXISTS public.notifications (
    notification_id TEXT PRIMARY KEY,
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    recipient_role TEXT NOT NULL CHECK (recipient_role IN ('Pertamina', 'Agent', 'Outlet', 'Konsumen', 'All')),
    recipient_id TEXT,
    sender_name TEXT NOT NULL,
    sender_role TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('Penjualan', 'Stok & Distribusi', 'Jaringan & Outlet', 'Akun & Sistem')),
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    detail_metadata JSONB DEFAULT '{}'::jsonb,
    action_nav TEXT,
    action_label TEXT,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_recipient_role ON public.notifications(recipient_role);
CREATE INDEX IF NOT EXISTS idx_notifications_recipient_id ON public.notifications(recipient_id);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON public.notifications(created_at DESC);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read notifications" ON public.notifications FOR SELECT USING (TRUE);
CREATE POLICY "Public write notifications" ON public.notifications FOR ALL USING (TRUE) WITH CHECK (TRUE);

-- 16. CONSUMER LOCATIONS (Alamat Pengantaran Konsumen)
CREATE TABLE IF NOT EXISTS public.consumer_locations (
    location_id TEXT PRIMARY KEY,
    consumer_id TEXT NOT NULL,
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    label TEXT NOT NULL,
    address TEXT NOT NULL,
    kecamatan TEXT DEFAULT 'Coblong',
    kota_kabupaten TEXT DEFAULT 'Kota Bandung',
    latitude NUMERIC(10, 6) DEFAULT -6.885200,
    longitude NUMERIC(10, 6) DEFAULT 107.613500,
    is_primary BOOLEAN DEFAULT FALSE,
    recipient_name TEXT,
    phone TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_consumer_locations_consumer_id ON public.consumer_locations(consumer_id);
CREATE INDEX IF NOT EXISTS idx_consumer_locations_user_id ON public.consumer_locations(user_id);
CREATE INDEX IF NOT EXISTS idx_consumer_locations_is_primary ON public.consumer_locations(is_primary);

ALTER TABLE public.consumer_locations ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
    DROP POLICY IF EXISTS "Public read consumer_locations" ON public.consumer_locations;
    DROP POLICY IF EXISTS "Public write consumer_locations" ON public.consumer_locations;
END $$;

CREATE POLICY "Public read consumer_locations" ON public.consumer_locations FOR SELECT USING (TRUE);
CREATE POLICY "Public write consumer_locations" ON public.consumer_locations FOR ALL USING (TRUE) WITH CHECK (TRUE);


