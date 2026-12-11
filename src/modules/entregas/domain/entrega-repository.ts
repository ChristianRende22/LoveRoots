import type { Result } from '@/shared/domain/result';
import type {
  ErrorEntrega,
  FilaEntregaAdmin,
  MiembroEquipo,
  VersionAnterior,
  VersionEntrega,
} from './entrega';

/**
 * Puerto de la entrega de PDF por grupo (NUEVO-09). Agrupa lo que hace falta de la base y del
 * bucket privado; el dominio no sabe que existe Supabase Storage.
 */
export interface EntregaRepository {
  /** Mi grupo (vacío si no participo en el evento). */
  equipo(eventoId: string): Promise<MiembroEquipo[]>;
  /** Versiones del PDF de mi grupo, la vigente primero. */
  versiones(eventoId: string): Promise<VersionEntrega[]>;
  /** Admin: un grupo por fila con su líder y su PDF vigente. */
  listarAdmin(eventoId: string): Promise<FilaEntregaAdmin[]>;
  /** Admin: versiones reemplazadas de todos los grupos, la más reciente primero. */
  anterioresAdmin(eventoId: string): Promise<VersionAnterior[]>;

  reclamarLiderazgo(eventoId: string): Promise<Result<void, ErrorEntrega>>;
  cederLiderazgo(eventoId: string, nuevoId: string): Promise<Result<void, ErrorEntrega>>;

  /** Permiso para que el navegador suba directo al bucket (evita el límite de ~4.5 MB de Vercel). */
  crearPermisoSubida(ruta: string): Promise<Result<{ token: string }, ErrorEntrega>>;
  /** null si el archivo no existe en el bucket. */
  leerArchivo(ruta: string): Promise<Uint8Array | null>;
  /** Devuelve la ruta del archivo reemplazado (para borrarlo) o null si era la primera entrega. */
  registrar(
    eventoId: string,
    ruta: string,
    nombreOriginal: string,
  ): Promise<Result<string | null, ErrorEntrega>>;
  /** Mejor esfuerzo: si el permiso o la red fallan, el archivo huérfano queda sin romper nada. */
  borrarArchivo(ruta: string): Promise<void>;
  /**
   * URL firmada de corta duración que descarga el PDF con el nombre estándar
   * (Grupo4_Evento.pdf), o null si no existe o no tiene permiso.
   */
  urlDescarga(entregaId: string): Promise<string | null>;
}
