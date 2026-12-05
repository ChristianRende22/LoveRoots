/**
 * Menú de exportación (diseño v2): dos CSV. Se usa <details> nativo: accesible con teclado
 * y sin JavaScript. Son enlaces normales a un Route Handler que responde con el archivo.
 */
export function MenuExportar({ eventoId }: { eventoId: string }) {
  const base = `/admin/eventos/${eventoId}/exportar`;
  return (
    <details className="relative">
      <summary className="border-campo inline-flex min-h-11 cursor-pointer list-none items-center rounded-lg border px-5 text-sm font-bold">
        Exportar CSV ▾
      </summary>
      <ul className="border-outline bg-surface absolute right-0 z-10 mt-2 flex w-72 flex-col rounded-lg border p-2">
        <li>
          <a
            href={`${base}/resumen`}
            className="hover:bg-surface-container block rounded-lg p-3"
            download
          >
            <span className="block font-bold">Resumen por participante</span>
            <span className="text-ink-muted text-sm">Promedios por criterio y completitud.</span>
          </a>
        </li>
        <li>
          <a
            href={`${base}/detalle`}
            className="hover:bg-surface-container block rounded-lg p-3"
            download
          >
            <span className="block font-bold">Detalle de evaluaciones</span>
            <span className="text-ink-muted text-sm">Cada nota y comentario, con autor.</span>
          </a>
        </li>
      </ul>
    </details>
  );
}
