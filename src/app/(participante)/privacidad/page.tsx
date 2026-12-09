import type { Metadata } from 'next';
import { env } from '@/shared/config/env';
import { Boton } from '@/shared/ui/boton';
import { Casilla } from '@/shared/ui/casilla';
import { Tarjeta } from '@/shared/ui/tarjeta';
import { aceptarAviso } from './acciones';
import { TarjetaContacto } from './tarjeta-contacto';

export const metadata: Metadata = { title: 'Aviso de privacidad' };

/** NUEVO-08. Página estática: la sesión se valida en el server action al aceptar. */
export default function PaginaPrivacidad() {
  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="text-headline font-extrabold">Aviso de privacidad</h1>
        <p className="text-ink-muted">
          Antes de empezar, confirma cómo se usan tus respuestas en este proceso.
        </p>
      </div>
      <Tarjeta className="flex flex-col gap-2">
        <h2 className="text-title font-bold">¿Qué datos guardamos?</h2>
        <p>
          Tu nombre, carnet universitario, grupo asignado y las evaluaciones que envíes (notas por
          criterio y comentarios escritos).
        </p>
      </Tarjeta>
      <Tarjeta className="flex flex-col gap-2">
        <h2 className="text-title font-bold">¿Quién puede ver tus respuestas?</h2>
        <p>
          Tus compañeros no ven tu nombre, pero{' '}
          <strong>los administradores del proceso sí ven quién escribió cada evaluación</strong>{' '}
          para seguimiento y transparencia.
        </p>
      </Tarjeta>
      <TarjetaContacto correo={env.NEXT_PUBLIC_CORREO_CONTACTO} />
      <form action={aceptarAviso} className="flex flex-col gap-4">
        <Casilla name="acepto" value="si" required>
          He leído el aviso de privacidad y entiendo que los administradores ven quién escribió cada
          evaluación.
        </Casilla>
        <Boton type="submit">Aceptar y continuar</Boton>
      </form>
    </>
  );
}
