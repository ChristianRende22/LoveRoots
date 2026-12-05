import { NextResponse, type NextRequest } from 'next/server';
import { crearClienteServidor } from '@/shared/lib/supabase/server';

/**
 * Google regresa aquí con un `code` de un solo uso. Lo cambiamos por la sesión (cookies).
 * Después mandamos a "/", que decide a dónde va cada quien según su rol y su estado.
 */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code');
  const destino = new URL('/', request.url);

  if (code) {
    const supabase = await crearClienteServidor();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(destino);
  }

  return NextResponse.redirect(new URL('/login', request.url));
}
