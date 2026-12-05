import { describe, expect, it } from 'vitest';
import { leerGrupo } from './selector-grupo';

describe('leerGrupo (filtro ?grupo=)', () => {
  const grupos = [1, 2, 5];
  it('acepta un grupo que existe', () => expect(leerGrupo('2', grupos)).toBe(2));
  it('ignora valores inventados o vacíos', () => {
    expect(leerGrupo('9', grupos)).toBeNull();
    expect(leerGrupo('abc', grupos)).toBeNull();
    expect(leerGrupo(undefined, grupos)).toBeNull();
    expect(leerGrupo('', grupos)).toBeNull();
  });
  it('si viene repetido usa el primero', () => expect(leerGrupo(['5', '1'], grupos)).toBe(5));
});
