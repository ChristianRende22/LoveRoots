'use server';

import { revalidatePath } from 'next/cache';
import { MENSAJES_ENTREGA } from '@/modules/entregas/ui/mensajes';
import { obtenerContenedor } from '@/server/contenedor';
import { requerirSesion } from '@/server/guardias';

export type EstadoEntrega = { error?: string; exito?: string };

/** "Quiero ser líder": un server action es un endpoint público, por eso pide sesión aquí. */
export async function reclamarLiderazgo(
  _previo: EstadoEntrega,
  datos: FormData,
): Promise<EstadoEntrega> {
  await requerirSesion();
  const eventoId = String(datos.get('eventoId') ?? '');
  const { reclamarLiderazgo } = await obtenerContenedor();
  const r = await reclamarLiderazgo.ejecutar(eventoId);
  revalidatePath('/inicio');
  if (!r.ok) return { error: MENSAJES_ENTREGA[r.error] };
  return { exito: 'Ahora eres la persona líder de tu grupo.' };
}

export async function cederLiderazgo(
  _previo: EstadoEntrega,
  datos: FormData,
): Promise<EstadoEntrega> {
  await requerirSesion();
  const eventoId = String(datos.get('eventoId') ?? '');
  const nuevoId = String(datos.get('nuevoId') ?? '');
  if (!nuevoId) return { error: 'Elige a quién le cedes el liderazgo.' };
  const { cederLiderazgo } = await obtenerContenedor();
  const r = await cederLiderazgo.ejecutar(eventoId, nuevoId);
  revalidatePath('/inicio');
  if (!r.ok) return { error: MENSAJES_ENTREGA[r.error] };
  return { exito: 'Cediste el liderazgo.' };
}

export type PermisoSubida =
  { ok: true; ruta: string; token: string } | { ok: false; error: string };

/** Paso 1 de subir: valida y entrega el permiso para que el navegador suba directo al bucket. */
export async function prepararSubida(eventoId: string): Promise<PermisoSubida> {
  await requerirSesion();
  const { prepararSubida } = await obtenerContenedor();
  const r = await prepararSubida.ejecutar(eventoId);
  if (!r.ok) return { ok: false, error: MENSAJES_ENTREGA[r.error] };
  return { ok: true, ...r.value };
}

/** Paso 2: el archivo ya está en el bucket; se revisan sus bytes y se vuelve la versión vigente. */
export async function confirmarSubida(
  eventoId: string,
  ruta: string,
  nombreOriginal: string,
): Promise<EstadoEntrega> {
  await requerirSesion();
  const { confirmarSubida } = await obtenerContenedor();
  const r = await confirmarSubida.ejecutar(eventoId, ruta, nombreOriginal);
  revalidatePath('/inicio');
  if (!r.ok) return { error: MENSAJES_ENTREGA[r.error] };
  return { exito: 'PDF entregado. Tu grupo ya puede verlo.' };
}
