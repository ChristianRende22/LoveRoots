import 'server-only';
import { err, ok, type Result } from '@/shared/domain/result';
import type { ClienteSupabase } from '@/shared/lib/supabase/server';
import type { Carnet } from '../domain/carnet';
import type {
  ErrorVinculacionRepo,
  FilaImportable,
  ParticipanteRepository,
  VistaPreviaParticipante,
} from '../domain/participante-repository';

const ERRORES_VINCULACION: readonly ErrorVinculacionRepo[] = [
  'CARNET_NO_ENCONTRADO',
  'CARNET_YA_VINCULADO',
  'CUENTA_YA_VINCULADA',
];

/** Implementación con funciones RPC de Postgres (ver supabase/migrations). */
export class SupabaseParticipanteRepository implements ParticipanteRepository {
  constructor(private readonly db: ClienteSupabase) {}

  async vistaPrevia(eventoId: string, carnet: Carnet): Promise<VistaPreviaParticipante | null> {
    const { data, error } = await this.db.rpc('vista_previa_carnet', {
      p_evento: eventoId,
      p_carnet: carnet.valor,
    });
    if (error) throw new Error(error.message);
    const fila = data?.[0];
    return fila ? { nombre: fila.nombre, grupo: fila.grupo, yaVinculado: fila.ya_vinculado } : null;
  }

  async vincular(eventoId: string, carnet: Carnet): Promise<Result<void, ErrorVinculacionRepo>> {
    const { data, error } = await this.db.rpc('vincular_carnet', {
      p_evento: eventoId,
      p_carnet: carnet.valor,
    });
    if (error) throw new Error(error.message);
    if (data === 'OK') return ok(undefined);
    const codigo = ERRORES_VINCULACION.find((e) => e === data);
    if (codigo) return err(codigo);
    throw new Error(`Respuesta inesperada de vincular_carnet: ${String(data)}`);
  }

  async importar(eventoId: string, filas: FilaImportable[]): Promise<number> {
    const { data, error } = await this.db.rpc('importar_participantes', {
      p_evento: eventoId,
      // FilaImportable es JSON plano; el spread lo convierte a un objeto indexable para el tipo Json.
      p_filas: filas.map((f) => ({ ...f })),
    });
    if (error) throw new Error(error.message);
    return Number(data);
  }
}
