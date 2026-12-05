import 'server-only';
import type { ClienteSupabase } from '@/shared/lib/supabase/server';
import type { EvaluacionRegistro, ParticipanteBase } from '../domain/resultados';
import { aEvaluacion, aParticipante } from './mapeo';

export interface DatosResultados {
  participantes: ParticipanteBase[];
  evaluaciones: EvaluacionRegistro[];
}

/** PostgREST corta en 1000 filas por defecto: se pide por páginas para no perder evaluaciones. */
const PAGINA = 1000;

/**
 * CQRS ligero: lectura directa para Resultados, Ranking y CSV.
 * La seguridad la pone la base: la política evaluaciones_select solo deja ver
 * todas las evaluaciones a un admin SIN conflicto de interés (admin_de), así que
 * un admin que participó en el evento recibe 0 filas aunque llame esto a mano.
 */
export async function cargarDatosResultados(
  db: ClienteSupabase,
  eventoId: string,
): Promise<DatosResultados> {
  const { data: filasParticipantes, error: errorP } = await db.rpc('listar_participantes_admin', {
    p_evento: eventoId,
  });
  if (errorP) throw new Error(`No se pudieron leer los participantes: ${errorP.message}`);

  const evaluaciones: EvaluacionRegistro[] = [];
  for (let desde = 0; ; desde += PAGINA) {
    const { data, error } = await db
      .from('evaluaciones')
      .select(
        'evaluador_id, evaluado_id, comunicacion, trabajo_equipo, responsabilidad, iniciativa, empatia, fortalezas, mejoras, enviado_en',
      )
      .eq('evento_id', eventoId)
      .order('enviado_en', { ascending: true })
      .order('id', { ascending: true })
      .range(desde, desde + PAGINA - 1);
    if (error) throw new Error(`No se pudieron leer las evaluaciones: ${error.message}`);
    evaluaciones.push(...data.map(aEvaluacion));
    if (data.length < PAGINA) break;
  }

  return { participantes: (filasParticipantes ?? []).map(aParticipante), evaluaciones };
}
