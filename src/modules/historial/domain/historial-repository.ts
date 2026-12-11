/**
 * NUEVO-03: historial de acciones de admins (fecha, admin y acción).
 * El actor NO se pasa aquí: la base de datos lo toma de la sesión (auth.uid()),
 * así nadie puede registrar una acción a nombre de otro.
 */
export type AccionHistorial =
  | 'evento.crear'
  | 'evento.editar'
  | 'evento.cambiar_fase'
  | 'evento.eliminar'
  | 'participante.agregar'
  | 'participante.eliminar'
  | 'admin.agregar'
  | 'admin.quitar'
  | 'admin.hacer_dueno'
  | 'admin.quitar_dueno'
  | 'correo.apertura'
  | 'correo.recordatorio'
  | 'correo.recordatorio_24h'
  | 'correo.registro_tardio'
  | 'participantes.importar'
  | 'participante.editar'
  | 'participante.cambiar_grupo'
  | 'grupo.asignar_lider'
  | 'lider.reclamar'
  | 'lider.ceder'
  | 'entrega.subir'
  | 'exportar.csv';

export interface EntradaHistorial {
  accion: AccionHistorial;
  eventoId: string | null;
  /** Solo valores JSON simples: se guarda en una columna jsonb. */
  detalle: Record<string, string | number | boolean | null>;
}

export interface HistorialRepository {
  registrar(entrada: EntradaHistorial): Promise<void>;
}
