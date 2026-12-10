import 'server-only';
import { esNombreFase, type NombreFase } from '@/modules/eventos/domain/fase';
import type { ClienteSupabase } from '@/shared/lib/supabase/server';

/**
 * Consultas de solo lectura para pantallas (lado "query" de un CQRS ligero).
 * Leer datos para mostrar no tiene reglas de negocio, así que no pasa por un caso de uso:
 * meter un caso de uso que solo hace "return repo.leer()" sería ceremonia sin valor.
 * Las escrituras (comandos) sí van SIEMPRE por casos de uso.
 */
export interface MiInscripcion {
  participanteId: string;
  eventoId: string;
  eventoNombre: string;
  fase: NombreFase;
  fechaLimite: Date | null;
  /** NUEVO-09: fecha límite de entrega del PDF del grupo (null = el evento no la pide). */
  fechaLimitePdf: Date | null;
  grupo: number;
  avisoAceptado: boolean;
}

interface FilaInscripcion {
  id: string;
  evento_id: string;
  aviso_aceptado_en: string | null;
  grupos: { numero: number } | null;
  eventos: {
    nombre: string;
    fase: string;
    fecha_limite: string | null;
    fecha_limite_pdf: string | null;
  } | null;
}

/** Inscripción vigente del usuario: la del evento no cerrado más reciente. */
export async function obtenerMiInscripcion(
  db: ClienteSupabase,
  userId: string,
): Promise<MiInscripcion | null> {
  const { data, error } = await db
    .from('participantes')
    // `grupos!participantes_grupo_id_evento_id_fkey`: hay dos FKs entre participantes y grupos
    // (el grupo del participante y grupos.lider_id), así que PostgREST necesita saber cuál usar.
    .select(
      'id, evento_id, aviso_aceptado_en, grupos!participantes_grupo_id_evento_id_fkey(numero), eventos(nombre, fase, fecha_limite, fecha_limite_pdf)',
    )
    .eq('user_id', userId)
    .order('creado_en', { ascending: false })
    .returns<FilaInscripcion[]>();
  if (error) throw new Error(error.message);

  const vigente = data.find((f) => f.eventos && f.eventos.fase !== 'cerrado') ?? data[0];
  if (!vigente?.eventos || !vigente.grupos || !esNombreFase(vigente.eventos.fase)) return null;

  return {
    participanteId: vigente.id,
    eventoId: vigente.evento_id,
    eventoNombre: vigente.eventos.nombre,
    fase: vigente.eventos.fase,
    fechaLimite: vigente.eventos.fecha_limite ? new Date(vigente.eventos.fecha_limite) : null,
    fechaLimitePdf: vigente.eventos.fecha_limite_pdf
      ? new Date(vigente.eventos.fecha_limite_pdf)
      : null,
    grupo: vigente.grupos.numero,
    avisoAceptado: vigente.aviso_aceptado_en !== null,
  };
}

export interface Companero {
  id: string;
  nombre: string;
  soyYo: boolean;
  yaEvaluado: boolean;
}

/** RF-07: integrantes registrados del grupo (yo primero). */
export async function listarCompaneros(
  db: ClienteSupabase,
  eventoId: string,
): Promise<Companero[]> {
  const { data, error } = await db.rpc('mis_companeros', { p_evento: eventoId });
  if (error) throw new Error(error.message);
  return (data ?? []).map((f) => ({
    id: f.participante_id,
    nombre: f.nombre,
    soyYo: f.soy_yo,
    yaEvaluado: f.ya_evaluado,
  }));
}

export async function aceptarAvisoPrivacidad(db: ClienteSupabase, eventoId: string): Promise<void> {
  const { error } = await db.rpc('aceptar_aviso_privacidad', { p_evento: eventoId });
  if (error) throw new Error(error.message);
}
