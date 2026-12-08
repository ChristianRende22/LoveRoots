import { z } from 'zod';
import { resolverUrlSitio } from './url-sitio';

/**
 * Variables de entorno validadas al arrancar.
 * Si falta una, la app falla con un mensaje claro en vez de un "undefined" raro en producción.
 *
 * Next.js reemplaza `process.env.NEXT_PUBLIC_*` en tiempo de build, por eso se leen una por una
 * (si se pasara `process.env` completo, en el navegador llegarían vacías).
 */
const esquema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
  // Nunca falta: resolverUrlSitio da un respaldo (Vercel o localhost). Ver url-sitio.ts.
  NEXT_PUBLIC_SITE_URL: z.url(),
  // Correo que ven los participantes cuando su carnet falla. Opcional: sin él se dice
  // "contacta al equipo de LoveRoots" sin enlace. (El soporte@loveroots.edu de Stitch es de ejemplo.)
  NEXT_PUBLIC_CORREO_CONTACTO: z.preprocess(
    (v) => (v === '' ? undefined : v),
    z.email().optional(),
  ),
});

export const env = esquema.parse({
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  NEXT_PUBLIC_SITE_URL: resolverUrlSitio({
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
    VERCEL_ENV: process.env.VERCEL_ENV,
    VERCEL_URL: process.env.VERCEL_URL,
    VERCEL_PROJECT_PRODUCTION_URL: process.env.VERCEL_PROJECT_PRODUCTION_URL,
  }),
  NEXT_PUBLIC_CORREO_CONTACTO: process.env.NEXT_PUBLIC_CORREO_CONTACTO,
});
