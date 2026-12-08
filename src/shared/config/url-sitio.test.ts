import { describe, expect, it } from 'vitest';
import { resolverUrlSitio, URL_SITIO_LOCAL } from './url-sitio';

describe('resolverUrlSitio', () => {
  it('usa NEXT_PUBLIC_SITE_URL cuando está, sin la barra final', () => {
    expect(
      resolverUrlSitio({
        NEXT_PUBLIC_SITE_URL: 'https://loveroots.app/',
        VERCEL_ENV: 'preview',
        VERCEL_URL: 'loveroots-abc.vercel.app',
      }),
    ).toBe('https://loveroots.app');
  });

  it('en un Preview de Vercel sin la variable usa la URL del despliegue', () => {
    expect(
      resolverUrlSitio({
        NEXT_PUBLIC_SITE_URL: '',
        VERCEL_ENV: 'preview',
        VERCEL_URL: 'loveroots-git-rama.vercel.app',
        VERCEL_PROJECT_PRODUCTION_URL: 'loveroots.vercel.app',
      }),
    ).toBe('https://loveroots-git-rama.vercel.app');
  });

  it('en producción de Vercel prefiere el dominio de producción', () => {
    expect(
      resolverUrlSitio({
        VERCEL_ENV: 'production',
        VERCEL_URL: 'loveroots-xyz123.vercel.app',
        VERCEL_PROJECT_PRODUCTION_URL: 'loveroots.vercel.app',
      }),
    ).toBe('https://loveroots.vercel.app');
  });

  it('si solo hay dominio de producción, lo usa', () => {
    expect(resolverUrlSitio({ VERCEL_PROJECT_PRODUCTION_URL: 'loveroots.vercel.app' })).toBe(
      'https://loveroots.vercel.app',
    );
  });

  it('en local, sin nada, cae en localhost:3000', () => {
    expect(resolverUrlSitio({})).toBe(URL_SITIO_LOCAL);
    expect(resolverUrlSitio({ NEXT_PUBLIC_SITE_URL: '   ', VERCEL_URL: '' })).toBe(URL_SITIO_LOCAL);
  });
});
