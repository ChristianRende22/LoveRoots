import type { FilaCruda } from '../../domain/validacion-importacion';

/**
 * Patrón: Strategy.
 *
 * El admin puede subir .csv o .xlsx (NUEVO-05). Cada formato se lee distinto, pero el resto de
 * la app solo necesita "dame las filas". Cada formato es una estrategia intercambiable.
 * Smell que evita: un `if (extension === 'csv') {...} else if (extension === 'xlsx') {...}`
 * creciendo dentro del server action. Agregar .ods mañana = una clase nueva (Open/Closed).
 */
export interface LectorArchivo {
  /** Extensiones que esta estrategia sabe leer, en minúsculas y con punto. */
  readonly extensiones: readonly string[];
  leer(contenido: ArrayBuffer): Promise<FilaCruda[]>;
}

export class FormatoNoSoportadoError extends Error {
  constructor(nombreArchivo: string) {
    super(`Formato no soportado: ${nombreArchivo}. Usa .csv o .xlsx`);
    this.name = 'FormatoNoSoportadoError';
  }
}

export class EncabezadosInvalidosError extends Error {
  constructor(faltantes: string[]) {
    super(`Faltan columnas: ${faltantes.join(', ')}. Usa la plantilla: carnet, nombre, grupo`);
    this.name = 'EncabezadosInvalidosError';
  }
}

const COLUMNAS = ['carnet', 'nombre', 'grupo'] as const;

/** Quita tildes, espacios y mayúsculas: "Carné " y "CARNET" cuentan como "carnet". */
function normalizarEncabezado(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim()
    .toLowerCase()
    .replace(/^carne$/, 'carnet');
}

/**
 * Convierte una tabla (primera fila = encabezados) en FilaCruda[].
 * Compartido por todas las estrategias para que CSV y Excel se comporten EXACTAMENTE igual.
 * Las filas totalmente vacías (comunes al final de un Excel) se ignoran.
 */
export function tablaAFilas(tabla: unknown[][]): FilaCruda[] {
  const [encabezados = [], ...resto] = tabla;
  const indices = encabezados.map((celda) => normalizarEncabezado(String(celda ?? '')));
  const faltantes = COLUMNAS.filter((c) => !indices.includes(c));
  if (faltantes.length > 0) throw new EncabezadosInvalidosError(faltantes);

  const celda = (fila: unknown[], columna: (typeof COLUMNAS)[number]) => {
    const valor = fila[indices.indexOf(columna)];
    return valor === null || valor === undefined ? '' : String(valor).trim();
  };

  return resto
    .map((fila, i) => ({
      numeroFila: i + 2, // +1 por el encabezado, +1 porque Excel cuenta desde 1
      carnet: celda(fila, 'carnet'),
      nombre: celda(fila, 'nombre'),
      grupo: celda(fila, 'grupo'),
    }))
    .filter((f) => f.carnet !== '' || f.nombre !== '' || f.grupo !== '');
}

/** Simple Factory: elige la estrategia según la extensión del archivo. */
export function elegirLector(
  nombreArchivo: string,
  lectores: readonly LectorArchivo[],
): LectorArchivo {
  const extension = nombreArchivo.slice(nombreArchivo.lastIndexOf('.')).toLowerCase();
  const lector = lectores.find((l) => l.extensiones.includes(extension));
  if (!lector) throw new FormatoNoSoportadoError(nombreArchivo);
  return lector;
}
