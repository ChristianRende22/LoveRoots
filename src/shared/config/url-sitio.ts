/**
 * URL pública de la app (enlaces en los correos). NEXT_PUBLIC_SITE_URL es opcional para que un
 * build nunca se caiga por no tenerla (pasaba en los Preview de Vercel).
 *
 * Orden: NEXT_PUBLIC_SITE_URL > en producción de Vercel, el dominio de producción > URL del
 * despliegue de Vercel (previews) > dominio de producción > http://localhost:3000.
 *
 * Las VERCEL_* no son NEXT_PUBLIC: solo existen en el servidor. Hoy esta URL solo se usa ahí
 * (contenedor.ts). El botón de Google usa window.location.origin y no depende de esto.
 */
export interface FuenteUrlSitio {
  NEXT_PUBLIC_SITE_URL?: string;
  VERCEL_ENV?: string;
  VERCEL_URL?: string;
  VERCEL_PROJECT_PRODUCTION_URL?: string;
}

export const URL_SITIO_LOCAL = 'http://localhost:3000';

/** Vercel da los dominios sin protocolo ("app.vercel.app"). */
function conProtocolo(host: string): string {
  return /^https?:\/\//.test(host) ? host : `https://${host}`;
}

function limpio(v: string | undefined): string | undefined {
  const t = v?.trim();
  return t ? t : undefined;
}

export function resolverUrlSitio(fuente: FuenteUrlSitio): string {
  const explicita = limpio(fuente.NEXT_PUBLIC_SITE_URL);
  if (explicita) return explicita.replace(/\/+$/, '');

  const produccion = limpio(fuente.VERCEL_PROJECT_PRODUCTION_URL);
  const despliegue = limpio(fuente.VERCEL_URL);
  const host =
    fuente.VERCEL_ENV === 'production' ? (produccion ?? despliegue) : (despliegue ?? produccion);
  return host ? conProtocolo(host).replace(/\/+$/, '') : URL_SITIO_LOCAL;
}
