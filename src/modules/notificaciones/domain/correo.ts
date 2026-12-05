/** Un correo listo para enviar. Siempre con versión texto: mejora la entrega y la lectura en clientes simples. */
export interface Correo {
  para: string;
  asunto: string;
  html: string;
  texto: string;
}

/**
 * Puerto (patrón Adapter / Ports & Adapters).
 * Los casos de uso dependen de esta interfaz, no de nodemailer ni de Gmail.
 * Smell que evita: acoplar la lógica a un proveedor concreto. Si compran dominio y pasan a
 * Resend (ver decisiones técnicas), se escribe otro adaptador y se cambia UNA línea en el contenedor.
 */
export interface EnviadorCorreo {
  enviar(correo: Correo): Promise<void>;
}

/** Quien recibe un aviso: solo participantes que ya vincularon su cuenta (tienen correo de Google). */
export interface Destinatario {
  nombre: string;
  correo: string;
  /** Evaluaciones que le faltan enviar (incluida su autoevaluación). */
  pendientes: number;
}

export interface DestinatariosRepository {
  listar(eventoId: string, soloPendientes: boolean): Promise<Destinatario[]>;
}
