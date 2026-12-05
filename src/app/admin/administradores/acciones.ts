'use server';

import { revalidatePath } from 'next/cache';
import {
  MENSAJES_AGREGAR_ADMIN,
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
