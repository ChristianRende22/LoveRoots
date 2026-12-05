'use server';

import { redirect } from 'next/navigation';
import { loginDesarrolloActivo } from '@/shared/config/login-desarrollo';
import { crearClienteServidor } from '@/shared/lib/supabase/server';

export type EstadoLoginDev = { error?: string };

/**
 * Login de desarrollo (cuentas demo del seed). Un server action es un endpoint público,
 * así que se vuelve a revisar el candado aquí: esconder el formulario no basta.
 */
export async function entrarDesarrollo(
  _previo: EstadoLoginDev,
  datos: FormData,
): Promise<EstadoLoginDev> {
  if (!loginDesarrolloActivo()) return { error: 'No disponible.' };
  const supabase = await crearClienteServidor();
  const { error } = await supabase.auth.signInWithPassword({
    email: String(datos.get('correo') ?? ''),
    password: String(datos.get('contrasena') ?? ''),
  });
  if (error) return { error: 'Correo o contraseña incorrectos.' };
  redirect('/');
}
