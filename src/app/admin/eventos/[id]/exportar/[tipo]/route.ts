import { notFound } from 'next/navigation';
import type { NextRequest } from 'next/server';
import { csvDetalle, csvResumen } from '@/modules/resultados/domain/csv';
import { resumirPorParticipante } from '@/modules/resultados/domain/resultados';
import { cargarDatosResultados } from '@/modules/resultados/infrastructure/consultas';
import { obtenerContenedor } from '@/server/contenedor';
import { requerirAdmin } from '@/server/guardias';
import { formatearFechaLimite } from '@/shared/lib/fechas';

const TIPOS = ['resumen', 'detalle'] as const;
type Tipo = (typeof TIPOS)[number];
const esTipo = (t: string): t is Tipo => (TIPOS as readonly string[]).includes(t);

/** Nombre de archivo seguro: sin tildes ni caracteres raros (algunos navegadores los rompen). */
function nombreArchivo(evento: string, tipo: Tipo): string {
  const limpio = evento
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase();
  return `${limpio || 'evento'}-${tipo}.csv`;
}

/**
 * Descarga del CSV (Route Handler, no server action: es un GET que devuelve un archivo).
 * Seguridad: requerirAdmin + RLS (un admin con conflicto no ve el evento ni las evaluaciones)
 * + cada exportación queda en el historial, porque el detalle trae autores y comentarios.
 */
export async function GET(
  _req: NextRequest,
  ctx: { params: Promise<{ id: string; tipo: string }> },
) {
  await requerirAdmin();
  const { id, tipo } = await ctx.params;
  if (!esTipo(tipo)) notFound();

  const { db, eventos, historial } = await obtenerContenedor();
  const evento = await eventos.obtener(id);
  if (!evento) notFound();

  const { participantes, evaluaciones } = await cargarDatosResultados(db, id);
  const csv =
    tipo === 'resumen'
      ? csvResumen(resumirPorParticipante(participantes, evaluaciones))
      : csvDetalle(participantes, evaluaciones, formatearFechaLimite);

  // Falla cerrado: si no se puede dejar constancia de quién exportó, no se entrega el archivo.
  await historial.registrar({
    accion: 'exportar.csv',
    eventoId: id,
    detalle: { tipo, evaluaciones: evaluaciones.length },
  });

  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${nombreArchivo(evento.nombre, tipo)}"`,
      'Cache-Control': 'no-store',
    },
  });
}
