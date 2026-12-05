import { createBrowserClient } from '@supabase/ssr';
import { env } from '@/shared/config/env';
import type { Database } from './database.types';

/** Cliente para el navegador. Solo se usa para iniciar el login con Google (necesita redirigir). */
export function crearClienteNavegador() {
  return createBrowserClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
}
