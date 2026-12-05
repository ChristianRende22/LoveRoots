import { ok, type Result } from '@/shared/domain/result';
import type { HistorialRepository } from '@/modules/historial/domain/historial-repository';
import {
  validarDatosEvento,
  type DatosEvento,
  type ErrorDatosEvento,
} from '../domain/datos-evento';
import type { Evento } from '../domain/evento';
import type { EventoRepository } from '../domain/evento-repository';

/**
 * Caso de uso: crear un evento (siempre nace en Borrador).
 *
 * Patrón: Command / Use Case (una clase = una acción del negocio, método `ejecutar`).
 * Smell que evita: lógica de negocio metida en el server action o en el componente
 * ("Fat Controller"). Así la regla se prueba sin Next y sin Supabase.
 * Las dependencias entran por el constructor (Dependency Injection) y son interfaces.
 */
export class CrearEvento {
  constructor(
    private readonly eventos: EventoRepository,
    private readonly historial: HistorialRepository,
    private readonly reloj: () => Date = () => new Date(),
  ) {}

  async ejecutar(entrada: DatosEvento): Promise<Result<Evento, ErrorDatosEvento>> {
    const datos = validarDatosEvento(entrada, this.reloj());
    if (!datos.ok) return datos;

    const evento = await this.eventos.crear(datos.value);
    await this.historial.registrar({
      accion: 'evento.crear',
      eventoId: evento.id,
      detalle: { nombre: evento.nombre },
    });
    return ok(evento);
  }
}
