-- ==============================================================================
-- DALVA MITRA GAS NON-SUBSIDI - TABEL BIODATA PEJABAT PENGAWAS PERTAMINA
-- Migration: 20261114_create_pertamina_profiles_table.sql
-- 
-- 1. Membuat tabel public.pertamina_profiles (Biodata Lengkap Pejabat Pertamina)
-- 2. Memperluas tabel public.users dengan kolom jabatan, unit_kerja, nip_pegawai
-- 3. Mengaktifkan Row Level Security (RLS) & Realtime Synchronization
-- ==============================================================================

-- 1. TABEL UTAMA: BIODATA & PROFIL RESMI PENGAWAS PERTAMINA
CREATE TABLE IF NOT EXISTS public.pertamina_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
    nama_pejabat TEXT NOT NULL,
    nip_pegawai TEXT DEFAULT '',
    email_dinas TEXT DEFAULT '',
    no_telepon TEXT DEFAULT '',
    jabatan_struktural TEXT DEFAULT '',
    unit_kerja TEXT DEFAULT '',
    alamat_kantor TEXT DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indeks performa pencarian user_id & email
CREATE INDEX IF NOT EXISTS idx_pertamina_profiles_user_id ON public.pertamina_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_pertamina_profiles_email ON public.pertamina_profiles(email_dinas);

-- 2. DUKUNGAN KOLOM CADANGAN PADA TABEL PUBLIC.USERS (Backward Compatibility)
ALTER TABLE public.users 
ADD COLUMN IF NOT EXISTS nip_pegawai TEXT DEFAULT NULL,
ADD COLUMN IF NOT EXISTS jabatan TEXT DEFAULT NULL,
ADD COLUMN IF NOT EXISTS unit_kerja TEXT DEFAULT NULL,
ADD COLUMN IF NOT EXISTS alamat_kantor TEXT DEFAULT NULL;

-- 3. ENABLE ROW LEVEL SECURITY (RLS)
ALTER TABLE public.pertamina_profiles ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
    DROP POLICY IF EXISTS "Public read pertamina_profiles" ON public.pertamina_profiles;
    DROP POLICY IF EXISTS "Public write pertamina_profiles" ON public.pertamina_profiles;
    DROP POLICY IF EXISTS "Public update pertamina_profiles" ON public.pertamina_profiles;
    DROP POLICY IF EXISTS "Public delete pertamina_profiles" ON public.pertamina_profiles;
    
    CREATE POLICY "Public read pertamina_profiles" ON public.pertamina_profiles FOR SELECT USING (true);
    CREATE POLICY "Public write pertamina_profiles" ON public.pertamina_profiles FOR INSERT WITH CHECK (true);
    CREATE POLICY "Public update pertamina_profiles" ON public.pertamina_profiles FOR UPDATE USING (true);
    CREATE POLICY "Public delete pertamina_profiles" ON public.pertamina_profiles FOR DELETE USING (true);
END $$;

-- 4. OTOMATIS SEED DATA AWAL DARI USER PERTAMINA YANG SUDAH TERDAFTAR
INSERT INTO public.pertamina_profiles (user_id, nama_pejabat, email_dinas, no_telepon)
SELECT 
    id AS user_id, 
    COALESCE(nama_lengkap, 'Pejabat Pengawas Pertamina') AS nama_pejabat, 
    email AS email_dinas, 
    COALESCE(no_telepon, '') AS no_telepon
FROM public.users
WHERE role IN ('Pertamina', 'Admin')
ON CONFLICT (user_id) DO NOTHING;

-- 5. REPLICA IDENTITY FULL UNTUK SUPABASE REALTIME SYNC
ALTER TABLE public.pertamina_profiles REPLICA IDENTITY FULL;
