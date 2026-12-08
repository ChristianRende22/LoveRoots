/**
 * Piezas puras del login con Google, separadas para poder probarlas sin Next ni Supabase.
 */

/** Códigos de error que viajan en `/login?error=...` y el texto que ve la persona. */
export const MENSAJES_ERROR_LOGIN: Record<string, string> = {
  google: 'Google no completó el ingreso. Intenta de nuevo.',
  intercambio: 'No pudimos iniciar tu sesión. Intenta de nuevo.',
  sin_codigo: 'El enlace de ingreso llegó incompleto. Intenta de nuevo.',
};

export function mensajeErrorLogin(codigo: string | null): string | null {
  if (!codigo) return null;
  return MENSAJES_ERROR_LOGIN[codigo] ?? MENSAJES_ERROR_LOGIN.intercambio ?? null;
}

/** A dónde manda Google (vía Supabase) de regreso. Sale del origen real, no de una variable. */
export function urlCallback(origen: string): string {
  return `${origen.replace(/\/+$/, '')}/auth/callback`;
}

/**
 * Supabase manda a la Site URL ("/") en vez de a /auth/callback cuando el redirectTo
 * no está en su lista permitida. Si llega un `code` o un `error` a otra ruta, lo
 * reencaminamos al callback para no perderlo (antes el proxy lo mandaba a /login sin aviso).
 * Devuelve la URL a la que hay que redirigir, o null si no aplica.
 */
export function reencaminarRetornoOAuth(url: URL): URL | null {
  if (url.pathname.startsWith('/auth/callback')) return null;
  const params = url.searchParams;
  if (!params.has('code') && !params.has('error')) return null;

  const destino = new URL('/auth/callback', url);
  for (const clave of ['code', 'error', 'error_code', 'error_description']) {
    const valor = params.get(clave);
    if (valor !== null) destino.searchParams.set(clave, valor);
  }
  return destino;
}
