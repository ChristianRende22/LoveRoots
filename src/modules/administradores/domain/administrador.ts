import type { Result } from '@/shared/domain/result';

/** Admin o dueño (NUEVO-06). `vinculado` = ya entró al menos una vez con Google. */
export interface Administrador {
  readonly id: string;
  readonly nombre: string | null;
  readonly correo: string;
  readonly carnet: string;
  readonly esDueno: boolean;
  readonly agregadoEn: Date;
  readonly vinculado: boolean;
}

export type ErrorAgregarRepo = 'CORREO_DUPLICADO' | 'CARNET_DUPLICADO';
/** La base rechaza dejar la app sin dueños (RPC cambiar_rol_dueno). */
export type ErrorCambiarRolRepo = 'ULTIMO_DUENO';

export interface AdministradorRepository {
  listar(): Promise<Administrador[]>;
  obtener(id: string): Promise<Administrador | null>;
  agregar(datos: {
    correo: string;
    carnet: string;
  }): Promise<Result<Administrador, ErrorAgregarRepo>>;
  quitar(id: string): Promise<void>;
  cambiarRolDueno(id: string, esDueno: boolean): Promise<Result<void, ErrorCambiarRolRepo>>;
}

const FORMATO_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Normaliza el correo (minúsculas, sin espacios): la base compara contra el correo del JWT de
 * Google, que siempre viene en minúsculas. Sin esto, "Ana@Gmail.com" nunca sería reconocida.
 */
export function normalizarCorreo(entrada: string): string | null {
  const correo = entrada.trim().toLowerCase();
  return FORMATO_CORREO.test(correo) ? correo : null;
}
