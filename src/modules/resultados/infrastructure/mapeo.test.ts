import { describe, expect, it } from 'vitest';
import { aEvaluacion, aParticipante } from './mapeo';

describe('Data Mapper de resultados', () => {
  it('convierte una fila de evaluaciones al modelo del dominio', () => {
    const e = aEvaluacion({
      evaluador_id: 'a',
      evaluado_id: 'b',
      comunicacion: 9,
      trabajo_equipo: 8,
      responsabilidad: 7,
      iniciativa: 6,
      empatia: 10,
      fortalezas: 'f',
      mejoras: 'm',
      enviado_en: '2027-01-05T12:00:00Z',
    });
    expect(e.notas).toEqual({
      comunicacion: 9,
      trabajoEquipo: 8,
      responsabilidad: 7,
      iniciativa: 6,
      empatia: 10,
    });
    expect(e.evaluadorId).toBe('a');
    expect(e.enviadoEn.toISOString()).toBe('2027-01-05T12:00:00.000Z');
  });

  it('deja solo los campos que usa Resultados', () => {
    const p = aParticipante({
      id: '1',
      carnet: '00001234',
      nombre: 'Ana',
      grupo: 2,
      vinculado: true,
    });
    expect(p).toEqual({ id: '1', carnet: '00001234', nombre: 'Ana', grupo: 2, vinculado: true });
  });
});
