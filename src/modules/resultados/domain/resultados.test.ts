import { describe, expect, it } from 'vitest';
import type { Notas } from '@/modules/evaluaciones/domain/criterios';
import {
  completitudPorGrupo,
  rankingDeGrupo,
  redondear1,
  resumirPorParticipante,
  type EvaluacionRegistro,
  type ParticipanteBase,
} from './resultados';

const todas = (n: number): Notas => ({
  comunicacion: n,
  trabajoEquipo: n,
  responsabilidad: n,
  iniciativa: n,
  empatia: n,
});
const ev = (de: string, a: string, n: number): EvaluacionRegistro => ({
  evaluadorId: de,
  evaluadoId: a,
  notas: todas(n),
  fortalezas: 'x'.repeat(30),
  mejoras: 'y'.repeat(30),
  enviadoEn: new Date('2027-01-05T12:00:00Z'),
});

const participantes: ParticipanteBase[] = [
  { id: 'ana', carnet: '1', nombre: 'Ana', grupo: 1, vinculado: true },
  { id: 'beto', carnet: '2', nombre: 'Beto', grupo: 1, vinculado: true },
  { id: 'caro', carnet: '3', nombre: 'Caro', grupo: 1, vinculado: true },
  { id: 'dani', carnet: '4', nombre: 'Dani', grupo: 1, vinculado: false },
  { id: 'eva', carnet: '5', nombre: 'Eva', grupo: 2, vinculado: true },
];
const evaluaciones = [
  ev('ana', 'ana', 10), // autoevaluación: NO entra al promedio
  ev('beto', 'ana', 8),
  ev('caro', 'ana', 9),
  ev('ana', 'beto', 9),
  ev('caro', 'beto', 8),
  ev('ana', 'caro', 6),
];

describe('resumirPorParticipante', () => {
  const resumen = resumirPorParticipante(participantes, evaluaciones);
  const ana = resumen.find((r) => r.id === 'ana')!;

  it('promedia solo pares y deja la autoevaluación aparte', () => {
    expect(ana.promedioPares).toBe(8.5);
    expect(ana.autoevaluacion).toBe(10);
    expect(ana.porCriterio.comunicacion).toBe(8.5);
  });

  it('cuenta enviadas y esperadas solo con registrados (Dani no vinculado no cuenta)', () => {
    expect(ana).toMatchObject({
      recibidasPares: 2,
      esperadasPares: 2,
      enviadas: 3,
      esperadasEnviar: 3,
    });
    expect(resumen.find((r) => r.id === 'dani')).toMatchObject({
      esperadasEnviar: 0,
      promedioPares: null,
    });
  });

  it('redondea a 1 decimal para mostrar', () => {
    expect(redondear1(8.46)).toBe('8.5');
    expect(redondear1(null)).toBe('—');
  });
});

describe('rankingDeGrupo', () => {
  it('ordena por promedio de pares; empates comparten posición; sin datos al final', () => {
    const resumen = resumirPorParticipante(participantes, [
      ...evaluaciones,
      ev('beto', 'caro', 11 - 0),
    ]);
    // ana 8.5, beto 8.5, caro (6+11)/2 = 8.5  -> los tres empatan
    const filas = rankingDeGrupo(resumen, 1);
    expect(filas.map((f) => [f.participante.id, f.posicion])).toEqual([
      ['ana', 1],
      ['beto', 1],
      ['caro', 1],
    ]);
  });

  it('quien no tiene evaluaciones de pares va al final', () => {
    const resumen = resumirPorParticipante(participantes, [ev('ana', 'beto', 9)]);
    expect(rankingDeGrupo(resumen, 1).map((f) => [f.participante.id, f.posicion])).toEqual([
      ['beto', 1],
      ['ana', 2],
      ['caro', 3],
    ]);
  });
});

describe('completitudPorGrupo', () => {
  it('esperadas = n×n por grupo y fila de totales', () => {
    const filas = completitudPorGrupo(resumirPorParticipante(participantes, evaluaciones));
    expect(filas).toEqual([
      {
        grupo: 1,
        participantes: 3,
        esperadas: 9,
        enviadas: 6,
        pendientes: 3,
        porcentaje: (6 / 9) * 100,
      },
      { grupo: 2, participantes: 1, esperadas: 1, enviadas: 0, pendientes: 1, porcentaje: 0 },
      {
        grupo: 'total',
        participantes: 4,
        esperadas: 10,
        enviadas: 6,
        pendientes: 4,
        porcentaje: 60,
      },
    ]);
  });
});
