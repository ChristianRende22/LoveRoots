/**
 * Fases del evento (NUEVO-01): Borrador > Registro > Evaluación > Cerrado.
 *
 * Patrón: State.
 * Smell que evita: "Switch Statements" repetidos. Sin este patrón, cada pantalla y cada
 * caso de uso tendría su propio `if (fase === 'registro' || fase === 'evaluacion')`.
 * Cuando cambie una regla (por ejemplo, permitir vincular cuenta en Evaluación para quien
 * llega tarde, RF-07) habría que buscarla en 10 lugares.
 *
 * Aquí cada fase es un objeto que responde "¿qué se puede hacer en mí?" y "¿a qué fase puedo pasar?".
 * Agregar una fase nueva = agregar un objeto, sin tocar a quienes preguntan (Open/Closed).
 *
 * Alternativa descartada: clases con herencia (class Borrador extends Fase). Para reglas que
 * son solo booleanos y listas, objetos literales que cumplen una interfaz son igual de
 * "State" y mucho menos código.
 */
export const NOMBRES_FASE = ['borrador', 'registro', 'evaluacion', 'cerrado'] as const;
export type NombreFase = (typeof NOMBRES_FASE)[number];

export interface EstadoFase {
  readonly nombre: NombreFase;
  /** Texto para la UI, en sentence case como pide el design system. */
  readonly etiqueta: string;
  /** Los admins pueden subir o corregir la lista de participantes. */
  readonly permiteImportar: boolean;
  /** Un participante puede vincular su cuenta de Google con su carnet. */
  readonly permiteVincularCuenta: boolean;
  /** Se pueden enviar evaluaciones (además hay que revisar la fecha límite, ver evento.ts). */
  readonly permiteEvaluar: boolean;
  /** Fases a las que se puede pasar desde esta. */
  readonly siguientes: readonly NombreFase[];
}

const borrador: EstadoFase = {
  nombre: 'borrador',
  etiqueta: 'Borrador',
  permiteImportar: true,
  permiteVincularCuenta: false,
  permiteEvaluar: false,
  siguientes: ['registro'],
};

const registro: EstadoFase = {
  nombre: 'registro',
  etiqueta: 'Registro',
  permiteImportar: true,
  permiteVincularCuenta: true,
  permiteEvaluar: false,
  // Se permite volver a Borrador por si se abrió el registro por error y aún hay que corregir la lista.
  siguientes: ['evaluacion', 'borrador'],
};

const evaluacion: EstadoFase = {
  nombre: 'evaluacion',
  etiqueta: 'Evaluación',
  // RF-22: la lista ya no se re-importa en Evaluación; las correcciones puntuales van por otra vía.
  permiteImportar: false,
  // RF-07: quien entra tarde todavía puede vincularse y aparece como pendiente para su grupo.
  permiteVincularCuenta: true,
  permiteEvaluar: true,
  siguientes: ['cerrado'],
};

const cerrado: EstadoFase = {
  nombre: 'cerrado',
  etiqueta: 'Cerrado',
  permiteImportar: false,
  permiteVincularCuenta: false,
  permiteEvaluar: false,
  // RF-24: ampliar la fecha límite reabre el evento.
  siguientes: ['evaluacion'],
};

const ESTADOS: Record<NombreFase, EstadoFase> = { borrador, registro, evaluacion, cerrado };

export function estadoDeFase(nombre: NombreFase): EstadoFase {
  return ESTADOS[nombre];
}

export function esNombreFase(valor: string): valor is NombreFase {
  return (NOMBRES_FASE as readonly string[]).includes(valor);
}

export function puedeTransicionar(desde: NombreFase, hacia: NombreFase): boolean {
  return ESTADOS[desde].siguientes.includes(hacia);
}
