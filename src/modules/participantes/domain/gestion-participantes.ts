import type { Result } from '@/shared/domain/result';
import type { FilaImportable } from './participante-repository';

/** Fila de la tabla "Participantes" del panel admin. */
export interface ParticipanteAdmin {
  readonly id: string;
  readonly carnet: string;
  readonly nombre: string;
  readonly grupo: number;
  /** Ya entró con Google y vinculó su carnet. */
  readonly vinculado: boolean;
  readonly esLider: boolean;
  /** Dio o recibió al menos una evaluación: ya no se le puede cambiar de grupo. */
  readonly tieneEnvios: boolean;
}

export type ErrorGuardarRepo =
  | 'EVENTO_CERRADO'
  | 'NO_ENCONTRADO'
  | 'CARNET_VINCULADO'
  | 'CARNET_DUPLICADO'
  | 'GRUPO_BLOQUEADO_POR_ENVIOS';

/**
 * Repository separado del de participante (Interface Segregation): el participante solo
 * vincula su carnet; estas operaciones son del panel admin y tienen otros permisos.
 */
export interface GestionParticipantesRepository {
  listar(eventoId: string): Promise<ParticipanteAdmin[]>;
  /** id null = agregar. Devuelve el id guardado. Crea el grupo si no existe. */
  guardar(
    eventoId: string,
    id: string | null,
    datos: FilaImportable,
  ): Promise<Result<string, ErrorGuardarRepo>>;
  eliminar(id: string): Promise<void>;
  asignarLider(id: string): Promise<void>;
}

/** Minúsculas y sin tildes: "jose" encuentra a "José". */
function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}

/**
 * Filtro de la tabla (búsqueda por nombre o carnet + filtro por grupo).
 * Función pura en el dominio: se prueba sin React y se puede usar en servidor o cliente.
 */
export function filtrarParticipantes(
  lista: readonly ParticipanteAdmin[],
  texto: string,
  grupo: number | null,
): ParticipanteAdmin[] {
  const buscado = normalizar(texto);
  return lista.filter(
    (p) =>
      (grupo === null || p.grupo === grupo) &&
      (buscado === '' || normalizar(p.nombre).includes(buscado) || p.carnet.includes(buscado)),
  );
}
