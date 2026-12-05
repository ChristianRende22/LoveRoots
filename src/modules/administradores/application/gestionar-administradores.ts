import { err, ok, type Result } from '@/shared/domain/result';
import type { HistorialRepository } from '@/modules/historial/domain/historial-repository';
import { Carnet } from '@/modules/participantes/domain/carnet';
import {
  normalizarCorreo,
  type Administrador,
  type AdministradorRepository,
  type ErrorAgregarRepo,
} from '../domain/administrador';

export type ErrorAgregarAdmin = 'CORREO_INVALIDO' | 'CARNET_INVALIDO' | ErrorAgregarRepo;
export type ErrorQuitarAdmin = 'NO_EXISTE' | 'ES_DUENO';

/**
 * Caso de uso: dar acceso de admin (solo dueños; lo revisa el server action y la política RLS).
 * Se guarda por correo: la persona no necesita haber entrado antes. Al primer login,
 * registrar_ingreso_admin enlaza su cuenta. El carnet sirve para que no vea los eventos
 * en los que participó (participo_en en la base).
 */
export class AgregarAdministrador {
  constructor(
    private readonly admins: AdministradorRepository,
    private readonly historial: HistorialRepository,
  ) {}

  async ejecutar(entrada: {
    correo: string;
    carnet: string;
  }): Promise<Result<Administrador, ErrorAgregarAdmin>> {
    const correo = normalizarCorreo(entrada.correo);
    if (!correo) return err('CORREO_INVALIDO');
    const carnet = Carnet.crear(entrada.carnet);
    if (!carnet.ok) return err('CARNET_INVALIDO');

    const r = await this.admins.agregar({ correo, carnet: carnet.value.valor });
    if (!r.ok) return r;
    await this.historial.registrar({
      accion: 'admin.agregar',
      eventoId: null,
      detalle: { correo },
    });
    return r;
  }
}

/** Caso de uso: quitar acceso. Un dueño no se puede quitar desde la app (evita quedarse sin dueños). */
export class QuitarAdministrador {
  constructor(
    private readonly admins: AdministradorRepository,
    private readonly historial: HistorialRepository,
  ) {}

  async ejecutar(id: string): Promise<Result<void, ErrorQuitarAdmin>> {
    const admin = await this.admins.obtener(id);
    if (!admin) return err('NO_EXISTE');
    if (admin.esDueno) return err('ES_DUENO');
    await this.admins.quitar(id);
    await this.historial.registrar({
      accion: 'admin.quitar',
      eventoId: null,
      detalle: { correo: admin.correo },
    });
    return ok(undefined);
  }
}
