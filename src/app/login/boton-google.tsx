'use client';

import { useState } from 'react';
import { env } from '@/shared/config/env';
import { crearClienteNavegador } from '@/shared/lib/supabase/client';
import { Alerta } from '@/shared/ui/alerta';
import { Boton } from '@/shared/ui/boton';

/** RF-01: el único método de ingreso es Google (OAuth con PKCE, manejado por Supabase). */
export function BotonGoogle() {
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function iniciar() {
    setCargando(true);
    setError(null);
    const { error } = await crearClienteNavegador().auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${env.NEXT_PUBLIC_SITE_URL}/auth/callback`,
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
      {error && <Alerta tono="error">{error}</Alerta>}
    </div>
  );
}
