import { CRITERIOS } from '@/modules/evaluaciones/domain/criterios';
import {
  promedioEvaluacion,
  type EvaluacionRegistro,
  type ParticipanteBase,
  type ResumenParticipante,
} from './resultados';

type Celda = string | number | null;

/**
 * Escapa una celda para CSV (RFC 4180) y evita "CSV injection": si un comentario empieza con
 * =, +, -, @ (o tab/retorno), Excel lo ejecutaría como fórmula al abrir el archivo.
 * Se le antepone un apóstrofo para que Excel lo trate como texto.
 */
export function celdaCsv(valor: Celda): string {
  if (valor === null) return '';
  let texto = typeof valor === 'number' ? String(valor) : valor;
  if (typeof valor === 'string' && /^[=+\-@\t\r]/.test(texto)) texto = `'${texto}`;
  return /[",\r\n]/.test(texto) ? `"${texto.replaceAll('"', '""')}"` : texto;
}

/** BOM al inicio: sin él, Excel en Windows muestra "LÃ³pez" en vez de "López". */
export function aCsv(filas: Celda[][]): string {
  return '﻿' + filas.map((f) => f.map(celdaCsv).join(',')).join('\r\n') + '\r\n';
}

const r1 = (n: number | null) => (n === null ? null : Math.round(n * 10) / 10);

/** "Resumen por participante": promedios globales y completitud. */
export function csvResumen(resumen: readonly ResumenParticipante[]): string {
  const encabezado = [
    'Carnet',
    'Nombre',
    'Grupo',
    'Vinculado',
    'Promedio pares',
    ...CRITERIOS.map((c) => c.nombre),
    'Evaluaciones recibidas',
    'Recibidas esperadas',
    'Autoevaluación',
    'Enviadas',
    'Enviadas esperadas',
  ];
  const filas = [...resumen]
    .sort((a, b) => a.grupo - b.grupo || a.nombre.localeCompare(b.nombre))
    .map((r) => [
      r.carnet,
      r.nombre,
      r.grupo,
      r.vinculado ? 'Sí' : 'No',
      r1(r.promedioPares),
      ...CRITERIOS.map((c) => r1(r.porCriterio[c.clave])),
      r.recibidasPares,
      r.esperadasPares,
      r1(r.autoevaluacion),
      r.enviadas,
      r.esperadasEnviar,
    ]);
  return aCsv([encabezado, ...filas]);
}

/** "Detalle de todas las evaluaciones": cada puntaje y comentario, con autor (solo admins). */
export function csvDetalle(
  participantes: readonly ParticipanteBase[],
  evaluaciones: readonly EvaluacionRegistro[],
  formatearFecha: (d: Date) => string,
): string {
  const porId = new Map(participantes.map((p) => [p.id, p]));
  const encabezado = [
    'Grupo',
    'Evaluador carnet',
    'Evaluador',
    'Evaluado carnet',
    'Evaluado',
    'Tipo',
    ...CRITERIOS.map((c) => c.nombre),
    'Promedio',
    'Fortalezas',
    'Áreas de mejora',
    'Enviado',
  ];
  const filas = evaluaciones.map((e) => {
    const de = porId.get(e.evaluadorId);
    const a = porId.get(e.evaluadoId);
    return [
      a?.grupo ?? null,
      de?.carnet ?? null,
      de?.nombre ?? null,
      a?.carnet ?? null,
      a?.nombre ?? null,
      e.evaluadorId === e.evaluadoId ? 'Autoevaluación' : 'Par',
      ...CRITERIOS.map((c) => e.notas[c.clave]),
      r1(promedioEvaluacion(e.notas)),
      e.fortalezas,
      e.mejoras,
      formatearFecha(e.enviadoEn),
    ];
  });
  filas.sort((x, y) => Number(x[0]) - Number(y[0]) || String(x[4]).localeCompare(String(y[4])));
  return aCsv([encabezado, ...filas]);
}
