'use server';

import { revalidatePath } from 'next/cache';
import { MENSAJES_GUARDAR_PARTICIPANTE } from '@/modules/participantes/ui/mensajes';
import { obtenerContenedor } from '@/server/contenedor';
import { requerirAdmin, requerirDueno } from '@/server/guardias';

export type EstadoParticipante = { error?: string; exito?: string };

/**
 * Busca al participante en el servidor (no se confía en nombre/carnet que mande el navegador:
 * van al historial y deben ser los reales).
 */
async function buscar(eventoId: string, id: string) {
  const { gestion } = await obtenerContenedor();
  return (await gestion.listar(eventoId)).find((p) => p.id === id) ?? null;
}

export async function guardarParticipante(
  _previo: EstadoParticipante,
  datos: FormData,
): Promise<EstadoParticipante> {
  await requerirAdmin();
  const eventoId = String(datos.get('eventoId') ?? '');
  const id = String(datos.get('id') ?? '') || null;
  const { guardarParticipante } = await obtenerContenedor();
  const r = await guardarParticipante.ejecutar(eventoId, {
    id,
    carnet: String(datos.get('carnet') ?? ''),
    nombre: String(datos.get('nombre') ?? ''),
    grupo: String(datos.get('grupo') ?? ''),
  });
  if (!r.ok) return { error: MENSAJES_GUARDAR_PARTICIPANTE[r.error] };
  revalidatePath(`/admin/eventos/${eventoId}`);
  return { exito: id ? 'Cambios guardados.' : 'Participante agregado.' };
}

export async function marcarLider(
  _previo: EstadoParticipante,
  datos: FormData,
): Promise<EstadoParticipante> {
  await requerirAdmin();
  const eventoId = String(datos.get('eventoId') ?? '');
  const participante = await buscar(eventoId, String(datos.get('id') ?? ''));
  if (!participante) return { error: 'Ese participante ya no existe.' };
  const { asignarLider } = await obtenerContenedor();
  await asignarLider.ejecutar(eventoId, participante);
  revalidatePath(`/admin/eventos/${eventoId}`);
  return { exito: `${participante.nombre} es líder del Grupo ${participante.grupo}.` };
}

export async function eliminarParticipante(
  _previo: EstadoParticipante,
  datos: FormData,
): Promise<EstadoParticipante> {
  await requerirDueno(); // la RPC eliminar_participante también lo exige
  const eventoId = String(datos.get('eventoId') ?? '');
  const participante = await buscar(eventoId, String(datos.get('id') ?? ''));
  if (!participante) return { error: 'Ese participante ya no existe.' };
  const { eliminarParticipante } = await obtenerContenedor();
  await eliminarParticipante.ejecutar(eventoId, participante);
  revalidatePath(`/admin/eventos/${eventoId}`);
  return { exito: 'Participante eliminado.' };
}
