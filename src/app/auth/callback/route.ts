import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { env } from '@/shared/config/env';
import type { Database } from '@/shared/lib/supabase/database.types';

type CookiePorGuardar = { name: string; value: string; options: CookieOptions };

/**
 * Google regresa aquí con un `code` de un solo uso. Lo cambiamos por la sesión (cookies).
 * Después mandamos a "/", que decide a dónde va cada quien según su rol y su estado.
 *
 * El cliente lee las cookies del request (ahí viene el code_verifier de PKCE que guardó el
 * navegador) y las cookies nuevas de la sesión se escriben directo en la respuesta de
 * redirect, sin depender de que Next mezcle las de `cookies()` con un NextResponse propio.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const code = params.get('code');
  const errorGoogle = params.get('error');

  if (errorGoogle) {
    console.error('[auth/callback] el proveedor devolvió un error', {
      error: errorGoogle,
      error_code: params.get('error_code'),
      error_description: params.get('error_description'),
    });
    return irALogin(request, 'google');
  }

  if (!code) {
    console.error('[auth/callback] llegó sin code', { query: request.nextUrl.search });
    return irALogin(request, 'sin_codigo');
  }

  const porGuardar: CookiePorGuardar[] = [];
  const cabeceras: Record<string, string> = {};
  const supabase = createServerClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookies, headers) => {
          porGuardar.push(...cookies);
          Object.assign(cabeceras, headers);
        },
      },
    },
  );

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    console.error('[auth/callback] exchangeCodeForSession falló', {
      mensaje: error.message,
      codigo: 'code' in error ? error.code : undefined,
      estado: 'status' in error ? error.status : undefined,
      // Sin esta cookie el intercambio PKCE siempre falla: ayuda a distinguir el caso.
      hayCodeVerifier: request.cookies.getAll().some((c) => c.name.endsWith('-code-verifier')),
    });
    return irALogin(request, 'intercambio');
  }

  const respuesta = NextResponse.redirect(new URL('/', request.url));
  porGuardar.forEach(({ name, value, options }) => respuesta.cookies.set(name, value, options));
  Object.entries(cabeceras).forEach(([clave, valor]) => respuesta.headers.set(clave, valor));
  return respuesta;
}

function irALogin(request: NextRequest, motivo: string) {
  const url = new URL('/login', request.url);
  url.searchParams.set('error', motivo);
  return NextResponse.redirect(url);
}
