import { describe, expect, it } from 'vitest';
import { loginDesarrolloActivo } from './login-desarrollo';

describe('loginDesarrolloActivo', () => {
  it('solo se activa en desarrollo y con Supabase local', () => {
    expect(loginDesarrolloActivo('development', 'http://127.0.0.1:54321')).toBe(true);
    expect(loginDesarrolloActivo('development', 'http://localhost:54321')).toBe(true);
  });

  it('nunca en producción ni contra la nube', () => {
    expect(loginDesarrolloActivo('production', 'http://127.0.0.1:54321')).toBe(false);
    expect(loginDesarrolloActivo('development', 'https://abc.supabase.co')).toBe(false);
    expect(loginDesarrolloActivo('test', 'http://127.0.0.1:54321')).toBe(false);
    expect(loginDesarrolloActivo('development', 'no-es-url')).toBe(false);
  });
});
