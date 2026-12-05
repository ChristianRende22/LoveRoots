import { Suspense } from 'react';
import { requerirAdmin } from '@/server/guardias';
import { Encabezado } from '@/shared/ui/encabezado';
import { EnlaceMenu } from './enlace-menu';

/** Panel admin: barra lateral de 260px con acento lila (design system). */
export default function LayoutAdmin({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Suspense fallback={<div className="border-outline h-16 border-b" />}>
        <EncabezadoAdmin />
      </Suspense>
      <div className="mx-auto flex w-full max-w-7xl flex-col md:flex-row">
        <Suspense fallback={<div className="md:w-[260px] md:shrink-0" />}>
          <MenuAdmin />
        </Suspense>
        <main className="flex min-w-0 flex-1 flex-col gap-6 p-4 sm:p-8">
          <Suspense fallback={<p className="text-ink-muted">Cargando…</p>}>
            <SoloAdmins>{children}</SoloAdmins>
          </Suspense>
        </main>
      </div>
    </>
  );
}

async function EncabezadoAdmin() {
  const usuario = await requerirAdmin();
  return (
    <Encabezado nombre={usuario.nombre} etiqueta={usuario.rol === 'dueno' ? 'Dueño' : 'Admin'} />
  );
}

/** El contenido solo se renderiza para admins; cada página y acción vuelve a validar igual. */
async function SoloAdmins({ children }: { children: React.ReactNode }) {
  await requerirAdmin();
  return <>{children}</>;
}

/** Barra lateral. "Administradores" solo aparece para dueños (la página igual lo exige). */
async function MenuAdmin() {
  const usuario = await requerirAdmin();
  const enlaces = [
    { href: '/admin', texto: 'Eventos' },
    ...(usuario.rol === 'dueno'
      ? [{ href: '/admin/administradores', texto: 'Administradores' }]
      : []),
  ];
  return (
    <nav
      aria-label="Panel de administración"
      className="border-outline md:w-[260px] md:shrink-0 md:border-r"
    >
      <ul className="flex gap-2 p-4 md:flex-col">
        {enlaces.map((e) => (
          <li key={e.href}>
            <EnlaceMenu href={e.href}>{e.texto}</EnlaceMenu>
          </li>
        ))}
      </ul>
    </nav>
  );
}
