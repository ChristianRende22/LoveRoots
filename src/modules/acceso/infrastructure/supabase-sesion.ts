import 'server-only';
import type { ClienteSupabase } from '@/shared/lib/supabase/server';
import type { Rol, UsuarioActual } from '../domain/usuario';

/**
 * Escapa un valor para un filtro .or() de PostgREST (comillas dobles + backslash).
 * Sin esto, un correo con coma o paréntesis podría alterar el filtro (inyección de filtro).
 */
function valorFiltro(valor: string): string {
  return `"${valor.replace(/["\\]/g, '\\$&')}"`;
}

/** Lee el usuario de la sesión y su rol. Devuelve null si no hay sesión válida. */
export async function leerUsuarioActual(supabase: ClienteSupabase): Promise<UsuarioActual | null> {
  // getClaims valida el JWT (firma y expiración) en vez de confiar en la cookie.
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims) return null;

  const claims = data.claims;
  const metadata = (claims.user_metadata ?? {}) as { full_name?: string; name?: string };
  const correo = typeof claims.email === 'string' ? claims.email : '';

  const nombre = metadata.full_name ?? metadata.name ?? correo;

  // Admins se agregan por correo antes de que entren (NUEVO-06). RLS deja leer la propia fila
  // por user_id, o todas si es_admin() (que también reconoce por correo).
  const { data: admin } = await supabase
    .from('administradores')
    .select('es_dueno, user_id, nombre')
    .or(`user_id.eq.${claims.sub},correo.eq.${valorFiltro(correo.toLowerCase())}`)
    .limit(1)
    .maybeSingle();

  // Primer ingreso de un admin: se enlaza su cuenta y su nombre de Google. Solo una vez,
  // para no escribir en la base en cada request.
  if (admin && (admin.user_id === null || admin.nombre === null)) {
    await supabase.rpc('registrar_ingreso_admin', { p_nombre: nombre });
  }

  const rol: Rol = admin ? (admin.es_dueno ? 'dueno' : 'admin') : 'participante';
  return { id: claims.sub, correo, nombre, rol };
}
