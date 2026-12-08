import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/shared/config/env', () => ({
  env: {
    NEXT_PUBLIC_SUPABASE_URL: 'https://proyecto.supabase.co',
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'llave',
    NEXT_PUBLIC_SITE_URL: 'https://otro-dominio.test',
  },
}));

type OpcionesCookies = {
  cookies: {
    getAll: () => { name: string; value: string }[];
    setAll: (
      c: { name: string; value: string; options: object }[],
      h: Record<string, string>,
    ) => void;
  };
};

const intercambio = vi.fn();
let opcionesRecibidas: OpcionesCookies | undefined;

vi.mock('@supabase/ssr', () => ({
  createServerClient: (_url: string, _llave: string, opciones: OpcionesCookies) => {
    opcionesRecibidas = opciones;
    return { auth: { exchangeCodeForSession: intercambio } };
  },
}));

const { GET } = await import('./route');

function pedir(query: string, cookies = '') {
  return new NextRequest(`https://love-roots-plum.vercel.app/auth/callback${query}`, {
    headers: cookies ? { cookie: cookies } : {},
  });
}

beforeEach(() => {
  intercambio.mockReset();
  opcionesRecibidas = undefined;
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('GET /auth/callback', () => {
  it('con un code válido, pone las cookies de sesión en el redirect a "/"', async () => {
    intercambio.mockImplementation(async () => {
      // Lo que hace Supabase: lee el verifier y escribe la sesión (y borra el verifier).
      opcionesRecibidas!.cookies.setAll(
        [
          {
            name: 'sb-proyecto-auth-token',
            value: 'sesion',
            options: { path: '/', sameSite: 'lax' },
          },
          {
            name: 'sb-proyecto-auth-token-code-verifier',
            value: '',
            options: { path: '/', maxAge: 0 },
          },
        ],
        { 'Cache-Control': 'private, no-store' },
      );
      return { error: null };
    });

    const res = await GET(pedir('?code=abc', 'sb-proyecto-auth-token-code-verifier=v1'));

    expect(intercambio).toHaveBeenCalledWith('abc');
    // El cliente vio el code_verifier que mandó el navegador.
    expect(opcionesRecibidas!.cookies.getAll()).toContainEqual({
      name: 'sb-proyecto-auth-token-code-verifier',
      value: 'v1',
    });
    expect(res.status).toBe(307);
    expect(res.headers.get('location')).toBe('https://love-roots-plum.vercel.app/');
    expect(res.cookies.get('sb-proyecto-auth-token')?.value).toBe('sesion');
    expect(res.headers.get('set-cookie')).toContain('sb-proyecto-auth-token-code-verifier=;');
    expect(res.headers.get('cache-control')).toBe('private, no-store');
  });

  it('si el intercambio falla, registra el error real y manda a /login?motivo=intercambio', async () => {
    intercambio.mockResolvedValue({
      error: {
        message: 'invalid flow state, no valid flow state found',
        code: 'flow_state_not_found',
        status: 404,
      },
    });

    const res = await GET(pedir('?code=abc'));

    expect(res.headers.get('location')).toBe(
      'https://love-roots-plum.vercel.app/login?motivo=intercambio',
    );
    expect(console.error).toHaveBeenCalledWith(
      '[auth/callback] exchangeCodeForSession falló',
      expect.objectContaining({ codigo: 'flow_state_not_found', hayCodeVerifier: false }),
    );
  });

  it('si Google devuelve error, no intenta el intercambio y lo registra', async () => {
    const res = await GET(pedir('?error=access_denied&error_description=cancelado'));

    expect(intercambio).not.toHaveBeenCalled();
    expect(res.headers.get('location')).toBe(
      'https://love-roots-plum.vercel.app/login?motivo=google',
    );
    expect(console.error).toHaveBeenCalledWith(
      '[auth/callback] el proveedor devolvió un error',
      expect.objectContaining({ error: 'access_denied', error_description: 'cancelado' }),
    );
  });

  it('ante bad_code_verifier borra la cookie del verifier viejo', async () => {
    intercambio.mockResolvedValue({
      error: {
        message: 'code challenge does not match previously saved code verifier',
        code: 'bad_code_verifier',
        status: 400,
      },
    });

    const res = await GET(pedir('?code=abc', 'sb-proyecto-auth-token-code-verifier=viejo'));

    expect(res.headers.get('location')).toBe(
      'https://love-roots-plum.vercel.app/login?motivo=intercambio',
    );
    const borrada = res.cookies.get('sb-proyecto-auth-token-code-verifier');
    expect(borrada?.value).toBe('');
    expect(borrada?.maxAge).toBe(0);
  });

  it('si falla, borra también la sesión vieja para que el reintento empiece limpio', async () => {
    intercambio.mockResolvedValue({
      error: {
        message: 'PKCE code verifier not found in storage',
        code: 'pkce_code_verifier_not_found',
      },
    });

    const res = await GET(
      pedir('?code=abc', 'sb-proyecto-auth-token.0=viejo; sb-proyecto-auth-token.1=viejo; otra=1'),
    );

    expect(res.cookies.get('sb-proyecto-auth-token.0')?.maxAge).toBe(0);
    expect(res.cookies.get('sb-proyecto-auth-token.1')?.maxAge).toBe(0);
    expect(res.cookies.get('otra')).toBeUndefined();
  });

  it('sin code ni error manda a /login?motivo=sin_codigo', async () => {
    const res = await GET(pedir(''));
    expect(res.headers.get('location')).toBe(
      'https://love-roots-plum.vercel.app/login?motivo=sin_codigo',
    );
  });
});
