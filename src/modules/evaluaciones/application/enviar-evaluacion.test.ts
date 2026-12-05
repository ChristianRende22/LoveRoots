import { describe, expect, it } from 'vitest';
import { err, ok } from '@/shared/domain/result';
import type { EvaluacionValida } from '../domain/evaluacion';
import type { ErrorEnvio, EvaluacionRepository } from '../domain/evaluacion-repository';
import { EnviarEvaluacion } from './enviar-evaluacion';

class EvaluacionesEnMemoria implements EvaluacionRepository {
  enviadas = new Map<string, EvaluacionValida>();
  async enviar(_eventoId: string, evaluadoId: string, ev: EvaluacionValida) {
    // Imita UNIQUE (evento, evaluador, evaluado).
    if (this.enviadas.has(evaluadoId)) return err<ErrorEnvio>('YA_ENVIADA');
    this.enviadas.set(evaluadoId, ev);
    return ok(undefined);
  }
}

const entrada = {
  notas: { comunicacion: 9, trabajoEquipo: 8, responsabilidad: 10, iniciativa: 7, empatia: 9 },
  fortalezas: 'Organiza muy bien las tareas del grupo.',
  mejoras: 'Podría delegar un poco más cuando hay presión.',
};

describe('EnviarEvaluacion', () => {
  it('envía una vez y la segunda responde YA_ENVIADA', async () => {
    const repo = new EvaluacionesEnMemoria();
    const caso = new EnviarEvaluacion(repo);
    expect(await caso.ejecutar('e1', 'p2', entrada)).toEqual({ ok: true, value: undefined });
    expect(await caso.ejecutar('e1', 'p2', entrada)).toEqual({
      ok: false,
      error: { tipo: 'ENVIO', error: 'YA_ENVIADA' },
    });
  });

  it('no llama a la base si hay errores de campos', async () => {
    const repo = new EvaluacionesEnMemoria();
    const r = await new EnviarEvaluacion(repo).ejecutar('e1', 'p2', {
      ...entrada,
      fortalezas: 'corto',
    });
    expect(r.ok).toBe(false);
    expect(!r.ok && r.error.tipo).toBe('CAMPOS');
    expect(repo.enviadas.size).toBe(0);
  });
});
