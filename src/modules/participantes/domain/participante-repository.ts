import type { Result } from '@/shared/domain/result';
import type { Carnet } from './carnet';

/** Lo que ve el participante antes de confirmar "¿Eres Ana López, Grupo 4?" (RF-04). */
export interface VistaPreviaParticipante {
  nombre: string;
  grupo: number;
  yaVinculado: boolean;
}

/** Fila ya validada, lista para guardarse. */
export interface FilaImportable {
  carnet: string;
  nombre: string;
  grupo: number;
}

export type ErrorVinculacionRepo =
  'CARNET_NO_ENCONTRADO' | 'CARNET_YA_VINCULADO' | 'CUENTA_YA_VINCULADA';

/** Repository (puerto). La implementación real usa funciones RPC de Postgres, ver infrastructure/. */
export interface ParticipanteRepository {
  vistaPrevia(eventoId: string, carnet: Carnet): Promise<VistaPreviaParticipante | null>;
  /** Vincula la cuenta de Google de la sesión actual con el carnet, dentro del evento. */
  vincular(eventoId: string, carnet: Carnet): Promise<Result<void, ErrorVinculacionRepo>>;
  /** Guarda todas las filas en UNA transacción: o entran todas o ninguna. Devuelve cuántas entraron. */
  importar(eventoId: string, filas: FilaImportable[]): Promise<number>;
}
