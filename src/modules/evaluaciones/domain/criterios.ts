/**
 * Los 5 criterios de la evaluación 360 (RF-08) con el texto de ayuda del diseño.
 * La `clave` coincide con la columna en la tabla evaluaciones: un solo lugar para agregar
 * o renombrar un criterio en la app (la base tiene su propia migración).
 */
export const CRITERIOS = [
  {
    clave: 'comunicacion',
    nombre: 'Comunicación',
    descripcion: 'Escucha con atención y expresa sus ideas con claridad.',
  },
  {
    clave: 'trabajoEquipo',
    nombre: 'Trabajo en equipo',
    descripcion: 'Colabora activamente y apoya a sus compañeros.',
  },
  {
    clave: 'responsabilidad',
    nombre: 'Responsabilidad',
    descripcion: 'Cumple con sus compromisos y tiempos acordados.',
  },
  {
    clave: 'iniciativa',
    nombre: 'Iniciativa',
    descripcion: 'Propone soluciones y toma acción ante los retos.',
  },
  {
    clave: 'empatia',
    nombre: 'Empatía y respeto',
    descripcion: 'Trata a todos con amabilidad y valora otras opiniones.',
  },
] as const;

export type ClaveCriterio = (typeof CRITERIOS)[number]['clave'];
export type Notas = Record<ClaveCriterio, number>;

/** "Guía de escala (1–10)" del diseño v2. */
export const GUIA_ESCALA = [
  { rango: '1–3', texto: 'Bajo' },
  { rango: '4–6', texto: 'Regular' },
  { rango: '7–8', texto: 'Bueno' },
  { rango: '9–10', texto: 'Excelente' },
] as const;

export const COMENTARIO_MINIMO = 30;
export const COMENTARIO_MAXIMO = 500;
