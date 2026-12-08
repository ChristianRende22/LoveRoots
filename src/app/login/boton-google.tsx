'use client';

import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { crearClienteNavegador } from '@/shared/lib/supabase/client';
import { mensajeErrorLogin, PARAM_MOTIVO_LOGIN, urlCallback } from '@/shared/lib/supabase/oauth';
import { Alerta } from '@/shared/ui/alerta';
import { Boton } from '@/shared/ui/boton';

/** RF-01: el único método de ingreso es Google (OAuth con PKCE, manejado por Supabase). */
export function BotonGoogle() {
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Si el callback falló, regresa a /login?motivo=... y aquí se lo decimos a la persona.
  const errorRetorno = mensajeErrorLogin(useSearchParams().get(PARAM_MOTIVO_LOGIN));
  const mensaje = error ?? errorRetorno;

  async function iniciar() {
    setCargando(true);
    setError(null);
    const { error } = await crearClienteNavegador().auth.signInWithOAuth({
      provider: 'google',
      options: {
        // El origen real de la página: funciona igual en producción, previews y localhost
        // sin depender de NEXT_PUBLIC_SITE_URL (que se congela en el build).
        redirectTo: urlCallback(window.location.origin),
        // Siempre muestra el selector de cuenta: evita entrar con la cuenta equivocada del celular.
        queryParams: { prompt: 'select_account' },
      },
    });
    // Si todo sale bien, el navegador ya se fue a Google y este código no sigue.
    if (error) {
      setError('No pudimos conectar con Google. Intenta de nuevo.');
      setCargando(false);
    }
  }

  return (
    <div className="flex w-full flex-col gap-3">
      <Boton anchoCompleto onClick={iniciar} disabled={cargando} aria-busy={cargando}>
        {cargando ? 'Abriendo Google…' : 'Continuar con Google'}
      </Boton>
      {mensaje && <Alerta tono="error">{mensaje}</Alerta>}
    </div>
  );
}
