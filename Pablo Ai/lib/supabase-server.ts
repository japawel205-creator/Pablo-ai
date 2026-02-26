import { createClient } from "@supabase/supabase-js";

function assertEnv(name: string) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing ${name}`);
  }
  return value;
}

export function getSupabaseAnonClient() {
  return createClient(assertEnv("NEXT_PUBLIC_SUPABASE_URL"), assertEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY"));
}

export function getSupabaseServiceClient() {
  return createClient(assertEnv("NEXT_PUBLIC_SUPABASE_URL"), assertEnv("SUPABASE_SERVICE_ROLE_KEY"), {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
