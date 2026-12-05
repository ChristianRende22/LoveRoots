import { describe, expect, it } from 'vitest';
import { esNombreFase, estadoDeFase, puedeTransicionar } from './fase';

describe('Fases del evento (State)', () => {
  it('sigue el orden Borrador > Registro > Evaluación > Cerrado', () => {
    expect(puedeTransicionar('borrador', 'registro')).toBe(true);
    expect(puedeTransicionar('registro', 'evaluacion')).toBe(true);
    expect(puedeTransicionar('evaluacion', 'cerrado')).toBe(true);
  });

  it('no permite saltarse fases', () => {
    expect(puedeTransicionar('borrador', 'evaluacion')).toBe(false);
    expect(puedeTransicionar('borrador', 'cerrado')).toBe(false);
    expect(puedeTransicionar('registro', 'cerrado')).toBe(false);
  });

  it('permite reabrir un evento cerrado (RF-24) pero no volver a Registro', () => {
    expect(puedeTransicionar('cerrado', 'evaluacion')).toBe(true);
    expect(puedeTransicionar('cerrado', 'registro')).toBe(false);
  });

  it('no permite quedarse en la misma fase como "transición"', () => {
    expect(puedeTransicionar('registro', 'registro')).toBe(false);
  });

  it('solo Registro y Evaluación permiten vincular cuenta', () => {
    expect(estadoDeFase('borrador').permiteVincularCuenta).toBe(false);
    expect(estadoDeFase('registro').permiteVincularCuenta).toBe(true);
    expect(estadoDeFase('evaluacion').permiteVincularCuenta).toBe(true);
    expect(estadoDeFase('cerrado').permiteVincularCuenta).toBe(false);
  });

  it('solo Borrador y Registro permiten importar la lista', () => {
    expect(estadoDeFase('borrador').permiteImportar).toBe(true);
    expect(estadoDeFase('registro').permiteImportar).toBe(true);
    expect(estadoDeFase('evaluacion').permiteImportar).toBe(false);
  });

  it('valida nombres de fase que vienen de la base de datos', () => {
    expect(esNombreFase('evaluacion')).toBe(true);
    expect(esNombreFase('Evaluación')).toBe(false);
  });
});
