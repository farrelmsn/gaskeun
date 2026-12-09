import { createClient } from '@supabase/supabase-js';

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  process.env.VITE_SUPABASE_URL ||
  'https://pooimxhwxwnfuqdktvfd.supabase.co';
const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.VITE_SUPABASE_ANON_KEY ||
  'sb_publishable_8yvsnkobI1xhMPI6FINgAA___ZfUObY';

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
  supabaseAnonKey &&
  supabaseUrl.startsWith('https://') &&
  !supabaseUrl.includes('your-project-id')
);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : createClient('https://mock-dalva.supabase.co', 'mock-anon-key');

if (!isSupabaseConfigured) {
  if (typeof window !== 'undefined') {
    console.info(
      '%c[Gas Delivery]%c Running with local/mock data store. To connect to Supabase, populate NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local.',
      'background: #0B1F3A; color: #fff; font-weight: bold; padding: 2px 6px; border-radius: 4px;',
      'color: #64748B;'
    );
  }
}
