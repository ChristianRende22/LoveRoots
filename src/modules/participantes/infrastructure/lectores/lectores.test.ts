import { describe, expect, it } from 'vitest';
import {
  elegirLector,
  EncabezadosInvalidosError,
  FormatoNoSoportadoError,
  LECTORES,
} from './index';
import { LectorCsv } from './lector-csv';

const buffer = (texto: string) => new TextEncoder().encode(texto).buffer as ArrayBuffer;

describe('elegirLector (Factory + Strategy)', () => {
  it('elige por extensión sin importar mayúsculas', () => {
    expect(elegirLector('Lista.CSV', LECTORES).extensiones).toContain('.csv');
    expect(elegirLector('grupos.xlsx', LECTORES).extensiones).toContain('.xlsx');
  });

  it('rechaza formatos no soportados', () => {
    expect(() => elegirLector('lista.pdf', LECTORES)).toThrow(FormatoNoSoportadoError);
    expect(() => elegirLector('sin-extension', LECTORES)).toThrow(FormatoNoSoportadoError);
  });
});

describe('LectorCsv', () => {
  const lector = new LectorCsv();

  it('lee la plantilla con coma y conserva ceros a la izquierda', async () => {
    const filas = await lector.leer(buffer('carnet,nombre,grupo\n00230418,Ana López,4\n'));
    expect(filas).toEqual([{ numeroFila: 2, carnet: '00230418', nombre: 'Ana López', grupo: '4' }]);
  });

  it('acepta punto y coma, BOM, tildes y columnas en otro orden', async () => {
    const filas = await lector.leer(buffer('﻿Grupo;Nombre;Carné\n4;Camila Rojas;20230112\n'));
    expect(filas).toEqual([
      { numeroFila: 2, carnet: '20230112', nombre: 'Camila Rojas', grupo: '4' },
    ]);
  });

  it('ignora filas vacías al final', async () => {
    const filas = await lector.leer(buffer('carnet,nombre,grupo\n20230418,Ana,4\n,,\n\n'));
    expect(filas).toHaveLength(1);
  });

  it('explica qué columnas faltan', async () => {
    await expect(lector.leer(buffer('carnet,nombre\n1,2\n'))).rejects.toThrow(
      EncabezadosInvalidosError,
    );
    await expect(lector.leer(buffer('carnet,nombre\n1,2\n'))).rejects.toThrow('grupo');
  });
});
