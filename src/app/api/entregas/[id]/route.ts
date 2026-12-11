import { NextResponse } from 'next/server';
import { obtenerContenedor } from '@/server/contenedor';

type Contexto = { params: Promise<{ id: string }> };

/**
 * Descarga de un PDF de grupo (NUEVO-09). No sirve el archivo: manda al navegador a una URL
 * firmada de 60 segundos. Quién puede pedirla lo deciden las políticas de la base (solo el
 * grupo y los admins del evento); el PDF se descarga y nunca se muestra dentro de la app.
 */
export async function GET(_pedido: Request, { params }: Contexto) {
  const { id } = await params;
  const { entregas } = await obtenerContenedor();
  const url = await entregas.urlDescarga(id);
  if (!url) return new NextResponse('No encontrado', { status: 404 });
  return NextResponse.redirect(url, 302);
}
