'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import type {
  FilaCruda,
  ResultadoValidacion,
} from '@/modules/participantes/domain/validacion-importacion';
import { validarImportacion } from '@/modules/participantes/domain/validacion-importacion';
import { elegirLector, LECTORES } from '@/modules/participantes/infrastructure/lectores';
import { MENSAJES_IMPORTACION } from '@/modules/participantes/ui/mensajes-importacion';
import { MAXIMO_FILAS_IMPORTACION } from '@/modules/participantes/application/importar-participantes';
import { obtenerContenedor } from '@/server/contenedor';
import { requerirAdmin } from '@/server/guardias';

const TAMANO_MAXIMO = 4 * 1024 * 1024;

export type EstadoImportacion =
  | { paso: 'subir'; error?: string }
  | {
      paso: 'revisar';
      nombreArchivo: string;
      filasCrudas: FilaCruda[];
      resultado: ResultadoValidacion;
      error?: string;
    };

/** Paso 1: lee el archivo (Strategy según extensión) y valida. No guarda nada todavía. */
export async function revisarArchivo(
  _previo: EstadoImportacion,
  datos: FormData,
): Promise<EstadoImportacion> {
  await requerirAdmin();
  const archivo = datos.get('archivo');
  if (!(archivo instanceof File) || archivo.size === 0)
    return { paso: 'subir', error: 'Elige un archivo.' };
  if (archivo.size > TAMANO_MAXIMO) return { paso: 'subir', error: 'El archivo pesa más de 4 MB.' };

  try {
    const lector = elegirLector(archivo.name, LECTORES);
    const filasCrudas = await lector.leer(await archivo.arrayBuffer());
    if (filasCrudas.length > MAXIMO_FILAS_IMPORTACION) {
      return {
        paso: 'subir',
        error: `Máximo ${MAXIMO_FILAS_IMPORTACION} participantes por carga.`,
      };
    }
    return {
      paso: 'revisar',
      nombreArchivo: archivo.name,
      filasCrudas,
      resultado: validarImportacion(filasCrudas),
    };
  } catch (e) {
    // Los errores de los lectores (formato, columnas) ya traen un mensaje pensado para el admin.
    return { paso: 'subir', error: e instanceof Error ? e.message : 'No pudimos leer el archivo.' };
  }
}

// Las filas vuelven del navegador: se validan con zod antes de tocarlas (nunca confiar en el cliente).
const esquemaFilas = z
  .array(
    z.object({
      numeroFila: z.number().int(),
      carnet: z.string(),
      nombre: z.string(),
      grupo: z.string(),
    }),
  )
  .max(MAXIMO_FILAS_IMPORTACION);

/** Paso 2: importa las filas válidas. El caso de uso vuelve a validar todo en el servidor. */
export async function confirmarImportacion(
  previo: EstadoImportacion,
  datos: FormData,
): Promise<EstadoImportacion> {
  await requerirAdmin();
  const eventoId = String(datos.get('eventoId') ?? '');
  const filas = esquemaFilas.safeParse(JSON.parse(String(datos.get('filas') ?? '[]')));
  if (!filas.success)
    return { paso: 'subir', error: 'Los datos del archivo llegaron dañados. Súbelo otra vez.' };

  const { importarParticipantes } = await obtenerContenedor();
  try {
    const r = await importarParticipantes.ejecutar(eventoId, filas.data);
    if (!r.ok) return { ...previo, error: MENSAJES_IMPORTACION[r.error] } as EstadoImportacion;
  } catch (e) {
    // Caso típico: un carnet del archivo ya existía en el evento (UNIQUE). La transacción no guardó nada.
    const mensaje =
      e instanceof Error && e.message.includes('duplicate')
        ? 'Algún carnet del archivo ya está cargado en este evento. No se importó nada.'
        : 'No se pudo importar. No se guardó ningún participante.';
    return { ...previo, error: mensaje } as EstadoImportacion;
  }
  redirect(`/admin/eventos/${eventoId}`);
}
