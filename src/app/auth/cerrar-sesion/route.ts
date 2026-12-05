import { NextResponse, type NextRequest } from 'next/server';
import { crearClienteServidor } from '@/shared/lib/supabase/server';

/** RF-02: cierra la sesión y manda al login. Solo POST (ver Encabezado). */
export async function POST(request: NextRequest) {
  const supabase = await crearClienteServidor();
  await supabase.auth.signOut();
  // 303: después de un POST, el navegador hace GET a /login (no reenvía el formulario).
  return NextResponse.redirect(new URL('/login', request.url), { status: 303 });
}
