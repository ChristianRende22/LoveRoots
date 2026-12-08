import { describe, expect, it } from 'vitest';
import {
  esCookieCodeVerifier,
  mensajeErrorLogin,
  reencaminarRetornoOAuth,
  urlCallback,
} from './oauth';

describe('urlCallback', () => {
  it('arma el callback desde el origen real', () => {
    expect(urlCallback('https://love-roots-plum.vercel.app')).toBe(
      'https://love-roots-plum.vercel.app/auth/callback',
    );
  });

  it('no duplica la barra si el origen termina en /', () => {
    expect(urlCallback('http://localhost:3000/')).toBe('http://localhost:3000/auth/callback');
  });
});

describe('reencaminarRetornoOAuth', () => {
  it('manda un code que cayó en "/" al callback', () => {
    const destino = reencaminarRetornoOAuth(new URL('https://app.test/?code=abc'));
    expect(destino?.toString()).toBe('https://app.test/auth/callback?code=abc');
  });

  it('manda un error de Google al callback con su descripción', () => {
    const destino = reencaminarRetornoOAuth(
      new URL('https://app.test/?error=access_denied&error_description=No+gracias&otro=1'),
    );
    expect(destino?.pathname).toBe('/auth/callback');
    expect(destino?.searchParams.get('error')).toBe('access_denied');
    expect(destino?.searchParams.get('error_description')).toBe('No gracias');
    expect(destino?.searchParams.has('otro')).toBe(false);
  });

  it('solo actúa en "/": ni el callback, ni /login, ni rutas sin code', () => {
    expect(reencaminarRetornoOAuth(new URL('https://app.test/auth/callback?code=abc'))).toBeNull();
    expect(reencaminarRetornoOAuth(new URL('https://app.test/login?error=google'))).toBeNull();
    expect(reencaminarRetornoOAuth(new URL('https://app.test/inicio?x=1'))).toBeNull();
  });
});

describe('mensajeErrorLogin', () => {
  it('traduce los códigos conocidos y usa uno genérico para los demás', () => {
    expect(mensajeErrorLogin(null)).toBeNull();
    expect(mensajeErrorLogin('google')).toMatch(/Google/);
    expect(mensajeErrorLogin('cualquier-cosa')).toBe(mensajeErrorLogin('intercambio'));
  });
});

describe('esCookieCodeVerifier', () => {
  it('reconoce solo la cookie del verifier de Supabase', () => {
    expect(esCookieCodeVerifier('sb-abc-auth-token-code-verifier')).toBe(true);
    expect(esCookieCodeVerifier('sb-abc-auth-token')).toBe(false);
    expect(esCookieCodeVerifier('otra-code-verifier')).toBe(false);
  });
});
