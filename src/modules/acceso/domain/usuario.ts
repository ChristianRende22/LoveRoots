/** RF-03: dos niveles de administración (admin y dueño). Quien no es admin es participante. */
export type Rol = 'dueno' | 'admin' | 'participante';

export interface UsuarioActual {
  id: string;
  correo: string;
  nombre: string;
  rol: Rol;
}

export const esAdministrador = (u: UsuarioActual): boolean =>
  u.rol === 'admin' || u.rol === 'dueno';

/** Iniciales para el avatar del header ("Ana López" -> "AL"). */
export function iniciales(nombre: string): string {
  // Solo palabras que empiezan con letra: "Christian (Dueño demo)" -> "CD", no "C(".
  return nombre
    .trim()
    .split(/\s+/)
    .map((parte) => parte.replace(/^[^\p{L}]+/u, ''))
    .filter((parte) => parte.length > 0)
    .slice(0, 2)
    .map((parte) => parte.charAt(0).toUpperCase())
    .join('');
}
