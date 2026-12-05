import { describe, expect, it } from 'vitest';
import { EventoRepositoryEnMemoria, eventoDePrueba, HistorialEnMemoria } from '@/test/fakes';
import type { Evento } from '../domain/evento';
import { CambiarFaseEvento } from './cambiar-fase-evento';

const ahora = new Date('2026-12-10T12:00:00Z');
const reloj = () => ahora;

function armar(evento: Partial<Evento> = {}) {
  const eventos = new EventoRepositoryEnMemoria([
    eventoDePrueba({ fechaLimite: new Date('2027-01-10T00:00:00Z'), ...evento }),
  ]);
  const historial = new HistorialEnMemoria();
  return { eventos, historial, caso: new CambiarFaseEvento(eventos, historial, reloj) };
}

describe('CambiarFaseEvento', () => {
  it('pasa de Registro a Evaluación y lo registra en el historial', async () => {
    const { caso, eventos, historial } = armar();
    expect(await caso.ejecutar('e1', 'evaluacion')).toEqual({ ok: true, value: undefined });
    expect((await eventos.obtener('e1'))?.fase).toBe('evaluacion');
    expect(historial.entradas).toEqual([
      {
        accion: 'evento.cambiar_fase',
        eventoId: 'e1',
        detalle: { desde: 'registro', hacia: 'evaluacion' },
      },
    ]);
  });

  it('rechaza saltarse fases y no toca nada', async () => {
    const { caso, historial } = armar({ fase: 'borrador' });
    expect(await caso.ejecutar('e1', 'cerrado')).toEqual({
      ok: false,
      error: 'TRANSICION_NO_PERMITIDA',
    });
    expect(historial.entradas).toHaveLength(0);
  });

  it('exige fecha límite para abrir la evaluación', async () => {
    const { caso } = armar({ fechaLimite: null });
    expect(await caso.ejecutar('e1', 'evaluacion')).toEqual({
      ok: false,
      error: 'FALTA_FECHA_LIMITE',
    });
  });

  it('no reabre un evento cerrado si la fecha límite ya pasó (hay que ampliarla primero)', async () => {
    const { caso } = armar({ fase: 'cerrado', fechaLimite: new Date('2026-12-01T00:00:00Z') });
    expect(await caso.ejecutar('e1', 'evaluacion')).toEqual({
      ok: false,
      error: 'FECHA_LIMITE_VENCIDA',
    });
  });

  it('responde EVENTO_NO_EXISTE con un id desconocido', async () => {
    const { caso } = armar();
    expect(await caso.ejecutar('nope', 'cerrado')).toEqual({
      ok: false,
      error: 'EVENTO_NO_EXISTE',
    });
  });
});
