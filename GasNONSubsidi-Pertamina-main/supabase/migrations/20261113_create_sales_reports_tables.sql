-- ============================================================================
-- MIGRATION: 20261113_create_sales_reports_tables.sql
-- Real-Time Database Tables for Outlet Sales Records & Agent Sales Submissions
-- Eliminates LocalStorage dependency permanently: 100% Single Source of Truth
-- ============================================================================

-- 1. TABLE: OUTLET SALES RECORDS (Catatan Penjualan Retail / Import Excel Pangkalan)
CREATE TABLE IF NOT EXISTS public.outlet_sales_records (
    id TEXT PRIMARY KEY,
    outlet_id BIGINT NOT NULL REFERENCES public.outlet(outlet_id) ON DELETE CASCADE,
    mitra_id BIGINT REFERENCES public.mitra(mitra_id) ON DELETE SET NULL,
    tanggal DATE NOT NULL,
    nama_pelanggan TEXT NOT NULL DEFAULT 'Warga Sekitar / Pembeli Toko Fisik',
    product_id INT REFERENCES public.products(id) ON DELETE SET NULL,
    nama_produk TEXT NOT NULL,
    jumlah INT NOT NULL CHECK (jumlah > 0),
    harga_jual NUMERIC(12, 2) NOT NULL DEFAULT 0,
    total_harga NUMERIC(14, 2) NOT NULL DEFAULT 0,
    keterangan TEXT,
    source_file TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for performance filtering
CREATE INDEX IF NOT EXISTS idx_sales_records_outlet ON public.outlet_sales_records(outlet_id);
CREATE INDEX IF NOT EXISTS idx_sales_records_mitra ON public.outlet_sales_records(mitra_id);
CREATE INDEX IF NOT EXISTS idx_sales_records_tanggal ON public.outlet_sales_records(tanggal DESC);
CREATE INDEX IF NOT EXISTS idx_sales_records_product ON public.outlet_sales_records(product_id);

-- 2. TABLE: AGENT SALES SUBMISSIONS (Pelaporan Rekapitulasi Wilayah Agen ke Pertamina)
CREATE TABLE IF NOT EXISTS public.agent_sales_submissions (
    submission_id TEXT PRIMARY KEY,
    agent_id BIGINT NOT NULL REFERENCES public.mitra(mitra_id) ON DELETE CASCADE,
    agent_name TEXT NOT NULL,
    kota_kab TEXT NOT NULL,
    period_label TEXT NOT NULL,
    start_date DATE,
    end_date DATE,
    total_outlets_reporting INT NOT NULL DEFAULT 0,
    total_transactions INT NOT NULL DEFAULT 0,
    total_tubes_sold INT NOT NULL DEFAULT 0,
    total_sales_rp NUMERIC(16, 2) NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'Terkirim ke Pertamina',
    catatan TEXT,
    submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for agent submission queries
CREATE INDEX IF NOT EXISTS idx_sales_submissions_agent ON public.agent_sales_submissions(agent_id);
CREATE INDEX IF NOT EXISTS idx_sales_submissions_period ON public.agent_sales_submissions(period_label);
CREATE INDEX IF NOT EXISTS idx_sales_submissions_date ON public.agent_sales_submissions(submitted_at DESC);

-- 3. ROW LEVEL SECURITY (RLS) POLICIES
ALTER TABLE public.outlet_sales_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_sales_submissions ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
    DROP POLICY IF EXISTS "Public read outlet_sales_records" ON public.outlet_sales_records;
    DROP POLICY IF EXISTS "Public write outlet_sales_records" ON public.outlet_sales_records;
    DROP POLICY IF EXISTS "Public read agent_sales_submissions" ON public.agent_sales_submissions;
    DROP POLICY IF EXISTS "Public write agent_sales_submissions" ON public.agent_sales_submissions;
EXCEPTION
    WHEN undefined_object THEN null;
END $$;

CREATE POLICY "Public read outlet_sales_records" ON public.outlet_sales_records FOR SELECT USING (TRUE);
CREATE POLICY "Public write outlet_sales_records" ON public.outlet_sales_records FOR ALL USING (TRUE) WITH CHECK (TRUE);

CREATE POLICY "Public read agent_sales_submissions" ON public.agent_sales_submissions FOR SELECT USING (TRUE);
CREATE POLICY "Public write agent_sales_submissions" ON public.agent_sales_submissions FOR ALL USING (TRUE) WITH CHECK (TRUE);

-- 4. ENABLE REALTIME BROADCAST
DO $$ BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.outlet_sales_records;
    ALTER PUBLICATION supabase_realtime ADD TABLE public.agent_sales_submissions;
EXCEPTION
    WHEN duplicate_object THEN null;
    WHEN undefined_object THEN null;
END $$;
