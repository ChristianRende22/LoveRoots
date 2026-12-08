import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/shared/config/env', () => ({
  env: {
    NEXT_PUBLIC_SUPABASE_URL: 'https://proyecto.supabase.co',
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'llave',
  },
}));

const getClaims = vi.fn();
vi.mock('@supabase/ssr', () => ({
  createServerClient: () => ({ auth: { getClaims } }),
}));

const { actualizarSesion } = await import('./proxy-session');

const base = 'https://love-roots-plum.vercel.app';

beforeEach(() => {
  getClaims.mockReset();
  getClaims.mockResolvedValue({ data: null });
});

describe('actualizarSesion', () => {
  it('reencamina un code que Supabase mandó a la Site URL ("/") al callback', async () => {
    const res = await actualizarSesion(new NextRequest(`${base}/?code=abc`));
    expect(res.headers.get('location')).toBe(`${base}/auth/callback?code=abc`);
    expect(getClaims).not.toHaveBeenCalled();
  });

  it('reencamina un error de Google al callback', async () => {
    const res = await actualizarSesion(new NextRequest(`${base}/?error=access_denied`));
    expect(res.headers.get('location')).toBe(`${base}/auth/callback?error=access_denied`);
  });

  it('no reencamina /login?error=... (eso armaba un bucle infinito de redirects)', async () => {
    const res = await actualizarSesion(new NextRequest(`${base}/login?error=google`));
    expect(res.headers.get('location')).toBeNull();
  });

  it('deja pasar /auth/callback sin sesión', async () => {
    const res = await actualizarSesion(new NextRequest(`${base}/auth/callback?code=abc`));
    expect(res.headers.get('location')).toBeNull();
  });

  it('sigue mandando a /login a quien no tiene sesión en una ruta privada', async () => {
    const res = await actualizarSesion(new NextRequest(`${base}/inicio`));
    expect(res.headers.get('location')).toBe(`${base}/login`);
  });
});
