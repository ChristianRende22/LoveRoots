/**
 * Filtro de grupo como formulario GET: el grupo queda en la URL (?grupo=2),
 * funciona sin JavaScript y se puede compartir o recargar sin perder el filtro.
 */
export function SelectorGrupo({
  grupos,
  actual,
  conTodos = true,
}: {
  grupos: readonly number[];
  actual: number | null;
  conTodos?: boolean;
}) {
  return (
    <form method="get" className="flex flex-wrap items-end gap-2">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="grupo" className="text-sm font-bold">
          Grupo
        </label>
        <select
          id="grupo"
          name="grupo"
          defaultValue={actual === null ? '' : String(actual)}
          className="border-campo bg-surface min-h-11 rounded-lg border px-4"
        >
          {conTodos && <option value="">Todos</option>}
          {grupos.map((g) => (
            <option key={g} value={g}>
              Grupo {g}
            </option>
          ))}
        </select>
      </div>
      <button
        type="submit"
        className="border-campo min-h-11 rounded-lg border px-5 text-sm font-bold"
      >
        Ver
      </button>
    </form>
  );
}

/** Lee ?grupo= de forma segura: cualquier cosa que no sea un grupo existente cuenta como "sin filtro". */
export function leerGrupo(
  valor: string | string[] | undefined,
  grupos: readonly number[],
): number | null {
  const n = Number(Array.isArray(valor) ? valor[0] : valor);
  return Number.isInteger(n) && grupos.includes(n) ? n : null;
}
