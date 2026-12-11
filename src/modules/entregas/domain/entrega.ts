/** NUEVO-09: entrega de un PDF por grupo. Reglas puras, sin base de datos. */

export const MAX_BYTES_PDF = 10 * 1024 * 1024; // 10 MB (también configurado en el bucket)

/** Quién puede subir y qué se muestra de cada integrante del grupo. */
export interface MiembroEquipo {
  readonly id: string;
  readonly grupoId: string;
  readonly nombre: string;
  readonly soyYo: boolean;
  readonly esLider: boolean;
  /** Ya entró con Google: solo ellos pueden recibir el liderazgo. */
  readonly vinculado: boolean;
}

export interface VersionEntrega {
  readonly id: string;
  readonly nombreOriginal: string;
  readonly tamanoBytes: number;
  readonly vigente: boolean;
  readonly creadoEn: Date;
  readonly subidoPor: string | null;
}

/** Una fila de la tabla "Entregas" del admin: un grupo con su líder y su PDF vigente. */
export interface FilaEntregaAdmin {
  readonly grupo: number;
  readonly liderNombre: string | null;
  readonly entrega: {
    readonly id: string;
    readonly nombreOriginal: string;
    readonly tamanoBytes: number;
    readonly subidoPor: string | null;
    readonly subidoEn: Date;
  } | null;
}

/** Versión ya reemplazada, para el historial del admin. Su archivo se borró: solo queda el registro. */
export interface VersionAnterior {
  readonly id: string;
  readonly grupo: number;
  readonly nombreOriginal: string;
  readonly subidoPor: string | null;
  readonly subidoEn: Date;
}

export type ErrorEntrega =
  | 'NO_AUTORIZADO'
  | 'FUERA_DE_FASE'
  | 'YA_HAY_LIDER'
  | 'NO_ES_LIDER'
  | 'DESTINO_INVALIDO'
  | 'ENTREGA_CERRADA'
  | 'NO_ES_PDF'
  | 'ARCHIVO_INVALIDO'
  | 'ARCHIVO_NO_ENCONTRADO'
  | 'RUTA_INVALIDA';

export interface PlazoEntrega {
  readonly fase: string;
  readonly fechaLimitePdf: Date | null;
}

/**
 * Se puede entregar solo en Registro, con fecha límite del PDF puesta y sin vencer.
 * Sin fecha = el evento no pide entrega. Espejo de la función entrega_abierta() de la base.
 */
export function entregaAbierta(evento: PlazoEntrega, ahora: Date): boolean {
  if (evento.fase !== 'registro' || evento.fechaLimitePdf === null) return false;
  return ahora.getTime() <= evento.fechaLimitePdf.getTime();
}

/** ¿El evento pide entrega de PDF? (hay fecha límite y aún no pasó a Evaluación o Cerrado). */
export function pideEntrega(evento: PlazoEntrega): boolean {
  return (
    evento.fechaLimitePdf !== null && (evento.fase === 'registro' || evento.fase === 'borrador')
  );
}

/**
 * Nombre estándar del archivo: Grupo4_Nombre-Del-Evento.pdf (sin espacios ni caracteres raros).
 * La app lo pone al descargar, así el formato se cumple aunque el líder suba "final_v3.pdf".
 */
export function nombreArchivoEntrega(grupo: number, nombreEvento: string): string {
  const evento = nombreEvento
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // quita tildes
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^A-Za-z0-9._-]/g, '')
    .replace(/-{2,}/g, '-')
    .replace(/^[-._]+|[-._]+$/g, '')
    .slice(0, 80);
  return `Grupo${grupo}_${evento || 'evento'}.pdf`;
}

const FIRMA_PDF = [0x25, 0x50, 0x44, 0x46, 0x2d]; // "%PDF-"

/** Revisa los primeros bytes: un .exe renombrado a .pdf no los tiene. */
export function esPdf(bytes: Uint8Array): boolean {
  if (bytes.length < FIRMA_PDF.length) return false;
  return FIRMA_PDF.every((b, i) => bytes[i] === b);
}

export function formatearTamano(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
