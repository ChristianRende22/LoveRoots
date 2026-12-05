import 'server-only';
import { notFound } from 'next/navigation';
import { resumirPorParticipante } from '@/modules/resultados/domain/resultados';
import { cargarDatosResultados } from '@/modules/resultados/infrastructure/consultas';
import { obtenerContenedor } from '@/server/contenedor';
import { requerirAdmin } from '@/server/guardias';

/**
 * Carga común de las pestañas de resultados: guardia + evento + datos + resumen.
 * requerirAdmin se repite aquí aunque el layout ya lo llame: las páginas pueden
 * renderizarse en paralelo al layout, así que cada una se protege sola.
 */
export async function cargarResultados(eventoId: string) {
  await requerirAdmin();
  const { db, eventos } = await obtenerContenedor();
  const evento = await eventos.obtener(eventoId);
  if (!evento) notFound();
  const datos = await cargarDatosResultados(db, eventoId);
  const resumen = resumirPorParticipante(datos.participantes, datos.evaluaciones);
  const grupos = [...new Set(datos.participantes.map((p) => p.grupo))].sort((a, b) => a - b);
  return { evento, ...datos, resumen, grupos };
}
