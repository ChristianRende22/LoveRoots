import Papa from 'papaparse';
import type { FilaCruda } from '../../domain/validacion-importacion';
import { tablaAFilas, type LectorArchivo } from './lector-archivo';

/** Estrategia CSV. Acepta coma o punto y coma (Excel en español guarda CSV con ";"). */
export class LectorCsv implements LectorArchivo {
  readonly extensiones = ['.csv'] as const;

  async leer(contenido: ArrayBuffer): Promise<FilaCruda[]> {
    // TextDecoder quita el BOM UTF-8 que agrega Excel, así "carnet" no llega como "﻿carnet".
    const texto = new TextDecoder('utf-8').decode(contenido);
    // dynamicTyping: false para que "00123456" no pierda los ceros a la izquierda.
    const { data } = Papa.parse<string[]>(texto, { skipEmptyLines: true, dynamicTyping: false });
    return tablaAFilas(data);
  }
}
