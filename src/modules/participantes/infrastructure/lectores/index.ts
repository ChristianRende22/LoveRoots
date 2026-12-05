import { LectorCsv } from './lector-csv';
import { LectorXlsx } from './lector-xlsx';

export { elegirLector, EncabezadosInvalidosError, FormatoNoSoportadoError } from './lector-archivo';
export type { LectorArchivo } from './lector-archivo';

/** Estrategias registradas. Para soportar otro formato, agrega su clase aquí. */
export const LECTORES = [new LectorCsv(), new LectorXlsx()] as const;
