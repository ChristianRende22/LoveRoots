import { describe, expect, it } from 'vitest';
import { esAdministrador, iniciales } from './usuario';

describe('usuario', () => {
  it('saca dos iniciales', () => {
    expect(iniciales('Ana López')).toBe('AL');
    expect(iniciales('  valeria   gómez díaz ')).toBe('VG');
    expect(iniciales('Mateo')).toBe('M');
  });

  it('ignora paréntesis y símbolos al inicio de una palabra', () => {
    expect(iniciales('Christian (Dueño demo)')).toBe('CD');
    expect(iniciales('¡Ñandú! 123')).toBe('Ñ');
  });

  it('dueño y admin son administradores; participante no', () => {
    const base = { id: '1', correo: 'a@b.c', nombre: 'A' };
    expect(esAdministrador({ ...base, rol: 'dueno' })).toBe(true);
    expect(esAdministrador({ ...base, rol: 'admin' })).toBe(true);
    expect(esAdministrador({ ...base, rol: 'participante' })).toBe(false);
  });
});
