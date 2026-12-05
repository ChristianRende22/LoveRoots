import type { Correo, EnviadorCorreo } from '../domain/correo';

/**
 * Adaptador de desarrollo: no envía nada, solo muestra el correo en la terminal.
 * Se usa cuando faltan las variables de Gmail (en local o en previews), así nadie
 * recibe correos de prueba por accidente.
 */
export class ConsolaEnviador implements EnviadorCorreo {
  async enviar(correo: Correo): Promise<void> {
    console.info(
      `[correo simulado] para=${correo.para} asunto="${correo.asunto}"\n${correo.texto}`,
    );
  }
}
