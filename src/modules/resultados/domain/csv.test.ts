import { describe, expect, it } from 'vitest';
import { aCsv, celdaCsv, csvDetalle, csvResumen } from './csv';
import {
  resumirPorParticipante,
  type EvaluacionRegistro,
  type ParticipanteBase,
} from './resultados';

describe('celdaCsv', () => {
  it('escapa comas, comillas y saltos de línea', () => {
    expect(celdaCsv('hola, mundo')).toBe('"hola, mundo"');
    expect(celdaCsv('dijo "bien"')).toBe('"dijo ""bien"""');
    expect(celdaCsv('a\nb')).toBe('"a\nb"');
    expect(celdaCsv(null)).toBe('');
    expect(celdaCsv(8.5)).toBe('8.5');
  });

  it('neutraliza fórmulas (CSV injection)', () => {
    expect(celdaCsv('=HYPERLINK("http://malo")')).toBe(`"'=HYPERLINK(""http://malo"")"`);
    expect(celdaCsv('+1')).toBe("'+1");
    expect(celdaCsv('@SUM(A1)')).toBe("'@SUM(A1)");
    // Los números negativos de verdad no se tocan.
    expect(celdaCsv(-1)).toBe('-1');
  });

  it('agrega BOM y usa CRLF', () => {
    expect(aCsv([['a', 'b']])).toBe('﻿a,b\r\n');
  });
});

const participantes: ParticipanteBase[] = [
  { id: 'ana', carnet: '20230418', nombre: 'Ana López', grupo: 1, vinculado: true },
  { id: 'beto', carnet: '20230112', nombre: 'Beto Ruiz', grupo: 1, vinculado: true },
];
const notas = { comunicacion: 8, trabajoEquipo: 9, responsabilidad: 10, iniciativa: 7, empatia: 9 };
const evaluaciones: EvaluacionRegistro[] = [
  {
    evaluadorId: 'beto',
    evaluadoId: 'ana',
    notas,
    fortalezas: 'Organiza, escucha',
    mejoras: 'Delegar',
    enviadoEn: new Date(0),
  },
];

describe('exportes', () => {
  it('resumen: una fila por participante con promedio redondeado', () => {
    const lineas = csvResumen(resumirPorParticipante(participantes, evaluaciones)).split('\r\n');
    expect(lineas[0]).toContain('Carnet,Nombre,Grupo,Vinculado,Promedio pares,Comunicación');
    expect(lineas[1]).toBe('20230418,Ana López,1,Sí,8.6,8,9,10,7,9,1,1,,0,2');
  });

  it('detalle: una fila por evaluación, con autor y comentarios escapados', () => {
    const lineas = csvDetalle(participantes, evaluaciones, () => '01/01/1970').split('\r\n');
    expect(lineas[1]).toBe(
      '1,20230112,Beto Ruiz,20230418,Ana López,Par,8,9,10,7,9,8.6,"Organiza, escucha",Delegar,01/01/1970',
    );
  });
});
