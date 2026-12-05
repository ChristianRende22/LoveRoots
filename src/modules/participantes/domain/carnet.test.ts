import { describe, expect, it } from 'vitest';
import { Carnet } from './carnet';

describe('Carnet (Value Object)', () => {
  it('acepta exactamente 8 dígitos', () => {
    const r = Carnet.crear('20230418');
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.value.valor).toBe('20230418');
  });

  it('quita espacios de los extremos', () => {
    const r = Carnet.crear('  20230418 ');
    expect(r.ok && r.value.valor).toBe('20230418');
  });

  it.each([
    ['2023041', 'menos de 8'],
    ['202304181', 'más de 8'],
    ['2023-0418', 'con guion'],
    ['2023O418', 'con letra O en vez de cero'],
    ['2023 0418', 'con espacio en medio'],
  ])('rechaza %s (%s)', (entrada) => {
    expect(Carnet.crear(entrada)).toEqual({ ok: false, error: 'CARNET_FORMATO_INVALIDO' });
  });

  it('distingue vacío de formato inválido para dar un mensaje claro', () => {
    expect(Carnet.crear('   ')).toEqual({ ok: false, error: 'CARNET_VACIO' });
  });

  it('compara por valor, no por referencia', () => {
    const a = Carnet.crear('20230418');
    const b = Carnet.crear('20230418');
    expect(a.ok && b.ok && a.value.equals(b.value)).toBe(true);
  });
});
