import { describe, expect, it } from 'vitest';
import { cabeceraCronValida } from './autorizacion-cron';

const secreto = 'una-clave-larga-de-prueba-123456';

describe('cabeceraCronValida', () => {
  it('acepta exactamente "Bearer <secreto>"', () => {
    expect(cabeceraCronValida(`Bearer ${secreto}`, secreto)).toBe(true);
  });

  it('rechaza sin cabecera, con otra clave o sin la palabra Bearer', () => {
    expect(cabeceraCronValida(null, secreto)).toBe(false);
    expect(cabeceraCronValida('', secreto)).toBe(false);
    expect(cabeceraCronValida('Bearer otra-clave', secreto)).toBe(false);
    expect(cabeceraCronValida(secreto, secreto)).toBe(false);
    expect(cabeceraCronValida(`bearer ${secreto}`, secreto)).toBe(false);
  });

  it('rechaza una clave que solo empieza igual', () => {
    expect(cabeceraCronValida(`Bearer ${secreto}x`, secreto)).toBe(false);
    expect(cabeceraCronValida(`Bearer ${secreto.slice(0, -1)}`, secreto)).toBe(false);
  });
});
