import { err, ok, type Result } from '@/shared/domain/result';
import { aceptaVinculacion } from '@/modules/eventos/domain/evento';
import type { EventoRepository } from '@/modules/eventos/domain/evento-repository';
import { Carnet, type ErrorCarnet } from '../domain/carnet';
import type {
  ErrorVinculacionRepo,
  ParticipanteRepository,
  VistaPreviaParticipante,
} from '../domain/participante-repository';

export type ErrorVinculacion =
  ErrorCarnet | ErrorVinculacionRepo | 'EVENTO_NO_EXISTE' | 'EVENTO_NO_ACEPTA_REGISTRO';

/**
 * Casos de uso del primer ingreso (RF-04, RF-05):
 *  1. PrevisualizarCarnet: "¿Eres Ana López, Grupo 4?"
 *  2. VincularCuenta: el participante confirma "Sí, soy yo".
 *
 * Son dos clases y no una con dos métodos por Single Responsibility: cada una cambia por
 * razones distintas (la vista previa podría mostrar más datos sin tocar la vinculación).
 *
 * Defensa en profundidad: la base de datos (función RPC + UNIQUE) vuelve a validar todo.
 * Lo de aquí existe para dar mensajes claros y para que la regla quede probada con tests.
 */
abstract class CasoDeUsoRegistro {
  constructor(
    protected readonly eventos: EventoRepository,
    protected readonly participantes: ParticipanteRepository,
  ) {}

  /** Paso común: el carnet es válido y el evento está en una fase que acepta registro. */
  protected async validarEntrada(
    eventoId: string,
    carnetTexto: string,
  ): Promise<Result<Carnet, ErrorVinculacion>> {
    const carnet = Carnet.crear(carnetTexto);
    if (!carnet.ok) return carnet;

    const evento = await this.eventos.obtener(eventoId);
    if (!evento) return err('EVENTO_NO_EXISTE');
    if (!aceptaVinculacion(evento)) return err('EVENTO_NO_ACEPTA_REGISTRO');
    return carnet;
  }
}

export class PrevisualizarCarnet extends CasoDeUsoRegistro {
  async ejecutar(
    eventoId: string,
    carnetTexto: string,
  ): Promise<Result<VistaPreviaParticipante, ErrorVinculacion>> {
    const carnet = await this.validarEntrada(eventoId, carnetTexto);
    if (!carnet.ok) return carnet;

    const vista = await this.participantes.vistaPrevia(eventoId, carnet.value);
    if (!vista) return err('CARNET_NO_ENCONTRADO');
    if (vista.yaVinculado) return err('CARNET_YA_VINCULADO');
    return ok(vista);
  }
}

export class VincularCuenta extends CasoDeUsoRegistro {
  async ejecutar(eventoId: string, carnetTexto: string): Promise<Result<void, ErrorVinculacion>> {
    const carnet = await this.validarEntrada(eventoId, carnetTexto);
    if (!carnet.ok) return carnet;
    return this.participantes.vincular(eventoId, carnet.value);
  }
}
