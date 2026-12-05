import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
const { crearEnviadorCorreo } = await import('./fabrica-enviador');
const { ConsolaEnviador } = await import('./consola-enviador');
const { GmailSmtpEnviador } = await import('./gmail-smtp-enviador');

describe('crearEnviadorCorreo', () => {
  it('usa la consola si falta alguna variable de Gmail', () => {
    expect(crearEnviadorCorreo({})).toBeInstanceOf(ConsolaEnviador);
    expect(crearEnviadorCorreo({ GMAIL_USUARIO: 'x@gmail.com' })).toBeInstanceOf(ConsolaEnviador);
  });

  it('usa Gmail cuando están las dos (acepta la contraseña con los espacios que muestra Google)', () => {
    const e = crearEnviadorCorreo({
      GMAIL_USUARIO: 'x@gmail.com',
      GMAIL_APP_PASSWORD: 'abcd efgh ijkl mnop',
    });
    expect(e).toBeInstanceOf(GmailSmtpEnviador);
  });
});
