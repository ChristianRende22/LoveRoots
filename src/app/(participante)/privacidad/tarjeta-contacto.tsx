import { Tarjeta } from '@/shared/ui/tarjeta';

/**
 * NUEVO-08: el aviso de privacidad dice con quién hablar si algo de tus datos preocupa.
 * Recibe el correo por prop (en vez de leer `env`) para poder probarse sin variables de entorno.
 * Sin correo configurado no hay enlace roto: se dice "el equipo de LoveRoots", como en el registro.
 */
export function TarjetaContacto({ correo }: { correo?: string }) {
  return (
    <Tarjeta className="flex flex-col gap-2">
      <h2 className="text-title font-bold">¿Cómo contactarnos?</h2>
      <p>
        Si tienes dudas sobre tus datos o quieres corregirlos, escribe al equipo de LoveRoots
        {correo ? (
          <>
            :{' '}
            <a href={`mailto:${correo}`} className="font-bold underline underline-offset-4">
              {correo}
            </a>
            .
          </>
        ) : (
          '.'
        )}
      </p>
    </Tarjeta>
  );
}
