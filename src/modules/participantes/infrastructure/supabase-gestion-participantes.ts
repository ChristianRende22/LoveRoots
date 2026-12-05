import 'server-only';
import { err, ok, type Result } from '@/shared/domain/result';
import type { ClienteSupabase } from '@/shared/lib/supabase/server';
import type {
  ErrorGuardarRepo,
  GestionParticipantesRepository,
  ParticipanteAdmin,
} from '../domain/gestion-participantes';
import type { FilaImportable } from '../domain/participante-repository';

const CODIGOS: readonly ErrorGuardarRepo[] = [
  'EVENTO_CERRADO',
  'NO_ENCONTRADO',
  'CARNET_VINCULADO',
  'GRUPO_BLOQUEADO_POR_ENVIOS',
];

/** Todo pasa por RPC de Postgres: los permisos y reglas viven en la base, no en el cliente. */
export class SupabaseGestionParticipantes implements GestionParticipantesRepository {
  constructor(private readonly db: ClienteSupabase) {}

  async listar(eventoId: string): Promise<ParticipanteAdmin[]> {
    const { data, error } = await this.db.rpc('listar_participantes_admin', { p_evento: eventoId });
    if (error) throw new Error(error.message);
    return data.map((f) => ({
      id: f.id,
      carnet: f.carnet,
      nombre: f.nombre,
      grupo: f.grupo,
      vinculado: f.vinculado,
      esLider: f.es_lider ?? false,
      tieneEnvios: f.tiene_envios,
    }));
  }

  async guardar(
    eventoId: string,
    id: string | null,
    datos: FilaImportable,
  ): Promise<Result<string, ErrorGuardarRepo>> {
    const { data, error } = await this.db.rpc('guardar_participante', {
      p_evento: eventoId,
      p_id: id,
      p_carnet: datos.carnet,
      p_nombre: datos.nombre,
      p_grupo: datos.grupo,
    });
    if (error) {
      if (error.code === '23505') return err('CARNET_DUPLICADO');
      const codigo = CODIGOS.find((c) => error.message.includes(c));
      if (codigo) return err(codigo);
      throw new Error(error.message);
    }
    return ok(data);
  }

  async eliminar(id: string): Promise<void> {
    const { error } = await this.db.rpc('eliminar_participante', { p_id: id });
    if (error) throw new Error(error.message);
  }

  async asignarLider(id: string): Promise<void> {
    const { error } = await this.db.rpc('asignar_lider', { p_participante: id });
    if (error) throw new Error(error.message);
  }
}
