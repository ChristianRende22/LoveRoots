'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import {
  MENSAJES_AGREGAR_ADMIN,
  MENSAJES_CAMBIAR_ROL,
  MENSAJES_QUITAR_ADMIN,
} from '@/modules/administradores/ui/mensajes';
import { obtenerContenedor } from '@/server/contenedor';
import { requerirDueno } from '@/server/guardias';

export type EstadoAdmin = { error?: string; exito?: string };

export async function agregarAdministrador(
  _previo: EstadoAdmin,
  datos: FormData,
): Promise<EstadoAdmin> {
  await requerirDueno();
  const { agregarAdministrador } = await obtenerContenedor();
  const r = await agregarAdministrador.ejecutar({
    correo: String(datos.get('correo') ?? ''),
    carnet: String(datos.get('carnet') ?? ''),
  });
  if (!r.ok) return { error: MENSAJES_AGREGAR_ADMIN[r.error] };
  revalidatePath('/admin/administradores');
  return { exito: `${r.value.correo} ya tiene acceso. Podrá entrar con ese correo de Google.` };
}

export async function quitarAdministrador(
  _previo: EstadoAdmin,
  datos: FormData,
): Promise<EstadoAdmin> {
  await requerirDueno();
  const { quitarAdministrador } = await obtenerContenedor();
  const r = await quitarAdministrador.ejecutar(String(datos.get('id') ?? ''));
  if (!r.ok) return { error: MENSAJES_QUITAR_ADMIN[r.error] };
  revalidatePath('/admin/administradores');
  return { exito: 'Acceso quitado.' };
}

/** Hace dueño a un admin (`dueno=si`) o vuelve admin a un dueño (`dueno=no`). Solo dueños. */
export async function cambiarRolDueno(_previo: EstadoAdmin, datos: FormData): Promise<EstadoAdmin> {
  const yo = await requerirDueno();
  const { cambiarRolDueno } = await obtenerContenedor();
  const esDueno = datos.get('dueno') === 'si';
  const r = await cambiarRolDueno.ejecutar({ id: String(datos.get('id') ?? ''), esDueno });
  if (!r.ok) return { error: MENSAJES_CAMBIAR_ROL[r.error] };
  revalidatePath('/admin', 'layout');
  // Si me quité el rol a mí mismo, esta pantalla ya no es para mí.
  if (!esDueno && r.value.correo === yo.correo.toLowerCase()) redirect('/admin');
  return {
    exito: esDueno ? `${r.value.correo} ahora es dueño.` : `${r.value.correo} ahora es admin.`,
  };
}
