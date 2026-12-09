-- ============================================================================
-- MIGRATION: 20261113_complete_schema_and_missing_tables.sql
-- Comprehensive Database Schema Expansion for Dalva Smart Distribution (NPSO Pertamina)
-- 
-- 1. Creates public.stock_transfers table (Surat Jalan & Drop Pasokan Agen -> Pangkalan)
-- 2. Adds missing business columns to public.outlet (Bank accounts & Flat Ongkir)
-- 3. Adds missing business column to public.inventory_balances (harga_jual)
-- 4. Expands public.consumer_orders with dedicated relational columns
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. TABLE: STOCK TRANSFERS (Surat Jalan Distribusi Agen -> Outlet)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.stock_transfers (
    transfer_id TEXT PRIMARY KEY,
    surat_jalan TEXT NOT NULL,
    agent_id BIGINT NOT NULL REFERENCES public.mitra(mitra_id) ON DELETE CASCADE,
    agent_name TEXT NOT NULL,
    outlet_id BIGINT NOT NULL REFERENCES public.outlet(outlet_id) ON DELETE CASCADE,
    outlet_name TEXT NOT NULL,
    product_id INT NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
    product_name TEXT NOT NULL,
    quantity INT NOT NULL CHECK (quantity > 0),
    stock_condition TEXT NOT NULL DEFAULT 'Ready' CHECK (stock_condition IN ('Ready', 'Empty', 'Quarantine')),
    transfer_status TEXT NOT NULL DEFAULT 'Selesai' CHECK (transfer_status IN ('Diajukan', 'Dalam_Pengiriman', 'Selesai', 'Dibatalkan')),
    catatan TEXT,
    transfer_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_stock_transfers_agent ON public.stock_transfers(agent_id);
CREATE INDEX IF NOT EXISTS idx_stock_transfers_outlet ON public.stock_transfers(outlet_id);
CREATE INDEX IF NOT EXISTS idx_stock_transfers_date ON public.stock_transfers(transfer_date DESC);
CREATE INDEX IF NOT EXISTS idx_stock_transfers_sj ON public.stock_transfers(surat_jalan);

ALTER TABLE public.stock_transfers ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
    DROP POLICY IF EXISTS "Public read stock_transfers" ON public.stock_transfers;
    DROP POLICY IF EXISTS "Public write stock_transfers" ON public.stock_transfers;
    DROP POLICY IF EXISTS "Public update stock_transfers" ON public.stock_transfers;
    DROP POLICY IF EXISTS "Public delete stock_transfers" ON public.stock_transfers;
    
    CREATE POLICY "Public read stock_transfers" ON public.stock_transfers FOR SELECT USING (true);
    CREATE POLICY "Public write stock_transfers" ON public.stock_transfers FOR INSERT WITH CHECK (true);
    CREATE POLICY "Public update stock_transfers" ON public.stock_transfers FOR UPDATE USING (true);
    CREATE POLICY "Public delete stock_transfers" ON public.stock_transfers FOR DELETE USING (true);
END $$;

-- ----------------------------------------------------------------------------
-- 2. ALTER TABLE: INVENTORY BALANCES (Harga Jual Kustom Pangkalan)
-- ----------------------------------------------------------------------------
ALTER TABLE public.inventory_balances 
ADD COLUMN IF NOT EXISTS harga_jual NUMERIC(12, 2) DEFAULT NULL;

-- ----------------------------------------------------------------------------
-- 3. ALTER TABLE: OUTLET (Rekening Bank & Tarif Ongkos Kirim per Varian)
-- ----------------------------------------------------------------------------
ALTER TABLE public.outlet 
ADD COLUMN IF NOT EXISTS nama_bank TEXT DEFAULT NULL,
ADD COLUMN IF NOT EXISTS nomor_rekening TEXT DEFAULT NULL,
ADD COLUMN IF NOT EXISTS atas_nama_rekening TEXT DEFAULT NULL,
ADD COLUMN IF NOT EXISTS ongkir_55 NUMERIC(10, 2) DEFAULT 5000,
ADD COLUMN IF NOT EXISTS ongkir_12 NUMERIC(10, 2) DEFAULT 10000;

-- ----------------------------------------------------------------------------
-- 4. ALTER TABLE: CONSUMER ORDERS (Kolom Relasional Status, Alamat & Pembayaran)
-- ----------------------------------------------------------------------------
ALTER TABLE public.consumer_orders 
ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'Inquiry',
ADD COLUMN IF NOT EXISTS nama_konsumen TEXT DEFAULT NULL,
ADD COLUMN IF NOT EXISTS no_telepon_konsumen TEXT DEFAULT NULL,
ADD COLUMN IF NOT EXISTS alamat_pengiriman TEXT DEFAULT NULL,
ADD COLUMN IF NOT EXISTS kecamatan TEXT DEFAULT NULL,
ADD COLUMN IF NOT EXISTS kota_kabupaten TEXT DEFAULT NULL,
ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION DEFAULT NULL,
ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION DEFAULT NULL,
ADD COLUMN IF NOT EXISTS metode_pembayaran TEXT DEFAULT 'COD',
ADD COLUMN IF NOT EXISTS total_harga NUMERIC(12, 2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS ongkir NUMERIC(10, 2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS bukti_transfer_url TEXT DEFAULT NULL,
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_consumer_orders_status ON public.consumer_orders(status);
CREATE INDEX IF NOT EXISTS idx_consumer_orders_created ON public.consumer_orders(created_at DESC);

-- ----------------------------------------------------------------------------
-- 5. REPLICA IDENTITY FOR REALTIME CHANNELS
-- ----------------------------------------------------------------------------
ALTER TABLE public.stock_transfers REPLICA IDENTITY FULL;
ALTER TABLE public.inventory_balances REPLICA IDENTITY FULL;
ALTER TABLE public.outlet REPLICA IDENTITY FULL;
ALTER TABLE public.consumer_orders REPLICA IDENTITY FULL;
