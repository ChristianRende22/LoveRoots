import { err, ok, type Result } from '@/shared/domain/result';

/** Lo que el admin escribe en "Crear evento" / "Editar evento". */
export interface DatosEvento {
  nombre: string;
  descripcion: string | null;
  fechaLimite: Date | null;
  fechaLimitePdf: Date | null;
}

export type ErrorDatosEvento =
  | 'NOMBRE_VACIO'
  | 'NOMBRE_MUY_LARGO'
  | 'DESCRIPCION_MUY_LARGA'
  | 'FECHA_EN_EL_PASADO'
  | 'FECHA_PDF_EN_EL_PASADO';

const LARGO_MAXIMO_NOMBRE = 120;
const LARGO_MAXIMO_DESCRIPCION = 500;

/**
 * Validación compartida por crear y editar (antes vivía solo en CrearEvento).
 * Al extraerla se evita duplicar las reglas en EditarEvento (smell: Duplicated Code).
 * Devuelve los datos ya limpios (sin espacios de más, descripción vacía = null).
 */
export function validarDatosEvento(
  datos: DatosEvento,
  ahora: Date,
): Result<DatosEvento, ErrorDatosEvento> {
  const nombre = datos.nombre.trim();
  if (nombre.length === 0) return err('NOMBRE_VACIO');
  if (nombre.length > LARGO_MAXIMO_NOMBRE) return err('NOMBRE_MUY_LARGO');

  const descripcion = datos.descripcion?.trim() || null;
  if (descripcion && descripcion.length > LARGO_MAXIMO_DESCRIPCION)
    return err('DESCRIPCION_MUY_LARGA');

  if (datos.fechaLimite && datos.fechaLimite.getTime() <= ahora.getTime())
    return err('FECHA_EN_EL_PASADO');
  if (datos.fechaLimitePdf && datos.fechaLimitePdf.getTime() <= ahora.getTime()) {
    return err('FECHA_PDF_EN_EL_PASADO');
  }
  return ok({
    nombre,
    descripcion,
    fechaLimite: datos.fechaLimite,
    fechaLimitePdf: datos.fechaLimitePdf,
  });
}
