import type { Result } from '@/shared/domain/result';
import type { EvaluacionValida } from './evaluacion';

/** Respuestas de la RPC enviar_evaluacion (la base decide; ver migración inicial). */
export type ErrorEnvio =
  | 'EVENTO_NO_ACEPTA_EVALUACIONES'
  | 'NO_REGISTRADO'
  | 'EVALUADO_NO_VALIDO'
  | 'YA_ENVIADA'
  | 'DATOS_INVALIDOS';

export interface EvaluacionRepository {
  enviar(
    eventoId: string,
    evaluadoId: string,
    evaluacion: EvaluacionValida,
  ): Promise<Result<void, ErrorEnvio>>;
}
