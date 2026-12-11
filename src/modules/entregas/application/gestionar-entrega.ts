import { err, ok, type Result } from '@/shared/domain/result';
import type { EventoRepository } from '@/modules/eventos/domain/evento-repository';
import { entregaAbierta, esPdf, MAX_BYTES_PDF, type ErrorEntrega } from '../domain/entrega';
import type { EntregaRepository } from '../domain/entrega-repository';

/** "Quiero ser líder". La base resuelve la carrera: si dos confirman a la vez, gana uno. */
export class ReclamarLiderazgo {
  constructor(private readonly entregas: EntregaRepository) {}
  ejecutar(eventoId: string) {
    return this.entregas.reclamarLiderazgo(eventoId);
  }
}

/** El líder elige a quién cede el cargo (alguien de su grupo que ya vinculó su cuenta). */
export class CederLiderazgo {
  constructor(private readonly entregas: EntregaRepository) {}
  ejecutar(eventoId: string, nuevoId: string) {
    return this.entregas.cederLiderazgo(eventoId, nuevoId);
  }
}

/**
 * Paso 1 de subir: el servidor revisa que quien pide sea el líder y que la entrega esté abierta,
 * y entrega la ruta y el permiso para que el navegador suba directo al bucket.
 */
export class PrepararSubida {
  constructor(
    private readonly eventos: EventoRepository,
    private readonly entregas: EntregaRepository,
    private readonly reloj: () => Date = () => new Date(),
    private readonly nuevoId: () => string = () => crypto.randomUUID(),
  ) {}

  async ejecutar(eventoId: string): Promise<Result<{ ruta: string; token: string }, ErrorEntrega>> {
    const evento = await this.eventos.obtener(eventoId);
    if (!evento || !entregaAbierta(evento, this.reloj())) return err('ENTREGA_CERRADA');

    const yo = (await this.entregas.equipo(eventoId)).find((m) => m.soyYo);
    if (!yo) return err('NO_AUTORIZADO');
    if (!yo.esLider) return err('NO_ES_LIDER');

    const ruta = `${eventoId}/${yo.grupoId}/${this.nuevoId()}.pdf`;
    const permiso = await this.entregas.crearPermisoSubida(ruta);
    if (!permiso.ok) return permiso;
    return ok({ ruta, token: permiso.value.token });
  }
}

/**
 * Paso 2: el archivo ya está en el bucket. Se revisa lo que el navegador no puede garantizar
 * (que sean bytes de PDF y el tamaño real) y recién entonces se vuelve la versión vigente.
 * Si algo falla, el archivo subido se borra para no gastar almacenamiento.
 */
export class ConfirmarSubida {
  constructor(private readonly entregas: EntregaRepository) {}

  async ejecutar(
    eventoId: string,
    ruta: string,
    nombreOriginal: string,
  ): Promise<Result<void, ErrorEntrega>> {
    const bytes = await this.entregas.leerArchivo(ruta);
    if (bytes === null) return err('ARCHIVO_NO_ENCONTRADO');
    if (bytes.length > MAX_BYTES_PDF) {
      await this.entregas.borrarArchivo(ruta);
      return err('ARCHIVO_INVALIDO');
    }
    if (!esPdf(bytes)) {
      await this.entregas.borrarArchivo(ruta);
      return err('NO_ES_PDF');
    }

    const registro = await this.entregas.registrar(eventoId, ruta, nombreOriginal);
    if (!registro.ok) {
      await this.entregas.borrarArchivo(ruta);
      return registro;
    }
    // Se conserva solo el registro de la versión anterior, no su archivo (almacenamiento gratis limitado).
    // El historial ('entrega.subir') lo escribe la propia función registrar_entrega en la base.
    if (registro.value) await this.entregas.borrarArchivo(registro.value);
    return ok(undefined);
  }
}
