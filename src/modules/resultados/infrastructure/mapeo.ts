import type { EvaluacionRegistro, ParticipanteBase } from '../domain/resultados';

/** Fila tal como la devuelve la tabla evaluaciones (snake_case). */
export interface FilaEvaluacion {
  evaluador_id: string;
  evaluado_id: string;
  comunicacion: number;
  trabajo_equipo: number;
  responsabilidad: number;
  iniciativa: number;
  empatia: number;
  fortalezas: string;
  mejoras: string;
  enviado_en: string;
}

/** Fila de la RPC listar_participantes_admin. */
export interface FilaParticipante {
  id: string;
  carnet: string;
  nombre: string;
  grupo: number;
  vinculado: boolean;
}

/**
 * Data Mapper: traduce snake_case de la base al modelo del dominio (camelCase, Date).
 * Separado de la consulta para poder probarlo sin Supabase.
 */
export const aEvaluacion = (f: FilaEvaluacion): EvaluacionRegistro => ({
  evaluadorId: f.evaluador_id,
  evaluadoId: f.evaluado_id,
  notas: {
    comunicacion: f.comunicacion,
    trabajoEquipo: f.trabajo_equipo,
    responsabilidad: f.responsabilidad,
    iniciativa: f.iniciativa,
    empatia: f.empatia,
  },
  fortalezas: f.fortalezas,
  mejoras: f.mejoras,
  enviadoEn: new Date(f.enviado_en),
});

export const aParticipante = (f: FilaParticipante): ParticipanteBase => ({
  id: f.id,
  carnet: f.carnet,
  nombre: f.nombre,
  grupo: f.grupo,
  vinculado: f.vinculado,
});
