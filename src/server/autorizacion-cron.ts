import { createHash, timingSafeEqual } from 'node:crypto';

/**
 * ¿La cabecera `Authorization` es la que Vercel manda al cron (`Bearer <CRON_SECRET>`)?
 *
 * Se comparan los hashes (misma longitud siempre) con `timingSafeEqual`, no con `===`: así el
 * tiempo de respuesta no deja adivinar la clave letra por letra.
 */
export function cabeceraCronValida(cabecera: string | null, secreto: string): boolean {
  const recibida = createHash('sha256')
    .update(cabecera ?? '')
    .digest();
  const esperada = createHash('sha256').update(`Bearer ${secreto}`).digest();
  return timingSafeEqual(recibida, esperada);
}
