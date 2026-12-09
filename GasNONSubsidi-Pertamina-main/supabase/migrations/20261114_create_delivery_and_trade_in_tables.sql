-- ============================================================================
-- MIGRATION: 20261114_create_delivery_and_trade_in_tables.sql
-- 1. Tabel outlet_delivery_settings: Pengaturan Ongkir Fleksibel & Radius Max 5KM per Outlet
-- 2. Tabel trade_in_pricing: Matriks Harga Opsi Penukaran Tabung, Trade-In & Tabung Perdana
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. TABEL: OUTLET DELIVERY SETTINGS
-- Biaya ongkir masuk ke kantong pribadi outlet dan TIDAK masuk ke laporan sales
-- Jarak pengantaran dibatasi maksimal 5.0 KM
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.outlet_delivery_settings (
    id BIGSERIAL PRIMARY KEY,
    outlet_id BIGINT NOT NULL UNIQUE REFERENCES public.outlet(outlet_id) ON DELETE CASCADE,
    is_pds_active BOOLEAN NOT NULL DEFAULT true,
    max_distance_km NUMERIC(4, 2) NOT NULL DEFAULT 5.00 CHECK (max_distance_km > 0 AND max_distance_km <= 5.00),
    base_fee_55 NUMERIC(10, 2) NOT NULL DEFAULT 5000.00 CHECK (base_fee_55 >= 0),
    base_fee_12 NUMERIC(10, 2) NOT NULL DEFAULT 10000.00 CHECK (base_fee_12 >= 0),
    cost_per_km NUMERIC(10, 2) NOT NULL DEFAULT 0.00 CHECK (cost_per_km >= 0),
    catatan_pengiriman TEXT DEFAULT 'Pengiriman resmi PDS langsung ke pintu rumah konsumen',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_outlet_delivery_settings_outlet ON public.outlet_delivery_settings(outlet_id);

ALTER TABLE public.outlet_delivery_settings ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
    DROP POLICY IF EXISTS "Public read outlet_delivery_settings" ON public.outlet_delivery_settings;
    DROP POLICY IF EXISTS "Public write outlet_delivery_settings" ON public.outlet_delivery_settings;
    DROP POLICY IF EXISTS "Public update outlet_delivery_settings" ON public.outlet_delivery_settings;
    DROP POLICY IF EXISTS "Public delete outlet_delivery_settings" ON public.outlet_delivery_settings;
EXCEPTION
    WHEN undefined_object THEN null;
END $$;

CREATE POLICY "Public read outlet_delivery_settings" ON public.outlet_delivery_settings FOR SELECT USING (true);
CREATE POLICY "Public write outlet_delivery_settings" ON public.outlet_delivery_settings FOR INSERT WITH CHECK (true);
CREATE POLICY "Public update outlet_delivery_settings" ON public.outlet_delivery_settings FOR UPDATE USING (true);
CREATE POLICY "Public delete outlet_delivery_settings" ON public.outlet_delivery_settings FOR DELETE USING (true);


-- ----------------------------------------------------------------------------
-- 2. TABEL: TRADE IN PRICING & CYLINDER EXCHANGE
-- Mengatur matriks harga per varian:
-- - REFILL: Isi ulang tukar tabung sejenis (Harga HET Gas)
-- - TRADE_IN: Tukar tabung 3kg subsidi ke Bright Gas (Promo Pertamina)
-- - NEW_CYLINDER: Beli Tabung Baru Perdana + Isi tanpa tukar (Harga Gas + Tabung Baja)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.trade_in_pricing (
    id BIGSERIAL PRIMARY KEY,
    outlet_id BIGINT REFERENCES public.outlet(outlet_id) ON DELETE CASCADE, -- NULL = Tarif Standar Nasional Pertamina
    product_id INT NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
    exchange_type TEXT NOT NULL CHECK (exchange_type IN ('REFILL', 'TRADE_IN', 'NEW_CYLINDER')),
    label TEXT NOT NULL,
    deskripsi_syarat TEXT NOT NULL,
    tabung_wajib_kembali TEXT NOT NULL,
    harga_gas NUMERIC(12, 2) NOT NULL CHECK (harga_gas >= 0),
    biaya_tabung NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (biaya_tabung >= 0),
    total_harga_satuan NUMERIC(12, 2) NOT NULL CHECK (total_harga_satuan >= 0),
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_trade_in_pricing_outlet ON public.trade_in_pricing(outlet_id);
CREATE INDEX IF NOT EXISTS idx_trade_in_pricing_product ON public.trade_in_pricing(product_id);
CREATE INDEX IF NOT EXISTS idx_trade_in_pricing_type ON public.trade_in_pricing(exchange_type);

ALTER TABLE public.trade_in_pricing ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
    DROP POLICY IF EXISTS "Public read trade_in_pricing" ON public.trade_in_pricing;
    DROP POLICY IF EXISTS "Public write trade_in_pricing" ON public.trade_in_pricing;
    DROP POLICY IF EXISTS "Public update trade_in_pricing" ON public.trade_in_pricing;
    DROP POLICY IF EXISTS "Public delete trade_in_pricing" ON public.trade_in_pricing;
EXCEPTION
    WHEN undefined_object THEN null;
END $$;

CREATE POLICY "Public read trade_in_pricing" ON public.trade_in_pricing FOR SELECT USING (true);
CREATE POLICY "Public write trade_in_pricing" ON public.trade_in_pricing FOR INSERT WITH CHECK (true);
CREATE POLICY "Public update trade_in_pricing" ON public.trade_in_pricing FOR UPDATE USING (true);
CREATE POLICY "Public delete trade_in_pricing" ON public.trade_in_pricing FOR DELETE USING (true);

-- ----------------------------------------------------------------------------
-- 3. SEED MASTER DATA TRADE-IN STANDAR PERTAMINA
-- ----------------------------------------------------------------------------
INSERT INTO public.trade_in_pricing (outlet_id, product_id, exchange_type, label, deskripsi_syarat, tabung_wajib_kembali, harga_gas, biaya_tabung, total_harga_satuan, is_active)
VALUES
    -- Bright Gas 5,5 kg (Product ID 1)
    (NULL, 1, 'REFILL', 'Isi Ulang (Refill) Tabung Sejenis', 'Siapkan 1 tabung kosong Bright Gas 5,5 Kg untuk diserahkan ke kurir.', '1 Tabung Kosong Bright Gas 5,5 Kg', 104000.00, 0.00, 104000.00, true),
    (NULL, 1, 'TRADE_IN', 'Program Trade-In Resmi (Tukar 2 Tabung Melon 3 Kg)', 'Tukar 2 tabung kosong LPG 3 Kg subsidi untuk beralih ke Bright Gas 5,5 Kg.', '2 Tabung Kosong LPG 3 Kg', 104000.00, 0.00, 104000.00, true),
    (NULL, 1, 'NEW_CYLINDER', 'Beli Tabung Baru Perdana + Isi (Tanpa Tukar)', 'Pembelian paket perdana tabung baja Bright Gas baru beserta isi bagi konsumen baru.', 'Tidak Perlu Tabung Kosong', 104000.00, 220000.00, 324000.00, true),

    -- Bright Gas 12 kg (Product ID 2)
    (NULL, 2, 'REFILL', 'Isi Ulang (Refill) Tabung Sejenis', 'Siapkan 1 tabung kosong Bright Gas 12 Kg sejenis untuk ditukar saat kurir tiba.', '1 Tabung Kosong Bright Gas 12 Kg', 218000.00, 0.00, 218000.00, true),
    (NULL, 2, 'TRADE_IN', 'Program Trade-In Resmi (Tukar 2 Tabung 3 Kg / 1 Tabung Biru 12 Kg)', 'Tukar 2 tabung kosong LPG 3 Kg subsidi atau 1 tabung Elpiji biru 12 Kg lama.', '2 Tabung 3 Kg / 1 Tabung 12 Kg Lama', 218000.00, 65000.00, 283000.00, true),
    (NULL, 2, 'NEW_CYLINDER', 'Beli Tabung Baru Perdana + Isi (Tanpa Tukar)', 'Pembelian paket perdana tabung baja Bright Gas 12 Kg baru beserta isi resmi.', 'Tidak Perlu Tabung Kosong', 218000.00, 340000.00, 558000.00, true)
ON CONFLICT DO NOTHING;

-- ----------------------------------------------------------------------------
-- 4. ENABLE REALTIME BROADCAST
-- ----------------------------------------------------------------------------
DO $$ BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.outlet_delivery_settings;
    ALTER PUBLICATION supabase_realtime ADD TABLE public.trade_in_pricing;
EXCEPTION
    WHEN duplicate_object THEN null;
    WHEN undefined_object THEN null;
END $$;
