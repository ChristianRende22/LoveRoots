import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { io } from 'next/cache';
import { cookies } from 'next/headers';
import { env } from '@/shared/config/env';
import type { Database } from './database.types';

/**
 * Cliente de Supabase para Server Components, Server Actions y Route Handlers.
 * Usa la sesión del usuario (cookies), así que TODAS las consultas pasan por RLS.
 * Nunca usamos la service_role key en la app: si hubiera un bug, RLS sigue protegiendo.
 */
export async function crearClienteServidor() {
  const almacen = await cookies();
  // Supabase usa Date.now() (por ejemplo, getClaims revisa si el JWT venció). Con Cache Components,
  // Next 16.5 no deja leer la hora durante el prerender: io() marca que lo que sigue es por request.
  await io();

  return createServerClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll: () => almacen.getAll(),
        setAll: (porGuardar) => {
          try {
            porGuardar.forEach(({ name, value, options }) => almacen.set(name, value, options));
          } catch {
            // En un Server Component no se pueden escribir cookies. No pasa nada: proxy.ts ya
            // refrescó la sesión antes de llegar aquí.
          }
        },
      },
    },
  );
}

export type ClienteSupabase = Awaited<ReturnType<typeof crearClienteServidor>>;
