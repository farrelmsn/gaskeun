-- ============================================================================
-- MIGRATION: 20261112_create_notifications_table.sql
-- Create real notifications table related to public.users
-- ============================================================================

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

-- Performance indexes for querying user notifications across devices
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_recipient_role ON public.notifications(recipient_role);
CREATE INDEX IF NOT EXISTS idx_notifications_recipient_id ON public.notifications(recipient_id);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON public.notifications(created_at DESC);

-- Enable Row Level Security (RLS)
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
    DROP POLICY IF EXISTS "Public read notifications" ON public.notifications;
    DROP POLICY IF EXISTS "Public write notifications" ON public.notifications;
END $$;

CREATE POLICY "Public read notifications" ON public.notifications FOR SELECT USING (TRUE);
CREATE POLICY "Public write notifications" ON public.notifications FOR ALL USING (TRUE) WITH CHECK (TRUE);
