import 'server-only';
import { err, ok, type Result } from '@/shared/domain/result';
import type { ClienteSupabase } from '@/shared/lib/supabase/server';
import type { EvaluacionValida } from '../domain/evaluacion';
import type { ErrorEnvio, EvaluacionRepository } from '../domain/evaluacion-repository';

const ERRORES: readonly ErrorEnvio[] = [
  'EVENTO_NO_ACEPTA_EVALUACIONES',
  'NO_REGISTRADO',
  'EVALUADO_NO_VALIDO',
  'YA_ENVIADA',
  'DATOS_INVALIDOS',
];

/** La RPC enviar_evaluacion decide quién evaluador es (auth.uid()); el cliente nunca lo manda. */
export class SupabaseEvaluacionRepository implements EvaluacionRepository {
  constructor(private readonly db: ClienteSupabase) {}

  async enviar(
    eventoId: string,
    evaluadoId: string,
    ev: EvaluacionValida,
  ): Promise<Result<void, ErrorEnvio>> {
    const { data, error } = await this.db.rpc('enviar_evaluacion', {
      p_evento: eventoId,
      p_evaluado: evaluadoId,
      p_comunicacion: ev.notas.comunicacion,
      p_trabajo_equipo: ev.notas.trabajoEquipo,
      p_responsabilidad: ev.notas.responsabilidad,
      p_iniciativa: ev.notas.iniciativa,
      p_empatia: ev.notas.empatia,
      p_fortalezas: ev.fortalezas,
      p_mejoras: ev.mejoras,
    });
    if (error) throw new Error(error.message);
    if (data === 'OK') return ok(undefined);
    const codigo = ERRORES.find((e) => e === data);
    if (codigo) return err(codigo);
    throw new Error(`Respuesta inesperada de enviar_evaluacion: ${String(data)}`);
  }
}
