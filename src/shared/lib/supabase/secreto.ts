import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { env } from '@/shared/config/env';
import { leerEnvServidor } from '@/shared/config/env-servidor';
import type { Database } from './database.types';

/**
 * Cliente de Supabase con la secret key: SALTA RLS (rol service_role).
 *
 * La app nunca lo usa para atender a una persona: ahí manda `crearClienteServidor` (con la
 * sesión, bajo RLS). Este existe solo para tareas del sistema sin sesión, hoy el cron de avisos.
 * Por eso solo puede llamar a las funciones que la migración le concede a `service_role`, y
 * por eso vive aparte, con `server-only`: si alguien lo importa desde un componente de cliente,
 * el build falla en vez de filtrar la llave.
 */
export function crearClienteSecreto() {
  return createClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    leerEnvServidor().SUPABASE_SECRET_KEY,
    {
      // Sin sesión: no hay usuario, y no se guardan tokens entre ejecuciones.
      auth: { persistSession: false, autoRefreshToken: false },
    },
  );
}
