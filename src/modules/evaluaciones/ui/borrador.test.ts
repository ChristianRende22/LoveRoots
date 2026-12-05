import { describe, expect, it } from 'vitest';
import {
  borrarBorrador,
  claveBorrador,
  guardarBorrador,
  leerBorrador,
  type AlmacenSimple,
} from './borrador';

class Memoria implements AlmacenSimple {
  datos = new Map<string, string>();
  getItem = (k: string) => this.datos.get(k) ?? null;
  setItem = (k: string, v: string) => void this.datos.set(k, v);
  removeItem = (k: string) => void this.datos.delete(k);
}

const clave = claveBorrador('e1', 'p2');
const entrada = { notas: { comunicacion: 8 }, fortalezas: 'Hola', mejoras: '' };

describe('borrador local', () => {
  it('guarda, lee y borra', () => {
    const m = new Memoria();
    expect(guardarBorrador(m, clave, entrada)).toBe(true);
    expect(leerBorrador(m, clave)).toEqual(entrada);
    borrarBorrador(m, clave);
    expect(leerBorrador(m, clave)).toBeNull();
  });

  it('ignora borradores corruptos y notas inválidas', () => {
    const m = new Memoria();
    m.setItem(clave, '{no es json');
    expect(leerBorrador(m, clave)).toBeNull();
    m.setItem(
      clave,
      JSON.stringify({ notas: { comunicacion: 99, empatia: 5 }, fortalezas: 'a', mejoras: 'b' }),
    );
    expect(leerBorrador(m, clave)).toEqual({
      notas: { empatia: 5 },
      fortalezas: 'a',
      mejoras: 'b',
    });
  });

  it('si el almacenamiento falla, no lanza', () => {
    const roto: AlmacenSimple = {
      getItem: () => {
        throw new Error('bloqueado');
      },
      setItem: () => {
        throw new Error('lleno');
      },
      removeItem: () => {},
    };
    expect(guardarBorrador(roto, clave, entrada)).toBe(false);
    expect(leerBorrador(roto, clave)).toBeNull();
  });

  it('cada evento y persona tiene su propio borrador', () => {
    expect(claveBorrador('e1', 'p2')).not.toBe(claveBorrador('e1', 'p3'));
  });
});
