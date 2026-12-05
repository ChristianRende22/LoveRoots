import 'server-only';
import type { EnviadorCorreo } from '../domain/correo';
import { ConsolaEnviador } from './consola-enviador';
import { GmailSmtpEnviador } from './gmail-smtp-enviador';

/**
 * Simple Factory: decide el adaptador según el entorno, en un solo lugar.
 * Sin las dos variables de Gmail se usa la consola (nunca falla el deploy por no tener correo).
 * Las variables NO llevan NEXT_PUBLIC_: así Next nunca las manda al navegador.
 */
export function crearEnviadorCorreo(
  entorno: Readonly<Record<string, string | undefined>> = process.env,
): EnviadorCorreo {
  const usuario = entorno['GMAIL_USUARIO']?.trim();
  const contrasena = entorno['GMAIL_APP_PASSWORD']?.replaceAll(' ', '');
  if (usuario && contrasena) return new GmailSmtpEnviador(usuario, contrasena);
  return new ConsolaEnviador();
}
