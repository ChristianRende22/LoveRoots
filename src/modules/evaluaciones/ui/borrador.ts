import type { EntradaEvaluacion } from '../domain/evaluacion';

/**
 * Borrador local (diseño v2: "Borrador guardado en este dispositivo").
 * Se guarda en localStorage, NUNCA en el servidor: así un borrador a medias no cuenta como
 * envío ni lo ve nadie más. Se borra al enviar.
 * Recibe el Storage por parámetro para poder probarlo sin navegador.
 */
export interface AlmacenSimple {
  getItem(clave: string): string | null;
  setItem(clave: string, valor: string): void;
  removeItem(clave: string): void;
}

const VERSION = 1;

export const claveBorrador = (eventoId: string, evaluadoId: string) =>
  `loveroots:borrador:v${VERSION}:${eventoId}:${evaluadoId}`;

export function guardarBorrador(
  almacen: AlmacenSimple,
  clave: string,
  entrada: EntradaEvaluacion,
): boolean {
  try {
    almacen.setItem(clave, JSON.stringify(entrada));
    return true;
  } catch {
    // Modo privado de Safari o almacenamiento lleno: no se rompe el formulario.
    return false;
  }
}

/** Lee el borrador y lo valida en forma; si está corrupto o es de otra versión, se ignora. */
export function leerBorrador(almacen: AlmacenSimple, clave: string): EntradaEvaluacion | null {
  try {
    const crudo = almacen.getItem(clave);
    if (!crudo) return null;
    const datos: unknown = JSON.parse(crudo);
    if (typeof datos !== 'object' || datos === null) return null;
    const d = datos as Record<string, unknown>;
    if (typeof d.fortalezas !== 'string' || typeof d.mejoras !== 'string') return null;
    if (typeof d.notas !== 'object' || d.notas === null) return null;
    const notas: EntradaEvaluacion['notas'] = {};
    for (const [k, v] of Object.entries(d.notas as Record<string, unknown>)) {
      if (typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= 10) {
        (notas as Record<string, number>)[k] = v;
      }
    }
    return { notas, fortalezas: d.fortalezas, mejoras: d.mejoras };
  } catch {
    return null;
  }
}

export function borrarBorrador(almacen: AlmacenSimple, clave: string): void {
  try {
    almacen.removeItem(clave);
  } catch {
    /* nada que hacer */
  }
}
