/**
 * El Salvador usa UTC-6 todo el año (sin horario de verano).
 * Vercel corre en UTC: sin esto, "10 de enero 23:59" se guardaría 6 horas corrido.
 */
export const ZONA_HORARIA = 'America/El_Salvador';
const DESFASE = '-06:00';

/** Convierte el valor de <input type="datetime-local"> ("2027-01-10T23:59") a Date en hora de El Salvador. */
export function desdeInputLocal(valor: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(valor)) return null;
  const fecha = new Date(`${valor}:00${DESFASE}`);
  return Number.isNaN(fecha.getTime()) ? null : fecha;
}

/** "viernes 10 de enero, 23:59 h" */
export function formatearFechaLimite(fecha: Date): string {
  const dia = new Intl.DateTimeFormat('es-SV', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: ZONA_HORARIA,
  }).format(fecha);
  const hora = new Intl.DateTimeFormat('es-SV', {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone: ZONA_HORARIA,
  }).format(fecha);
  return `${dia}, ${hora}\u00a0h`; // espacio duro: la "h" no queda sola en otra línea
}

/**
 * Inverso de desdeInputLocal: Date -> "2027-01-10T23:59" en hora de El Salvador,
 * para precargar <input type="datetime-local"> al editar. Se resta el desfase fijo
 * (UTC-6) en vez de depender de la zona del servidor.
 */
export function aInputLocal(fecha: Date | null): string {
  if (!fecha) return '';
  const local = new Date(fecha.getTime() - 6 * 60 * 60 * 1000);
  return local.toISOString().slice(0, 16);
}

/** "4 dic 2026" para tablas (fecha corta, hora de El Salvador). */
export function formatearFechaCorta(fecha: Date): string {
  return new Intl.DateTimeFormat('es-SV', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: ZONA_HORARIA,
  }).format(fecha);
}

/** Día calendario en El Salvador ("2027-01-10"), para comparar "hoy" y "mañana". */
function diaLocal(fecha: Date): string {
  return new Date(fecha.getTime() - 6 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/**
 * Aviso de las últimas 24 h (RF-25, diseño v2): "La evaluación cierra mañana a las 23:59 h".
 * Dice "hoy" o "mañana" según el día en El Salvador, no en UTC.
 */
export function textoCierre(fechaLimite: Date, ahora: Date): string {
  const hora = new Intl.DateTimeFormat('es-SV', {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone: ZONA_HORARIA,
  }).format(fechaLimite);
  const cuando = diaLocal(fechaLimite) === diaLocal(ahora) ? 'hoy' : 'mañana';
  return `La evaluación cierra ${cuando} a las ${hora} h`;
}
