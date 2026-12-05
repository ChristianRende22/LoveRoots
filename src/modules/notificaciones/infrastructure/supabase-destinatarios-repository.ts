import 'server-only';
import type { ClienteSupabase } from '@/shared/lib/supabase/server';
import type { Destinatario, DestinatariosRepository } from '../domain/correo';

/**
 * Los correos viven en auth.users, que el cliente no puede leer. La RPC destinatarios_correo
 * (security definer) los entrega SOLO si quien llama es admin del evento.
 */
export class SupabaseDestinatariosRepository implements DestinatariosRepository {
  constructor(private readonly db: ClienteSupabase) {}

  async listar(eventoId: string, soloPendientes: boolean): Promise<Destinatario[]> {
    const { data, error } = await this.db.rpc('destinatarios_correo', {
      p_evento: eventoId,
      p_solo_pendientes: soloPendientes,
    });
    if (error) throw new Error(error.message);
    return data.map((f) => ({ nombre: f.nombre, correo: f.correo, pendientes: f.pendientes }));
  }
}
