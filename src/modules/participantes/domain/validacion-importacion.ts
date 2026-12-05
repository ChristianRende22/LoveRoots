import { Carnet } from './carnet';
import type { FilaImportable } from './participante-repository';

/** Fila tal cual sale del archivo (CSV o Excel), sin validar. */
export interface FilaCruda {
  /** Número de fila en el archivo (1 = encabezado), para que el admin la encuentre en su Excel. */
  numeroFila: number;
  carnet: string;
  nombre: string;
  grupo: string;
}

export type ErrorFila =
  | 'CARNET_VACIO'
  | 'CARNET_FORMATO_INVALIDO'
  | 'CARNET_REPETIDO'
  | 'NOMBRE_VACIO'
  | 'NOMBRE_MUY_LARGO'
  | 'GRUPO_VACIO'
  | 'GRUPO_INVALIDO';

export interface FilaRevisada {
  numeroFila: number;
  carnet: string;
  nombre: string;
  grupo: string;
  errores: ErrorFila[];
}

export interface AdvertenciaGrupo {
  grupo: number;
  integrantes: number;
  tamanoTipico: number;
}

export interface ResultadoValidacion {
  filas: FilaRevisada[];
  validas: FilaImportable[];
  totalConErrores: number;
  /** RF-22: grupos de tamaño raro. No bloquean la importación, solo se resaltan. */
  advertencias: AdvertenciaGrupo[];
}

const LARGO_MAXIMO_NOMBRE = 120;
/** Diferencia con el tamaño típico a partir de la cual un grupo se considera "raro". */
const TOLERANCIA_TAMANO = 2;

/**
 * Valida la lista de participantes antes de importarla (NUEVO-05).
 * Función pura: misma entrada, misma salida, sin base de datos. Por eso es fácil de probar.
 *
 * Reglas:
 *  - Carnet: Value Object (8 dígitos). Repetido dentro del archivo = error en la 2da aparición en adelante.
 *  - Nombre: obligatorio, máximo 120 caracteres.
 *  - Grupo: entero positivo.
 *  - Advertencia si un grupo difiere en 2 o más del tamaño más común (la moda).
 *    Se usa la moda y no un número fijo porque cada evento arma grupos de tamaño distinto.
 */
export function validarImportacion(filasCrudas: FilaCruda[]): ResultadoValidacion {
  const carnetsVistos = new Set<string>();
  const filas: FilaRevisada[] = [];
  const validas: FilaImportable[] = [];

  for (const cruda of filasCrudas) {
    const errores: ErrorFila[] = [];

    const carnet = Carnet.crear(cruda.carnet);
    if (!carnet.ok) {
      errores.push(carnet.error);
    } else if (carnetsVistos.has(carnet.value.valor)) {
      errores.push('CARNET_REPETIDO');
    } else {
      carnetsVistos.add(carnet.value.valor);
    }

    // Colapsa espacios dobles: "Ana  López" y "Ana López" son la misma persona.
    const nombre = cruda.nombre.trim().replace(/\s+/g, ' ');
    if (nombre.length === 0) errores.push('NOMBRE_VACIO');
    else if (nombre.length > LARGO_MAXIMO_NOMBRE) errores.push('NOMBRE_MUY_LARGO');

    const grupoTexto = cruda.grupo.trim();
    const grupo = Number(grupoTexto);
    if (grupoTexto.length === 0) errores.push('GRUPO_VACIO');
    else if (!Number.isInteger(grupo) || grupo < 1) errores.push('GRUPO_INVALIDO');

    filas.push({
      numeroFila: cruda.numeroFila,
      carnet: cruda.carnet.trim(),
      nombre,
      grupo: grupoTexto,
      errores,
    });
    if (errores.length === 0 && carnet.ok) {
      validas.push({ carnet: carnet.value.valor, nombre, grupo });
    }
  }

  return {
    filas,
    validas,
    totalConErrores: filas.filter((f) => f.errores.length > 0).length,
    advertencias: gruposDeTamanoRaro(validas),
  };
}

function gruposDeTamanoRaro(validas: FilaImportable[]): AdvertenciaGrupo[] {
  const conteo = new Map<number, number>();
  for (const fila of validas) conteo.set(fila.grupo, (conteo.get(fila.grupo) ?? 0) + 1);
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
