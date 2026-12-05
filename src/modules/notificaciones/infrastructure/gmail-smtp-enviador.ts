import 'server-only';
import nodemailer, { type Transporter } from 'nodemailer';
import type { Correo, EnviadorCorreo } from '../domain/correo';

/**
 * Adaptador real: Gmail por SMTP con contraseña de aplicación (decisión técnica: ~500 correos/día,
 * sin dominio propio). `pool: true` reutiliza la conexión para enviar varios seguidos.
 * La contraseña de aplicación NO es la contraseña de la cuenta: se genera en
 * Cuenta de Google > Seguridad > Contraseñas de aplicaciones (requiere verificación en 2 pasos).
 */
export class GmailSmtpEnviador implements EnviadorCorreo {
  private readonly transporte: Transporter;

  constructor(
    private readonly usuario: string,
    contrasenaApp: string,
  ) {
    this.transporte = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      pool: true,
      maxConnections: 1,
      auth: { user: usuario, pass: contrasenaApp },
    });
  }

  async enviar(correo: Correo): Promise<void> {
    await this.transporte.sendMail({
      from: { name: 'LoveRoots', address: this.usuario },
      to: correo.para,
      subject: correo.asunto,
      text: correo.texto,
      html: correo.html,
    });
  }
}
