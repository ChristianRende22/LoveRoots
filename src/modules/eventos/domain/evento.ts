import { estadoDeFase, type NombreFase } from './fase';

/** Entidad Evento: un proceso de reclutamiento con sus participantes, grupos y evaluaciones (NUEVO-04). */
export interface Evento {
  readonly id: string;
  readonly nombre: string;
  readonly descripcion: string | null;
  readonly fase: NombreFase;
  /** Puede ser null en Borrador; es obligatoria para pasar a Evaluación. */
  readonly fechaLimite: Date | null;
  /** Fecha límite de entrega del PDF del grupo (NUEVO-09). Opcional. */
  readonly fechaLimitePdf: Date | null;
}

/** Lo mínimo para preguntar por fechas y fase (así el inicio del participante no necesita el Evento completo). */
export type PlazoEvento = Pick<Evento, 'fase' | 'fechaLimite'>;

const VEINTICUATRO_HORAS_MS = 24 * 60 * 60 * 1000;

/**
 * RF-06 y RF-25: se evalúa solo con el evento en Evaluación Y antes de la fecha límite.
 * `ahora` se recibe por parámetro (no se usa new Date() adentro) para que los tests
 * puedan controlar el tiempo sin trucos.
 */
export function aceptaEvaluaciones(evento: PlazoEvento, ahora: Date): boolean {
  if (!estadoDeFase(evento.fase).permiteEvaluar) return false;
  if (evento.fechaLimite === null) return false;
  return ahora.getTime() <= evento.fechaLimite.getTime();
}

export function aceptaVinculacion(evento: Evento): boolean {
  return estadoDeFase(evento.fase).permiteVincularCuenta;
}

/** RF-25: aviso visible en las últimas 24 horas antes del cierre (sin contador permanente). */
export function cierraPronto(evento: PlazoEvento, ahora: Date): boolean {
  if (!aceptaEvaluaciones(evento, ahora) || evento.fechaLimite === null) return false;
  return evento.fechaLimite.getTime() - ahora.getTime() <= VEINTICUATRO_HORAS_MS;
}
