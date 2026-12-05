import { CRITERIOS, type ClaveCriterio, type Notas } from '@/modules/evaluaciones/domain/criterios';

/** Datos de entrada: lo que se lee de la base. */
export interface ParticipanteBase {
  id: string;
  carnet: string;
  nombre: string;
  grupo: number;
  /** Solo quien vinculó su cuenta evalúa y es evaluado (RF-07). */
  vinculado: boolean;
}

export interface EvaluacionRegistro {
  evaluadorId: string;
  evaluadoId: string;
  notas: Notas;
  fortalezas: string;
  mejoras: string;
  enviadoEn: Date;
}

export interface ResumenParticipante extends ParticipanteBase {
  /** Promedio de las evaluaciones de PARES (sin la autoevaluación, RF: autoevaluación fuera del promedio). */
  promedioPares: number | null;
  porCriterio: Record<ClaveCriterio, number | null>;
  recibidasPares: number;
  /** Pares que deberían evaluarlo: registrados de su grupo menos él. */
  esperadasPares: number;
  autoevaluacion: number | null;
  /** Evaluaciones que esta persona envió (incluida la suya). */
  enviadas: number;
  /** Las que debería enviar: todos los registrados de su grupo, incluido él. */
  esperadasEnviar: number;
}

const promedio = (valores: number[]): number | null =>
  valores.length === 0 ? null : valores.reduce((a, b) => a + b, 0) / valores.length;

/** Promedio de los 5 criterios de UNA evaluación. */
export const promedioEvaluacion = (notas: Notas): number =>
  promedio(CRITERIOS.map((c) => notas[c.clave])) ?? 0;

/** Redondeo a 1 decimal para mostrar ("8.8"). Los cálculos usan el valor completo. */
export const redondear1 = (n: number | null): string =>
  n === null ? '—' : (Math.round(n * 10) / 10).toFixed(1);

/**
 * Calcula todo lo de "Resultados" en una sola pasada pura (sin base, sin React):
 * fácil de probar con datos inventados y de defender en clase.
 */
export function resumirPorParticipante(
  participantes: readonly ParticipanteBase[],
  evaluaciones: readonly EvaluacionRegistro[],
): ResumenParticipante[] {
  const registradosPorGrupo = new Map<number, number>();
  for (const p of participantes) {
    if (p.vinculado) registradosPorGrupo.set(p.grupo, (registradosPorGrupo.get(p.grupo) ?? 0) + 1);
  }

  return participantes.map((p) => {
    const recibidas = evaluaciones.filter((e) => e.evaluadoId === p.id);
    const pares = recibidas.filter((e) => e.evaluadorId !== p.id);
    const propia = recibidas.find((e) => e.evaluadorId === p.id);
    const registrados = p.vinculado ? (registradosPorGrupo.get(p.grupo) ?? 0) : 0;

    const porCriterio = Object.fromEntries(
      CRITERIOS.map((c) => [c.clave, promedio(pares.map((e) => e.notas[c.clave]))]),
    ) as Record<ClaveCriterio, number | null>;

    return {
      ...p,
      promedioPares: promedio(pares.map((e) => promedioEvaluacion(e.notas))),
      porCriterio,
      recibidasPares: pares.length,
      esperadasPares: Math.max(registrados - 1, 0),
      autoevaluacion: propia ? promedioEvaluacion(propia.notas) : null,
      enviadas: evaluaciones.filter((e) => e.evaluadorId === p.id).length,
      esperadasEnviar: registrados,
    };
  });
}

export interface FilaRanking {
  posicion: number;
  participante: ResumenParticipante;
}

/**
 * Ranking de un grupo por promedio de pares. Empates comparten posición (1, 1, 3).
 * Quien no tiene evaluaciones de pares va al final, sin posición numérica.
 */
export function rankingDeGrupo(
  resumen: readonly ResumenParticipante[],
  grupo: number,
): FilaRanking[] {
  const delGrupo = resumen
    .filter((r) => r.grupo === grupo && r.vinculado)
    .sort((a, b) => {
      if (a.promedioPares === null)
        return b.promedioPares === null ? a.nombre.localeCompare(b.nombre) : 1;
      if (b.promedioPares === null) return -1;
      return b.promedioPares - a.promedioPares || a.nombre.localeCompare(b.nombre);
    });
  const filas: FilaRanking[] = [];
  delGrupo.forEach((participante, i) => {
    const anterior = filas[i - 1];
    const empata =
      anterior &&
      participante.promedioPares !== null &&
      anterior.participante.promedioPares === participante.promedioPares;
    filas.push({ posicion: empata ? anterior.posicion : i + 1, participante });
  });
  return filas;
}

export interface FilaCompletitud {
  grupo: number | 'total';
  participantes: number;
  esperadas: number;
  enviadas: number;
  pendientes: number;
  /** 0 a 100, o null si no se espera nada. */
  porcentaje: number | null;
}

/** "Tabla de completitud por grupo" + fila de totales. Esperadas = n × n (incluye autoevaluación). */
export function completitudPorGrupo(resumen: readonly ResumenParticipante[]): FilaCompletitud[] {
  const grupos = [...new Set(resumen.map((r) => r.grupo))].sort((a, b) => a - b);
  const fila = (grupo: number | 'total', miembros: ResumenParticipante[]): FilaCompletitud => {
    const registrados = miembros.filter((m) => m.vinculado);
    const esperadas = registrados.reduce((s, m) => s + m.esperadasEnviar, 0);
    const enviadas = registrados.reduce((s, m) => s + m.enviadas, 0);
    return {
      grupo,
      participantes: registrados.length,
      esperadas,
      enviadas,
      pendientes: Math.max(esperadas - enviadas, 0),
      porcentaje: esperadas === 0 ? null : (enviadas / esperadas) * 100,
    };
  };
  return [
    ...grupos.map((g) =>
      fila(
        g,
        resumen.filter((r) => r.grupo === g),
      ),
    ),
    fila('total', [...resumen]),
  ];
}
