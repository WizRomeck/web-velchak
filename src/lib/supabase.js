import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn(
    '⚠️ Advertencia: Faltan las variables de entorno NEXT_PUBLIC_SUPABASE_URL o NEXT_PUBLIC_SUPABASE_ANON_KEY. La conexión de Supabase fallará.'
  );
}

export const supabase = createClient(
  supabaseUrl || 'https://qfdnnnqijsuysgphhhga.supabase.co',
  supabaseAnonKey || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFmZG5ubnFpanN1eXNncGhoaGdhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQxMDI3MzcsImV4cCI6MjA5OTY3ODczN30.IykTD22BNITbp7JyRACgfPuCGYef0bTO3LCdPR2WGwc'
);
