-- Migration: Set default role for new Google/OAuth users to 'Konsumen' instead of 'Outlet'
-- Prevent new unregistered users from mistakenly accessing existing outlets

CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER AS $$
DECLARE
    v_role TEXT;
    v_name TEXT;
    v_phone TEXT;
BEGIN
    -- Jika role tidak didefinisikan (seperti login Google umum), default ke 'Konsumen'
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
