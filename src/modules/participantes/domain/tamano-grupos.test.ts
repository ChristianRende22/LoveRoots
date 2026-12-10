import { describe, expect, it } from 'vitest';
import { gruposDeTamanoRaro } from './tamano-grupos';

const grupo = (numero: number, integrantes: number) => Array<number>(integrantes).fill(numero);

describe('gruposDeTamanoRaro (RF-22)', () => {
  it('marca el grupo que se aleja 2 o más del tamaño más común', () => {
    const personas = [...grupo(1, 6), ...grupo(2, 6), ...grupo(3, 6), ...grupo(7, 2)];
    expect(gruposDeTamanoRaro(personas)).toEqual([{ grupo: 7, integrantes: 2, tamanoTipico: 6 }]);
  });

  it('no marca una diferencia de 1 (grupos impares por una persona)', () => {
    expect(gruposDeTamanoRaro([...grupo(1, 6), ...grupo(2, 6), ...grupo(3, 5)])).toEqual([]);
  });

  it('no marca nada con un solo grupo ni sin personas', () => {
    expect(gruposDeTamanoRaro(grupo(1, 9))).toEqual([]);
    expect(gruposDeTamanoRaro([])).toEqual([]);
  });

  it('en empate de frecuencia toma como típico el tamaño mayor', () => {
    const personas = [...grupo(1, 6), ...grupo(2, 4)];
    expect(gruposDeTamanoRaro(personas)).toEqual([{ grupo: 2, integrantes: 4, tamanoTipico: 6 }]);
  });

  it('devuelve las advertencias ordenadas por número de grupo', () => {
    const personas = [
      ...grupo(9, 1),
      ...grupo(1, 6),
      ...grupo(2, 6),
      ...grupo(3, 6),
      ...grupo(4, 9),
    ];
    expect(gruposDeTamanoRaro(personas).map((a) => a.grupo)).toEqual([4, 9]);
  });
});
