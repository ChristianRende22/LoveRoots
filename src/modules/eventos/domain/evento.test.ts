import { describe, expect, it } from 'vitest';
import {
  aceptaEvaluaciones,
  aceptaVinculacion,
  cierraPronto,
  eventoVencido,
  type Evento,
} from './evento';

const cierre = new Date('2027-01-10T23:59:00-06:00');
const base: Evento = {
  id: 'e1',
  nombre: 'Reclutamiento Enero 2027',
  descripcion: null,
  fase: 'evaluacion',
  fechaLimite: cierre,
  fechaLimitePdf: null,
  cerradoEn: null,
};

describe('Evento', () => {
  it('acepta evaluaciones en fase Evaluación antes de la fecha límite', () => {
    expect(aceptaEvaluaciones(base, new Date('2027-01-09T10:00:00-06:00'))).toBe(true);
  });

  it('acepta justo en el minuto de cierre y rechaza un minuto después', () => {
    expect(aceptaEvaluaciones(base, cierre)).toBe(true);
    expect(aceptaEvaluaciones(base, new Date(cierre.getTime() + 60_000))).toBe(false);
  });

  it('no acepta evaluaciones fuera de la fase Evaluación aunque la fecha no haya pasado', () => {
    const enRegistro = { ...base, fase: 'registro' as const };
    expect(aceptaEvaluaciones(enRegistro, new Date('2027-01-01T00:00:00Z'))).toBe(false);
  });

  it('no acepta evaluaciones si no hay fecha límite', () => {
    expect(aceptaEvaluaciones({ ...base, fechaLimite: null }, new Date())).toBe(false);
  });

  it('avisa en las últimas 24 horas (RF-25)', () => {
    expect(cierraPronto(base, new Date('2027-01-10T08:00:00-06:00'))).toBe(true);
    expect(cierraPronto(base, new Date('2027-01-08T08:00:00-06:00'))).toBe(false);
  });

  it('no avisa si ya cerró', () => {
    expect(cierraPronto(base, new Date('2027-01-11T08:00:00-06:00'))).toBe(false);
  });

  it('permite vincular cuenta en Registro', () => {
    expect(aceptaVinculacion({ ...base, fase: 'registro' })).toBe(true);
    expect(aceptaVinculacion({ ...base, fase: 'borrador' })).toBe(false);
  });
});

describe('eventoVencido (NUEVO-04)', () => {
  const cerrado = { fase: 'cerrado' as const, cerradoEn: new Date('2027-01-31T12:00:00Z') };

  it('no vence antes de 6 meses', () => {
    expect(eventoVencido(cerrado, new Date('2027-07-31T11:59:59Z'))).toBe(false);
  });

  it('vence justo a los 6 meses de calendario', () => {
    expect(eventoVencido(cerrado, new Date('2027-07-31T12:00:00Z'))).toBe(true);
    expect(eventoVencido(cerrado, new Date('2028-01-01T00:00:00Z'))).toBe(true);
  });

  it('un evento que no está cerrado nunca vence', () => {
    const enEvaluacion = {
      fase: 'evaluacion' as const,
      cerradoEn: new Date('2020-01-01T00:00:00Z'),
    };
    expect(eventoVencido(enEvaluacion, new Date('2030-01-01T00:00:00Z'))).toBe(false);
  });

  it('un cerrado sin fecha de cierre no vence (no se puede saber)', () => {
    expect(
      eventoVencido({ fase: 'cerrado', cerradoEn: null }, new Date('2030-01-01T00:00:00Z')),
    ).toBe(false);
  });
});
