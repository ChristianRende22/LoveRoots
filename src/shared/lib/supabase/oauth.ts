/**
 * Piezas puras del login con Google, separadas para poder probarlas sin Next ni Supabase.
 */

/**
 * Parámetro con el que el callback le avisa a /login qué falló. NO es `error`: ese nombre es
 * el que usa Google/Supabase, y el proxy lo reencamina al callback (eso armaba un bucle).
 */
export const PARAM_MOTIVO_LOGIN = 'motivo';

/** Códigos que viajan en `/login?motivo=...` y el texto que ve la persona. */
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
 * no está en su lista permitida. Si llega un `code` o un `error` a "/", lo reencaminamos
 * al callback para no perderlo. Solo "/": en cualquier otra ruta (sobre todo /login, a donde
 * el callback manda cuando falla) reencaminar puede cerrar un ciclo de redirects.
 * Devuelve la URL a la que hay que redirigir, o null si no aplica.
 */
export function reencaminarRetornoOAuth(url: URL): URL | null {
  if (url.pathname !== '/') return null;
  const params = url.searchParams;
  if (!params.has('code') && !params.has('error')) return null;

  const destino = new URL('/auth/callback', url);
  for (const clave of ['code', 'error', 'error_code', 'error_description']) {
    const valor = params.get(clave);
    if (valor !== null) destino.searchParams.set(clave, valor);
  }
  return destino;
}

/** Cookie donde Supabase guarda el code_verifier de PKCE (p. ej. `sb-<ref>-auth-token-code-verifier`). */
export function esCookieCodeVerifier(nombre: string): boolean {
  return nombre.startsWith('sb-') && nombre.endsWith('-code-verifier');
}

/** Cookies de auth de Supabase: sesión (`sb-<ref>-auth-token`, en trozos `.0`, `.1`) y verifiers. */
export function esCookieAuthSupabase(nombre: string): boolean {
  return /^sb-.+-auth-token/.test(nombre);
}
