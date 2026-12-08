import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AvisoNavegadorInterno } from './aviso-navegador-interno';
import { loginDesarrolloActivo } from '@/shared/config/login-desarrollo';
import { BotonGoogle } from './boton-google';
import { LoginDesarrollo } from './login-desarrollo';

export const metadata: Metadata = { title: 'Iniciar sesión' };

/** Pantalla "Login" de Stitch. Es estática: se prerenderiza y carga al instante. */
export default function PaginaLogin() {
  return (
    <main className="bg-surface-container flex min-h-dvh flex-col items-center justify-center gap-6 px-4 py-10">
      <AvisoNavegadorInterno />
      <div className="border-outline bg-surface flex w-full max-w-[400px] flex-col items-center gap-6 rounded-xl border p-8 text-center">
        <span aria-hidden="true" className="text-5xl">
          🌱
        </span>
        <div className="flex flex-col gap-1">
          <h1 className="text-headline font-extrabold">LoveRoots</h1>
          <p className="text-ink-muted">Evaluación entre compañeros</p>
        </div>
        {/* useSearchParams (para leer ?motivo=) pide un Suspense en una página estática. */}
        <Suspense fallback={<BotonGoogleCargando />}>
          <BotonGoogle />
        </Suspense>
        <p className="text-ink-muted text-sm">
          Los avisos llegan desde el Gmail de LoveRoots. Si no los ves, revisa tu carpeta de spam.
        </p>
        {loginDesarrolloActivo() && <LoginDesarrollo />}
      </div>
    </main>
  );
}

function BotonGoogleCargando() {
  return <div aria-hidden="true" className="min-h-11 w-full" />;
}
