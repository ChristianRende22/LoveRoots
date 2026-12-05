import { describe, expect, it } from 'vitest';
import { validarImportacion, type FilaCruda } from './validacion-importacion';

let n = 1;
const fila = (carnet: string, nombre: string, grupo: string): FilaCruda => ({
  numeroFila: ++n,
  carnet,
  nombre,
  grupo,
});

/** Genera `cantidad` filas válidas para un grupo, con carnets únicos. */
function grupoCompleto(grupo: number, cantidad: number, desde: number): FilaCruda[] {
  return Array.from({ length: cantidad }, (_, i) =>
    fila(String(20230000 + desde + i), `Persona ${desde + i}`, String(grupo)),
  );
}

describe('validarImportacion', () => {
  it('acepta filas correctas y normaliza espacios del nombre', () => {
    const r = validarImportacion([fila('20230418', '  Ana   López ', '4')]);
    expect(r.totalConErrores).toBe(0);
    expect(r.validas).toEqual([{ carnet: '20230418', nombre: 'Ana López', grupo: 4 }]);
  });

  it('marca los mismos errores que muestra el diseño de vista previa', () => {
    const r = validarImportacion([
      fila('2023041', 'Luis Méndez', '3'),
      fila('20230418', 'Ana López', '4'),
      fila('20230418', 'Carlos Vega', '5'),
      fila('20230912', 'Elena Ríos', ''),
    ]);
    expect(r.filas.map((f) => f.errores)).toEqual([
      ['CARNET_FORMATO_INVALIDO'],
      [],
      ['CARNET_REPETIDO'],
      ['GRUPO_VACIO'],
    ]);
    expect(r.totalConErrores).toBe(3);
    expect(r.validas).toHaveLength(1);
  });

  it('acumula varios errores en la misma fila', () => {
    const r = validarImportacion([fila('', '', 'abc')]);
    expect(r.filas[0]?.errores).toEqual(['CARNET_VACIO', 'NOMBRE_VACIO', 'GRUPO_INVALIDO']);
  });

  it.each(['0', '-1', '2.5'])('rechaza grupo %s', (grupo) => {
    expect(validarImportacion([fila('20230001', 'X', grupo)]).filas[0]?.errores).toEqual([
      'GRUPO_INVALIDO',
    ]);
  });

  it('rechaza nombres de más de 120 caracteres', () => {
    const r = validarImportacion([fila('20230001', 'a'.repeat(121), '1')]);
    expect(r.filas[0]?.errores).toEqual(['NOMBRE_MUY_LARGO']);
  });

  it('advierte de un grupo mucho más chico que el resto (RF-22)', () => {
    const r = validarImportacion([
      ...grupoCompleto(1, 6, 0),
      ...grupoCompleto(2, 6, 10),
      ...grupoCompleto(7, 2, 20),
    ]);
    expect(r.advertencias).toEqual([{ grupo: 7, integrantes: 2, tamanoTipico: 6 }]);
  });

  it('no advierte diferencias de 1 persona', () => {
    const r = validarImportacion([...grupoCompleto(1, 6, 0), ...grupoCompleto(2, 5, 10)]);
    expect(r.advertencias).toEqual([]);
  });

  it('no cuenta filas inválidas al medir el tamaño de los grupos', () => {
    const r = validarImportacion([
      ...grupoCompleto(1, 6, 0),
      ...grupoCompleto(2, 6, 10),
      fila('malo', 'Sin carnet', '2'),
    ]);
    expect(r.advertencias).toEqual([]);
  });
});
