import type { NextRequest } from 'next/server';
import { actualizarSesion } from '@/shared/lib/supabase/proxy-session';

// Next.js 16: "middleware" ahora se llama "proxy". Corre antes de cada request que haga match.
export async function proxy(request: NextRequest) {
  return actualizarSesion(request);
}

export const config = {
  // Todo menos archivos estáticos e imágenes.
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
};
