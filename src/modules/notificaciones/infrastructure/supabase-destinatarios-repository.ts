import 'server-only';
import type { ClienteSupabase } from '@/shared/lib/supabase/server';
import type { Destinatario, DestinatariosRepository } from '../domain/correo';

/**
 * Los correos viven en auth.users, que el cliente no puede leer. La RPC destinatarios_correo
 * (security definer) los entrega SOLO si quien llama es admin del evento.
 * El cron no tiene sesión de admin: usa destinatarios_de_evento, que solo la secret key ejecuta.
 */
export class SupabaseDestinatariosRepository implements DestinatariosRepository {
  constructor(
    private readonly db: ClienteSupabase,
    private readonly funcion:
      'destinatarios_correo' | 'destinatarios_de_evento' = 'destinatarios_correo',
  ) {}

  async listar(eventoId: string, soloPendientes: boolean): Promise<Destinatario[]> {
    const { data, error } = await this.db.rpc(this.funcion, {
      p_evento: eventoId,
      p_solo_pendientes: soloPendientes,
    });
    if (error) throw new Error(error.message);
    return data.map((f) => ({ nombre: f.nombre, correo: f.correo, pendientes: f.pendientes }));
  }
}
