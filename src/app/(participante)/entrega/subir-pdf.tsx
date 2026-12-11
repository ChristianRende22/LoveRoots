'use client';

import { useRef, useState } from 'react';
import { MAX_BYTES_PDF, nombreArchivoEntrega } from '@/modules/entregas/domain/entrega';
import { crearClienteNavegador } from '@/shared/lib/supabase/client';
import { Alerta } from '@/shared/ui/alerta';
import { Boton } from '@/shared/ui/boton';
import { confirmarSubida, prepararSubida } from './acciones';

/**
 * Subida del PDF (solo el líder). Flujo en 3 pasos para no pasar el archivo por Vercel
 * (su límite de cuerpo es ~4.5 MB): 1) el servidor da permiso, 2) el navegador sube directo
 * al bucket, 3) el servidor revisa los bytes y lo vuelve la versión vigente.
 */
export function SubirPdf({
  eventoId,
  grupo,
  eventoNombre,
  reemplazar,
}: {
  eventoId: string;
  grupo: number;
  eventoNombre: string;
  reemplazar: boolean;
}) {
  const entrada = useRef<HTMLInputElement>(null);
  const [estado, setEstado] = useState<'libre' | 'subiendo'>('libre');
  const [mensaje, setMensaje] = useState<{ tipo: 'error' | 'exito'; texto: string } | null>(null);

  async function subir(archivo: File) {
    setMensaje(null);
    // Revisión rápida en el navegador solo para dar el aviso al instante; la real es la del servidor.
    if (archivo.size > MAX_BYTES_PDF) {
      setMensaje({ tipo: 'error', texto: 'El archivo pesa más de 10 MB.' });
      return;
    }
    if (archivo.type !== 'application/pdf' && !archivo.name.toLowerCase().endsWith('.pdf')) {
      setMensaje({ tipo: 'error', texto: 'El archivo no es un PDF válido.' });
      return;
    }

    setEstado('subiendo');
    try {
      const permiso = await prepararSubida(eventoId);
      if (!permiso.ok) {
        setMensaje({ tipo: 'error', texto: permiso.error });
        return;
      }
      const { error } = await crearClienteNavegador()
        .storage.from('entregas')
        .uploadToSignedUrl(permiso.ruta, permiso.token, archivo, {
          contentType: 'application/pdf',
        });
      if (error) {
        setMensaje({ tipo: 'error', texto: 'No se pudo subir el archivo. Inténtalo de nuevo.' });
        return;
      }
      const r = await confirmarSubida(eventoId, permiso.ruta, archivo.name);
      setMensaje(
        r.error ? { tipo: 'error', texto: r.error } : { tipo: 'exito', texto: r.exito ?? '' },
      );
    } catch {
      setMensaje({ tipo: 'error', texto: 'No se pudo subir el archivo. Inténtalo de nuevo.' });
    } finally {
      setEstado('libre');
      if (entrada.current) entrada.current.value = '';
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="bg-primary-container border-primary flex flex-col items-center gap-2 rounded-lg border-2 border-dashed p-6 text-center">
        <p className="font-bold">{reemplazar ? 'Reemplazar el PDF' : 'Sube el PDF del grupo'}</p>
        <p className="text-sm">
          Solo PDF, máximo 10 MB. Nombre sugerido:{' '}
          <span className="font-mono break-words">{nombreArchivoEntrega(grupo, eventoNombre)}</span>
        </p>
        <input
          ref={entrada}
          type="file"
          accept="application/pdf,.pdf"
          className="sr-only"
          id="archivo-entrega"
          aria-label="Elegir PDF"
          onChange={(e) => {
            const archivo = e.target.files?.[0];
            if (archivo) void subir(archivo);
          }}
        />
        <Boton
          variante={reemplazar ? 'secundario' : 'primario'}
          className="mt-2 w-full sm:w-auto"
          disabled={estado === 'subiendo'}
          onClick={() => entrada.current?.click()}
        >
          {estado === 'subiendo' ? 'Subiendo…' : reemplazar ? 'Reemplazar' : 'Elegir PDF'}
        </Boton>
        {estado === 'subiendo' && (
          <progress aria-label="Subiendo el PDF" className="accent-ink mt-2 h-3 w-full" />
        )}
      </div>
      <div aria-live="polite">
        {mensaje && <Alerta tono={mensaje.tipo}>{mensaje.texto}</Alerta>}
      </div>
    </div>
  );
}
