import { describe, expect, it, vi } from 'vitest';
import { err, ok } from '@/shared/domain/result';
import type { EventosPorCerrarRepository } from '../domain/correo';
import type { AvisoPorEvento } from './enviar-avisos';
import { RecordarCierresProximos } from './recordar-cierres-proximos';

class PorCerrarFalso implements EventosPorCerrarRepository {
  llamadas = 0;
  constructor(private readonly ids: string[]) {}
  async reclamar() {
    this.llamadas++;
    return this.ids;
  }
}

function avisoFalso(porEvento: Record<string, ReturnType<AvisoPorEvento['ejecutar']> | Error>) {
  const pedidos: string[] = [];
  const aviso: AvisoPorEvento = {
    async ejecutar(id) {
      pedidos.push(id);
      const r = porEvento[id];
      if (r instanceof Error) throw r;
      return r ?? ok({ enviados: 0, fallidos: 0 });
    },
  };
  return { aviso, pedidos };
}

describe('RecordarCierresProximos (NUEVO-07, momento 3)', () => {
  it('sin eventos por cerrar no envía nada', async () => {
    const { aviso, pedidos } = avisoFalso({});
    const r = await new RecordarCierresProximos(new PorCerrarFalso([]), aviso).ejecutar();
    expect(r).toEqual({ eventos: 0, enviados: 0, fallidos: 0, omitidos: 0, errores: 0 });
    expect(pedidos).toEqual([]);
  });

  it('manda el recordatorio de cada evento reclamado y suma los resultados', async () => {
    const { aviso, pedidos } = avisoFalso({
      e1: Promise.resolve(ok({ enviados: 3, fallidos: 1 })),
      e2: Promise.resolve(ok({ enviados: 2, fallidos: 0 })),
    });
    const r = await new RecordarCierresProximos(new PorCerrarFalso(['e1', 'e2']), aviso).ejecutar();
    expect(pedidos).toEqual(['e1', 'e2']);
    expect(r).toEqual({ eventos: 2, enviados: 5, fallidos: 1, omitidos: 0, errores: 0 });
  });

  it('un evento que ya no está en Evaluación se omite y no frena a los demás', async () => {
    const { aviso } = avisoFalso({
      e1: Promise.resolve(err('EVENTO_NO_EN_EVALUACION' as const)),
      e2: Promise.resolve(ok({ enviados: 4, fallidos: 0 })),
    });
    const r = await new RecordarCierresProximos(new PorCerrarFalso(['e1', 'e2']), aviso).ejecutar();
    expect(r).toEqual({ eventos: 2, enviados: 4, fallidos: 0, omitidos: 1, errores: 0 });
  });

  it('un error inesperado en un evento se cuenta y se sigue con el siguiente', async () => {
    const consola = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { aviso, pedidos } = avisoFalso({
      e1: new Error('SMTP caído'),
      e2: Promise.resolve(ok({ enviados: 1, fallidos: 0 })),
    });
    const r = await new RecordarCierresProximos(new PorCerrarFalso(['e1', 'e2']), aviso).ejecutar();
    expect(pedidos).toEqual(['e1', 'e2']);
    expect(r).toEqual({ eventos: 2, enviados: 1, fallidos: 0, omitidos: 0, errores: 1 });
    consola.mockRestore();
  });
});
