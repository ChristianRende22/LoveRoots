export interface AdvertenciaGrupo {
  grupo: number;
  integrantes: number;
  tamanoTipico: number;
}

/** Diferencia con el tamaño típico a partir de la cual un grupo se considera "raro". */
const TOLERANCIA_TAMANO = 2;

/**
 * RF-22: grupos de tamaño raro. No bloquean nada, solo se resaltan.
 * Recibe el número de grupo de cada persona (uno por persona) para servir tanto al
 * importador (filas válidas) como a la vista de participantes del evento.
 *
 * Se compara contra la moda y no contra un número fijo porque cada evento arma grupos
 * de tamaño distinto. Con menos de 2 grupos no hay con qué comparar.
 */
export function gruposDeTamanoRaro(gruposDeCadaPersona: readonly number[]): AdvertenciaGrupo[] {
  const conteo = new Map<number, number>();
  for (const grupo of gruposDeCadaPersona) conteo.set(grupo, (conteo.get(grupo) ?? 0) + 1);
  if (conteo.size < 2) return [];

  const tamanoTipico = moda([...conteo.values()]);
  return [...conteo.entries()]
    .filter(([, integrantes]) => Math.abs(integrantes - tamanoTipico) >= TOLERANCIA_TAMANO)
    .map(([grupo, integrantes]) => ({ grupo, integrantes, tamanoTipico }))
    .sort((a, b) => a.grupo - b.grupo);
}

/** Valor más frecuente. En empate gana el mayor (los grupos suelen armarse "completos"). */
function moda(valores: number[]): number {
  const frecuencia = new Map<number, number>();
  for (const v of valores) frecuencia.set(v, (frecuencia.get(v) ?? 0) + 1);
  let mejor = valores[0] ?? 0;
  let mejorFrecuencia = 0;
  for (const [valor, veces] of frecuencia) {
    if (veces > mejorFrecuencia || (veces === mejorFrecuencia && valor > mejor)) {
      mejor = valor;
      mejorFrecuencia = veces;
    }
  }
  return mejor;
}
