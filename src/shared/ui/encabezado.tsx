import { iniciales } from '@/modules/acceso/domain/usuario';

/**
 * Header obligatorio del design system: logo, nombre del usuario y "Cerrar sesión" (RF-02).
 * Cerrar sesión es un form POST (no un link GET) para que nadie te cierre la sesión
 * con un <img src="/auth/cerrar-sesion">.
 */
export function Encabezado({ nombre, etiqueta }: { nombre: string; etiqueta?: string }) {
  return (
    <header className="border-outline bg-surface border-b">
      <div className="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <span className="text-xl font-extrabold">
          LoveRoots <span aria-hidden="true">🌱</span>
        </span>
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="bg-accent-container flex size-9 items-center justify-center rounded-full text-sm font-bold"
          >
            {iniciales(nombre)}
          </span>
          <span className="hidden text-sm font-bold sm:inline">
            {etiqueta && <span className="text-ink-muted font-normal">{etiqueta}: </span>}
            {nombre}
          </span>
          <form action="/auth/cerrar-sesion" method="post">
            <button
              type="submit"
              className="hover:bg-surface-container min-h-11 rounded-lg px-3 text-sm font-bold"
            >
              Cerrar sesión
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
