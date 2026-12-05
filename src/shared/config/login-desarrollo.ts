/**
 * El login con correo y contraseña existe SOLO para probar en local sin Google.
 * Doble candado: modo desarrollo (next dev) Y Supabase local (localhost/127.0.0.1).
 * Así, aunque alguien corra `next dev` contra el proyecto de la nube, no aparece;
 * y en producción (next build/start, Vercel) NODE_ENV es "production" y queda apagado.
 */
export function loginDesarrolloActivo(
  nodeEnv: string | undefined = process.env.NODE_ENV,
  urlSupabase: string | undefined = process.env.NEXT_PUBLIC_SUPABASE_URL,
): boolean {
  if (nodeEnv !== 'development' || !urlSupabase) return false;
  try {
    const { hostname } = new URL(urlSupabase);
    return hostname === 'localhost' || hostname === '127.0.0.1';
  } catch {
    return false;
  }
}
