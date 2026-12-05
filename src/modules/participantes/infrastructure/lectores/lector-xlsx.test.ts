// @vitest-environment node
// (en node: read-excel-file usa APIs de Node para descomprimir el .xlsx)
import writeXlsxFile, { type SheetData } from 'write-excel-file/node';
import { describe, expect, it } from 'vitest';
import { LectorXlsx } from './lector-xlsx';

/** Arma un .xlsx real en memoria, como el que subiría un admin desde Excel. */
async function xlsx(filas: SheetData): Promise<ArrayBuffer> {
  const buffer = await writeXlsxFile(filas).toBuffer();
  // Copia exacta de los bytes del Buffer de Node a un ArrayBuffer independiente.
  return buffer.buffer.slice(
    buffer.byteOffset,
    buffer.byteOffset + buffer.byteLength,
  ) as ArrayBuffer;
}

describe('LectorXlsx', () => {
  it('lee la primera hoja, con el grupo como número', async () => {
    const contenido = await xlsx([
      ['carnet', 'nombre', 'grupo'],
      ['20230418', 'Ana López', 4],
      ['20230112', 'Camila Rojas', 4],
    ]);
    expect(await new LectorXlsx().leer(contenido)).toEqual([
      { numeroFila: 2, carnet: '20230418', nombre: 'Ana López', grupo: '4' },
      { numeroFila: 3, carnet: '20230112', nombre: 'Camila Rojas', grupo: '4' },
    ]);
  });

  it('un carnet guardado como número en Excel se lee como texto', async () => {
    const contenido = await xlsx([
      ['Carnet', 'Nombre', 'Grupo'],
      [20230245, 'Mateo Silva', 4],
    ]);
    const [fila] = await new LectorXlsx().leer(contenido);
    expect(fila?.carnet).toBe('20230245');
  });
});
