import 'server-only';
import type { ClienteSupabase } from '@/shared/lib/supabase/server';

export interface EntradaVisible {
  id: number;
  accion: string;
  actor: string;
  eventoId: string | null;
  detalle: Record<string, unknown>;
  fecha: Date;
}

/** Acciones que hace el cron con la secret key: no hay una persona detrás (actor vacío). */
const ACCIONES_DEL_SISTEMA = new Set(['correo.recordatorio_24h', 'correo.registro_tardio']);

/**
 * CQRS ligero: lectura directa para pantallas, sin pasar por el Repository (que solo escribe).
 * RLS (historial_select) ya filtra: un admin no ve el historial de eventos en los que participó.
 */
export async function listarHistorial(
  db: ClienteSupabase,
  filtro: { eventoId?: string; soloAdmins?: boolean; limite?: number } = {},
): Promise<EntradaVisible[]> {
  let consulta = db
    .from('historial_acciones')
    .select('id, accion, actor_correo, evento_id, detalle, creado_en')
    .order('creado_en', { ascending: false })
    .limit(filtro.limite ?? 50);
  if (filtro.eventoId) consulta = consulta.eq('evento_id', filtro.eventoId);
  if (filtro.soloAdmins) consulta = consulta.like('accion', 'admin.%');

  const { data, error } = await consulta;
  if (error) throw new Error(error.message);
  return data.map((f) => ({
    id: f.id,
    accion: f.accion,
    // Sin actor = lo hizo el sistema (el cron usa la secret key, no hay sesión de persona).
    actor: f.actor_correo ?? (ACCIONES_DEL_SISTEMA.has(f.accion) ? 'Sistema' : 'Desconocido'),
    eventoId: f.evento_id,
    detalle:
      typeof f.detalle === 'object' && f.detalle && !Array.isArray(f.detalle) ? f.detalle : {},
    fecha: new Date(f.creado_en),
  }));
}
