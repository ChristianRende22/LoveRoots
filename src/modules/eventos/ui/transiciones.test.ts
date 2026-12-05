import { describe, expect, it } from 'vitest';
import { NOMBRES_FASE, estadoDeFase } from '../domain/fase';
import { textoTransicion } from './transiciones';

describe('textoTransicion', () => {
  it('toda transición permitida por el State tiene texto y consecuencia', () => {
    for (const desde of NOMBRES_FASE) {
      for (const hacia of estadoDeFase(desde).siguientes) {
        const t = textoTransicion(desde, hacia);
        expect(t.boton.length).toBeGreaterThan(0);
        expect(t.consecuencia.length).toBeGreaterThan(20);
      }
    }
  });

  it('distingue reabrir (Cerrado a Evaluación) de abrir por primera vez', () => {
    expect(textoTransicion('cerrado', 'evaluacion').boton).toBe('Reabrir evaluación');
    expect(textoTransicion('registro', 'evaluacion').boton).toBe('Pasar a Evaluación');
  });
});
