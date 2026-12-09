-- ============================================================================
-- MIGRATION: 20261113_create_consumer_locations_table.sql
-- Dedicated real-time table for Consumer Delivery Locations (Alamat Konsumen)
-- ============================================================================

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

-- Performance & Lookup Indexes
CREATE INDEX IF NOT EXISTS idx_consumer_locations_consumer_id ON public.consumer_locations(consumer_id);
CREATE INDEX IF NOT EXISTS idx_consumer_locations_user_id ON public.consumer_locations(user_id);
CREATE INDEX IF NOT EXISTS idx_consumer_locations_is_primary ON public.consumer_locations(is_primary);

-- Enable Row Level Security (RLS)
ALTER TABLE public.consumer_locations ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
    DROP POLICY IF EXISTS "Public read consumer_locations" ON public.consumer_locations;
    DROP POLICY IF EXISTS "Public write consumer_locations" ON public.consumer_locations;
END $$;

CREATE POLICY "Public read consumer_locations" ON public.consumer_locations FOR SELECT USING (TRUE);
CREATE POLICY "Public write consumer_locations" ON public.consumer_locations FOR ALL USING (TRUE) WITH CHECK (TRUE);
