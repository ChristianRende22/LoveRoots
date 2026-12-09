import 'server-only';
import { z } from 'zod';

/**
 * Secretos que SOLO existen en el servidor (sin NEXT_PUBLIC_, nunca llegan al navegador).
 * Aparte de `env.ts` a propósito: ese se valida al arrancar toda la app, y estos solo los pide
 * el cron. Así, una app sin cron configurado sigue funcionando; el cron falla con un mensaje claro.
 */
const esquema = z.object({
  // Llave "Secret" de Supabase (sb_secret_...): salta RLS. Solo para tareas del sistema.
  SUPABASE_SECRET_KEY: z.string().min(1),
  // Clave que Vercel manda en `Authorization: Bearer ...` al llamar al cron. 16+ caracteres.
  CRON_SECRET: z.string().min(16),
});

export type EnvServidor = z.infer<typeof esquema>;

export function leerEnvServidor(): EnvServidor {
  return esquema.parse({
    SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY,
    CRON_SECRET: process.env.CRON_SECRET,
  });
}
