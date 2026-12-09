-- ==============================================================================
-- DALVA MITRA GAS NON-SUBSIDI - SURAT JALAN & DELIVERY ORDER SCHEMA
-- Arsitektur Relasional Master-Detail (1-to-Many):
-- 1 Surat Jalan Pengiriman mencakup N Rincian Varian Produk Tabung Gas
-- ==============================================================================

-- 1. TABEL MASTER HEADER: SURAT JALAN (PENGIRIMAN DARI AGEN KE PANGKALAN)
CREATE TABLE IF NOT EXISTS public.surat_jalan (
    id TEXT PRIMARY KEY,                                      -- Format: SJ-YYYYMMDD-XXXX (e.g. SJ-20261113-0492)
    nomor_surat_jalan TEXT NOT NULL UNIQUE,                   -- Sama dengan ID atau nomor cetak resmi
    tanggal_pengiriman TIMESTAMPTZ NOT NULL DEFAULT NOW(),    -- Waktu pengiriman armada
    agent_id BIGINT NOT NULL REFERENCES public.mitra(mitra_id) ON DELETE CASCADE,
    agent_name TEXT NOT NULL,
    outlet_id BIGINT NOT NULL REFERENCES public.outlet(outlet_id) ON DELETE CASCADE,
    outlet_name TEXT NOT NULL,
    total_tabung INT NOT NULL CHECK (total_tabung > 0),       -- Akumulasi seluruh tabung dalam 1 armada
    status TEXT NOT NULL DEFAULT 'Selesai' CHECK (status IN ('Diajukan', 'Dalam_Pengiriman', 'Selesai', 'Dibatalkan')),
    armada TEXT DEFAULT '-',                                  -- e.g. "Truk Colt Diesel D 8492 AB"
    driver TEXT DEFAULT '-',                                  -- e.g. "Rahmat Hidayat"
    catatan TEXT,                                             -- Catatan operasional
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indeks performa pencarian surat jalan
CREATE INDEX IF NOT EXISTS idx_surat_jalan_agent ON public.surat_jalan(agent_id);
CREATE INDEX IF NOT EXISTS idx_surat_jalan_outlet ON public.surat_jalan(outlet_id);
CREATE INDEX IF NOT EXISTS idx_surat_jalan_date ON public.surat_jalan(tanggal_pengiriman DESC);
CREATE INDEX IF NOT EXISTS idx_surat_jalan_nomor ON public.surat_jalan(nomor_surat_jalan);

-- Enable Row Level Security (RLS)
ALTER TABLE public.surat_jalan ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read surat_jalan" ON public.surat_jalan;
CREATE POLICY "Public read surat_jalan" ON public.surat_jalan FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public write surat_jalan" ON public.surat_jalan;
CREATE POLICY "Public write surat_jalan" ON public.surat_jalan FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Public update surat_jalan" ON public.surat_jalan;
CREATE POLICY "Public update surat_jalan" ON public.surat_jalan FOR UPDATE USING (true);

DROP POLICY IF EXISTS "Public delete surat_jalan" ON public.surat_jalan;
CREATE POLICY "Public delete surat_jalan" ON public.surat_jalan FOR DELETE USING (true);


-- 2. TABEL DETAIL: ITEM VARIAN PRODUK DI DALAM SURAT JALAN
CREATE TABLE IF NOT EXISTS public.surat_jalan_items (
    id BIGSERIAL PRIMARY KEY,
    surat_jalan_id TEXT NOT NULL REFERENCES public.surat_jalan(id) ON DELETE CASCADE,
    product_id INT NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
    kode_sku TEXT NOT NULL,
    nama_produk TEXT NOT NULL,
    jumlah INT NOT NULL CHECK (jumlah > 0),
    satuan TEXT NOT NULL DEFAULT 'Tabung',
    kondisi TEXT NOT NULL DEFAULT 'Ready' CHECK (kondisi IN ('Ready', 'Empty', 'Quarantine')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indeks performa detail item
CREATE INDEX IF NOT EXISTS idx_surat_jalan_items_sj ON public.surat_jalan_items(surat_jalan_id);
CREATE INDEX IF NOT EXISTS idx_surat_jalan_items_product ON public.surat_jalan_items(product_id);

-- Enable Row Level Security (RLS)
ALTER TABLE public.surat_jalan_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read surat_jalan_items" ON public.surat_jalan_items;
CREATE POLICY "Public read surat_jalan_items" ON public.surat_jalan_items FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public write surat_jalan_items" ON public.surat_jalan_items;
CREATE POLICY "Public write surat_jalan_items" ON public.surat_jalan_items FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Public update surat_jalan_items" ON public.surat_jalan_items;
CREATE POLICY "Public update surat_jalan_items" ON public.surat_jalan_items FOR UPDATE USING (true);

DROP POLICY IF EXISTS "Public delete surat_jalan_items" ON public.surat_jalan_items;
CREATE POLICY "Public delete surat_jalan_items" ON public.surat_jalan_items FOR DELETE USING (true);


-- 3. PUBLIKASI REALTIME REPLICATION (Agar Realtime Sync Aktif)
ALTER TABLE public.surat_jalan REPLICA IDENTITY FULL;
ALTER TABLE public.surat_jalan_items REPLICA IDENTITY FULL;
