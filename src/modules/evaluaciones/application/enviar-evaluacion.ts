import { err, type Result } from '@/shared/domain/result';
import type { ErrorEnvio, EvaluacionRepository } from '../domain/evaluacion-repository';
import { validarEvaluacion, type EntradaEvaluacion, type ErrorCampo } from '../domain/evaluacion';

export type ErrorEnviarEvaluacion =
  { tipo: 'CAMPOS'; errores: ErrorCampo[] } | { tipo: 'ENVIO'; error: ErrorEnvio };

/**
 * Caso de uso: enviar UNA evaluación (RF-11). Es definitiva: no hay editar (RF-13).
 * Primero valida (feedback por campo); después la base valida otra vez y garantiza
 * envío único con UNIQUE + transacción. Así ni un cliente modificado se salta las reglas.
 */
export class EnviarEvaluacion {
  constructor(private readonly evaluaciones: EvaluacionRepository) {}

  async ejecutar(
    eventoId: string,
    evaluadoId: string,
    entrada: EntradaEvaluacion,
  ): Promise<Result<void, ErrorEnviarEvaluacion>> {
    const valida = validarEvaluacion(entrada);
    if (!valida.ok) return err({ tipo: 'CAMPOS', errores: valida.error });
    const r = await this.evaluaciones.enviar(eventoId, evaluadoId, valida.value);
    if (!r.ok) return err({ tipo: 'ENVIO', error: r.error });
    return r;
  }
}
