import 'server-only';
import { redirect } from 'next/navigation';
import { esAdministrador, type UsuarioActual } from '@/modules/acceso/domain/usuario';
import { obtenerUsuarioActual } from './contenedor';

/**
 * Guardias de autorización para pantallas y server actions.
 * Cada server action DEBE llamar una: un server action es un endpoint público,
 * no basta con esconder el botón en la UI.
 */
export async function requerirSesion(): Promise<UsuarioActual> {
  const usuario = await obtenerUsuarioActual();
  if (!usuario) redirect('/login');
  return usuario;
}

export async function requerirAdmin(): Promise<UsuarioActual> {
  const usuario = await requerirSesion();
  if (!esAdministrador(usuario)) redirect('/');
  return usuario;
}

/** RF-26 / NUEVO-06: solo dueños (eliminar eventos y participantes, gestionar admins). */
export async function requerirDueno(): Promise<UsuarioActual> {
  const usuario = await requerirAdmin();
  if (usuario.rol !== 'dueno') redirect('/admin');
  return usuario;
}
