import { err, type Result } from '@/shared/domain/result';
import type { EventoRepository } from '@/modules/eventos/domain/evento-repository';
import type { HistorialRepository } from '@/modules/historial/domain/historial-repository';
import type {
  ErrorGuardarRepo,
  GestionParticipantesRepository,
} from '../domain/gestion-participantes';
import { validarImportacion, type ErrorFila } from '../domain/validacion-importacion';

export type ErrorGuardarParticipante =
  'EVENTO_NO_EXISTE' | Exclude<ErrorFila, 'CARNET_REPETIDO'> | ErrorGuardarRepo;

export interface EntradaParticipante {
  /** null = agregar uno nuevo (alguien que faltó en el Excel). */
  id: string | null;
  carnet: string;
  nombre: string;
  grupo: string;
}

/**
 * Caso de uso: agregar o editar un participante a mano (correcciones puntuales, RF-22).
 * Reutiliza validarImportacion con una sola fila: las reglas de carnet, nombre y grupo
 * son exactamente las del Excel, sin copiarlas (DRY).
 * Las reglas que dependen del estado de la base (evento cerrado, carnet vinculado, grupo con
 * envíos) las garantiza Postgres en guardar_participante y su trigger; aquí solo se traducen.
 */
export class GuardarParticipante {
  constructor(
    private readonly eventos: EventoRepository,
    private readonly gestion: GestionParticipantesRepository,
    private readonly historial: HistorialRepository,
  ) {}

  async ejecutar(
    eventoId: string,
    entrada: EntradaParticipante,
  ): Promise<Result<string, ErrorGuardarParticipante>> {
    const evento = await this.eventos.obtener(eventoId);
    if (!evento) return err('EVENTO_NO_EXISTE');

    const revision = validarImportacion([{ numeroFila: 1, ...entrada }]);
    const primerError = revision.filas[0]?.errores[0];
    const fila = revision.validas[0];
    if (primerError && primerError !== 'CARNET_REPETIDO') return err(primerError);
    if (!fila) return err('CARNET_FORMATO_INVALIDO');

    const r = await this.gestion.guardar(eventoId, entrada.id, fila);
    if (!r.ok) return r;
    await this.historial.registrar({
      accion: entrada.id ? 'participante.editar' : 'participante.agregar',
      eventoId,
      detalle: { carnet: fila.carnet, nombre: fila.nombre, grupo: fila.grupo },
    });
    return r;
  }
}

/** Caso de uso: eliminar (solo dueños; lo revisa la RPC). Borra también sus evaluaciones. */
export class EliminarParticipante {
  constructor(
    private readonly gestion: GestionParticipantesRepository,
    private readonly historial: HistorialRepository,
  ) {}

  async ejecutar(eventoId: string, participante: { id: string; carnet: string; nombre: string }) {
    await this.gestion.eliminar(participante.id);
    await this.historial.registrar({
      accion: 'participante.eliminar',
      eventoId,
      detalle: { carnet: participante.carnet, nombre: participante.nombre },
    });
  }
}

/** Caso de uso: marcar líder del grupo (NUEVO-09: quien sube el PDF). Reemplaza al líder anterior. */
export class AsignarLider {
  constructor(
    private readonly gestion: GestionParticipantesRepository,
    private readonly historial: HistorialRepository,
  ) {}

  async ejecutar(eventoId: string, participante: { id: string; nombre: string; grupo: number }) {
    await this.gestion.asignarLider(participante.id);
    await this.historial.registrar({
      accion: 'grupo.asignar_lider',
      eventoId,
      detalle: { nombre: participante.nombre, grupo: participante.grupo },
    });
  }
}
