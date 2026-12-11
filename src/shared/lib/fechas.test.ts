import { describe, expect, it } from 'vitest';
import {
  aInputLocal,
  desdeInputLocal,
  formatearFechaCorta,
  formatearFechaLimite,
  textoCierre,
} from './fechas';

describe('fechas', () => {
  it('interpreta el datetime-local como hora de El Salvador', () => {
    expect(desdeInputLocal('2027-01-10T23:59')?.toISOString()).toBe('2027-01-11T05:59:00.000Z');
  });

  it('rechaza valores vacíos o con otro formato', () => {
    expect(desdeInputLocal('')).toBeNull();
    expect(desdeInputLocal('10/01/2027')).toBeNull();
  });

  it('formatea en español y en hora local', () => {
    expect(formatearFechaLimite(new Date('2027-01-11T05:59:00Z'))).toBe(
      'domingo, 10 de enero, 23:59\u00a0h',
    );
  });

  it('aInputLocal es el inverso de desdeInputLocal (ida y vuelta)', () => {
    const fecha = desdeInputLocal('2027-01-10T23:59');
    expect(aInputLocal(fecha)).toBe('2027-01-10T23:59');
    expect(aInputLocal(null)).toBe('');
  });

  it('formatea la fecha corta en hora local (cambia de día respecto a UTC)', () => {
    expect(formatearFechaCorta(new Date('2026-12-05T03:00:00Z'))).toMatch(/4 dic.* 2026/);
  });

  it('textoCierre dice hoy o mañana según el día en El Salvador', () => {
    const cierre = new Date('2027-01-11T05:59:00Z'); // 10 ene 23:59 en El Salvador
    expect(textoCierre(cierre, new Date('2027-01-10T15:00:00Z'))).toBe(
      'La evaluación cierra hoy a las 23:59 h',
    );
    // 9 ene 20:00 local = 10 ene 02:00 UTC: en UTC sería "hoy", pero localmente es "mañana".
    expect(textoCierre(cierre, new Date('2027-01-10T02:00:00Z'))).toBe(
      'La evaluación cierra mañana a las 23:59 h',
    );
  });
});
