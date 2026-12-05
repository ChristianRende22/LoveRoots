import { readSheet } from 'read-excel-file/universal';
import type { FilaCruda } from '../../domain/validacion-importacion';
import { tablaAFilas, type LectorArchivo } from './lector-archivo';

/**
 * Estrategia Excel (.xlsx). Lee la primera hoja.
 * Ojo: si en Excel la columna carnet es numérica, un carnet que empieza con 0 ya perdió el cero
 * dentro del archivo. Por eso la plantilla descargable debe tener esa columna como texto.
 */
export class LectorXlsx implements LectorArchivo {
  readonly extensiones = ['.xlsx'] as const;

  async leer(contenido: ArrayBuffer): Promise<FilaCruda[]> {
    const filas = await readSheet(contenido);
    return tablaAFilas(filas);
  }
}
