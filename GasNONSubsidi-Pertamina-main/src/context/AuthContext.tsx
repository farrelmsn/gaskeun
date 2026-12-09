'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { UserProfile, UserRole } from '../types';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';

interface AuthContextType {
  user: UserProfile | null;
  loading: boolean;
  login: (identifier: string, password: string) => Promise<{ success: boolean; error?: string }>;
  loginAsDemoRole: (role: 'Konsumen' | 'Outlet' | 'Agent' | 'Pertamina') => Promise<boolean>;
  register: (
    email: string,
    phone: string,
    password: string,
    role: UserRole,
    namaLengkap?: string
  ) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  updatePassword: (newPassword: string) => Promise<{ success: boolean; error?: string }>;
  updateProfile: (updates: Partial<UserProfile>) => Promise<{ success: boolean; error?: string }>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const LOCAL_SESSION_KEY = 'dalva_v2_active_session';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const restoreSession = async () => {
    try {
      if (isSupabaseConfigured) {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (session?.user) {
          let profileData: any = null;
          const { data: profile } = await supabase
            .from('users')
            .select('*')
            .eq('id', session.user.id)
            .maybeSingle();

          if (profile) {
            profileData = profile;
          } else if (session.user.email) {
            const { data: profileByEmail } = await supabase
              .from('users')
              .select('*')
              .eq('email', session.user.email)
              .maybeSingle();
            profileData = profileByEmail;
          }

          if (profileData && profileData.is_active === false) {
            await supabase.auth.signOut();
            setUser(null);
            if (typeof window !== 'undefined') {
              localStorage.removeItem(LOCAL_SESSION_KEY);
            }
            setLoading(false);
            return;
          }

          const role = profileData?.role || session.user.user_metadata?.role || 'Konsumen';
          const finalUser: UserProfile = {
            id: session.user.id,
            email: session.user.email || '',
            nama_lengkap:
              profileData?.nama_lengkap ||
              session.user.user_metadata?.nama_lengkap ||
              session.user.user_metadata?.full_name ||
              session.user.email?.split('@')[0] ||
              'Pengguna',
            role: role,
            is_active: profileData ? (profileData.is_active ?? true) : true,
            ...profileData,
          };

          setUser(finalUser);
          if (typeof window !== 'undefined') {
            localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(finalUser));
          }
          setLoading(false);
          return;
        } else {
          setUser(null);
          if (typeof window !== 'undefined') {
            localStorage.removeItem(LOCAL_SESSION_KEY);
          }
          setLoading(false);
          return;
        }
      }
    } catch (err) {
      console.error('Session restore error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;

    // Tangkap redirect token/code OAuth yang tersasar ke rute selain /auth/callback (misal root /)
    if (typeof window !== "undefined") {
      const hash = window.location.hash || "";
      const search = window.location.search || "";
      const pathname = window.location.pathname || "/";
      if (
        (hash.includes("access_token=") || search.includes("code=")) &&
        pathname !== "/auth/callback"
      ) {
        window.location.replace(`/auth/callback${search}${hash}`);
        return;
      }
    }

    restoreSession();

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!isMounted) return;
      if (event === 'SIGNED_OUT') {
        setUser(null);
        if (typeof window !== 'undefined') {
          localStorage.removeItem(LOCAL_SESSION_KEY);
        }
      } else if (event === 'SIGNED_IN' && session?.user) {
        restoreSession();
      }
    });

    return () => {
      isMounted = false;
      authListener?.subscription.unsubscribe();
    };
  }, []);

  const login = async (identifier: string, password: string) => {
    try {
      if (isSupabaseConfigured) {
        const { error } = await supabase.auth.signInWithPassword({
          email: identifier,
          password: password,
        });
        if (error) {
          return { success: false, error: error.message };
        }
        await restoreSession();
        return { success: true };
      }
      return { success: false, error: 'Database Supabase belum terkonfigurasi.' };
    } catch (err: any) {
      return { success: false, error: err.message || 'Terjadi kesalahan sistem.' };
    }
  };

  const loginAsDemoRole = async (_role: 'Konsumen' | 'Outlet' | 'Agent' | 'Pertamina') => {
    return false;
  };

  const register = async (
    email: string,
    phone: string,
    password: string,
    role: UserRole,
    namaLengkap?: string
  ) => {
    try {
      if (isSupabaseConfigured) {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              role,
              nama_lengkap: namaLengkap || email.split('@')[0],
              no_telepon: phone,
            },
          },
        });
        if (error) {
          return { success: false, error: error.message };
        }
        return { success: true };
      }
      return { success: false, error: 'Database Supabase belum terkonfigurasi.' };
    } catch (err: any) {
      return { success: false, error: err.message || 'Pendaftaran gagal.' };
    }
  };

  const logout = async () => {
    try {
      if (isSupabaseConfigured) {
        await supabase.auth.signOut();
      }
    } catch (err) {
      console.warn('Logout signOut error:', err);
    } finally {
      setUser(null);
      if (typeof window !== 'undefined') {
        localStorage.removeItem(LOCAL_SESSION_KEY);
      }
    }
  };

  const updatePassword = async (newPassword: string) => {
    try {
      if (isSupabaseConfigured) {
        const { error } = await supabase.auth.updateUser({ password: newPassword });
        if (error) return { success: false, error: error.message };
        return { success: true };
      }
      return { success: false, error: 'Database Supabase belum terkonfigurasi.' };
    } catch (err: any) {
      return { success: false, error: err.message || 'Gagal mengubah password.' };
    }
  };

  const updateProfile = async (updates: Partial<UserProfile>) => {
    if (!user) return { success: false, error: 'User tidak terautentikasi.' };
    try {
      if (isSupabaseConfigured) {
        const { error } = await supabase
          .from('users')
          .update(updates)
          .eq('id', user.id);
        if (error) return { success: false, error: error.message };
        const updated = { ...user, ...updates };
        setUser(updated);
        if (typeof window !== 'undefined') {
          localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(updated));
        }
        return { success: true };
      }
      return { success: false, error: 'Database Supabase belum terkonfigurasi.' };
    } catch (err: any) {
      return {
        success: false,
        error: err.message || 'Terjadi kesalahan saat menyimpan profil pengguna.',
      };
    }
  };

  const refreshUser = async () => {
    if (!user) return;
    if (isSupabaseConfigured) {
      const { data: profile } = await supabase
        .from('users')
        .select('*')
        .eq('id', user.id)
        .single();
      if (profile) {
        setUser(profile as UserProfile);
        localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(profile));
      }
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        loginAsDemoRole,
        register,
        logout,
        updatePassword,
        updateProfile,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
