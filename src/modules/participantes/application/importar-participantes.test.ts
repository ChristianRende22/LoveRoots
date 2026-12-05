import { describe, expect, it } from 'vitest';
import {
  EventoRepositoryEnMemoria,
  eventoDePrueba,
  HistorialEnMemoria,
  ParticipanteRepositoryEnMemoria,
} from '@/test/fakes';
import { ImportarParticipantes } from './importar-participantes';

const filas = [
  { numeroFila: 2, carnet: '20230418', nombre: 'Ana López', grupo: '4' },
  { numeroFila: 3, carnet: '2023041', nombre: 'Luis Méndez', grupo: '3' },
];

function armar(fase: 'borrador' | 'registro' | 'evaluacion') {
  const eventos = new EventoRepositoryEnMemoria([eventoDePrueba({ nombre: 'X', fase })]);
  const participantes = new ParticipanteRepositoryEnMemoria();
  const historial = new HistorialEnMemoria();
  return {
    participantes,
    historial,
    caso: new ImportarParticipantes(eventos, participantes, historial),
  };
}

describe('ImportarParticipantes', () => {
  it('importa solo las filas válidas y deja constancia en el historial', async () => {
    const { caso, participantes, historial } = armar('borrador');
    const r = await caso.ejecutar('e1', filas);
    expect(r).toEqual({ ok: true, value: { importados: 1, omitidos: 1 } });
    expect(participantes.importados[0]?.filas).toEqual([
      { carnet: '20230418', nombre: 'Ana López', grupo: 4 },
    ]);
    expect(historial.entradas[0]?.accion).toBe('participantes.importar');
  });

  it('no permite importar con el evento en Evaluación', async () => {
    const { caso, participantes } = armar('evaluacion');
    expect(await caso.ejecutar('e1', filas)).toEqual({
      ok: false,
      error: 'FASE_NO_PERMITE_IMPORTAR',
    });
    expect(participantes.importados).toHaveLength(0);
  });

  it('falla si ninguna fila es válida', async () => {
    const { caso } = armar('registro');
    expect(await caso.ejecutar('e1', [filas[1]!])).toEqual({
      ok: false,
      error: 'SIN_FILAS_VALIDAS',
    });
  });
});
