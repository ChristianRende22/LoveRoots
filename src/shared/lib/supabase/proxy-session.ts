import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { env } from '@/shared/config/env';
import { reencaminarRetornoOAuth } from './oauth';

/**
 * Rutas que se ven sin sesión. Todo lo demás exige login (RF-02: atrás no muestra nada sin sesión).
 * /api/cron/ lo llama Vercel sin cookies; esas rutas se protegen solas con CRON_SECRET.
 */
const RUTAS_PUBLICAS = ['/login', '/auth/callback', '/api/cron/'];

/**
 * Refresca la sesión de Supabase en cada request y manda al login a quien no tiene sesión.
 * Es un chequeo "optimista": la autorización real (rol, evento) se valida otra vez en el
 * servidor (Data Access Layer) y en la base (RLS).
 */
export async function actualizarSesion(request: NextRequest) {
  // Un `code` o `error` de Google que cayó fuera del callback (p. ej. en "/") va al callback.
  const retorno = reencaminarRetornoOAuth(request.nextUrl);
  if (retorno) return NextResponse.redirect(retorno);

  // En el callback NO se toca la sesión. Si el navegador trae una sesión vieja o inválida,
  // getClaims() la "limpia" y, de paso, borra los code_verifier de PKCE (removeAllPKCEVerifiers):
  // el callback ya no los encuentra y falla con "PKCE code verifier not found in storage".
  if (request.nextUrl.pathname.startsWith('/auth/callback')) return NextResponse.next({ request });

  let respuesta = NextResponse.next({ request });

  const supabase = createServerClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (porGuardar, headers) => {
          porGuardar.forEach(({ name, value }) => request.cookies.set(name, value));
          respuesta = NextResponse.next({ request });
          porGuardar.forEach(({ name, value, options }) =>
            respuesta.cookies.set(name, value, options),
          );
          // Headers anti-caché que manda Supabase cuando cambia la sesión.
          Object.entries(headers).forEach(([clave, valor]) => respuesta.headers.set(clave, valor));
        },
      },
    },
  );

  // getClaims valida la firma del JWT. No usar getSession() aquí: confía en la cookie sin validar.
  const { data } = await supabase.auth.getClaims();
  const conSesion = Boolean(data?.claims);
  const esPublica = RUTAS_PUBLICAS.some((ruta) => request.nextUrl.pathname.startsWith(ruta));

  if (!conSesion && !esPublica) {
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    url.search = '';
    return NextResponse.redirect(url);
  }

  return respuesta;
}
