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

/** Quien recibe el aviso de registro tardío: además de lo que le falta, cuántos llegaron. */
export interface DestinatarioNuevos extends Destinatario {
  /** Compañeros que se registraron en su grupo desde que completó. */
  nuevos: number;
}

/** Un aviso ya agrupado: UNA persona, de UN evento, con el total de recién llegados. */
export interface AvisoRegistroTardio {
  eventoId: string;
  destinatario: DestinatarioNuevos;
}

/**
 * Cola de avisos por registro tardío (NUEVO-07, momento 2). `reclamar` la vacía y devuelve un
 * aviso por persona, ya agrupado: nadie recibe un correo por cada compañero que llega.
 */
export interface AvisosRegistroTardioRepository {
  reclamar(): Promise<AvisoRegistroTardio[]>;
}

/**
 * Eventos a los que hay que recordar que el cierre está cerca (NUEVO-07, momento 3).
 * `reclamar` los devuelve Y los marca como avisados en un solo paso: si el cron se ejecuta dos
 * veces a la vez, cada evento sale una sola vez y nadie recibe el correo duplicado.
 */
export interface EventosPorCerrarRepository {
  reclamar(): Promise<string[]>;
}
