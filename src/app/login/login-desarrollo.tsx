'use client';

import { useActionState } from 'react';
import { Alerta } from '@/shared/ui/alerta';
import { Boton } from '@/shared/ui/boton';
import { CampoTexto } from '@/shared/ui/campo-texto';
import { entrarDesarrollo, type EstadoLoginDev } from './acciones-desarrollo';

const CUENTAS = ['dueno', 'admin', 'ana', 'luis'];

/** Formulario visible solo en local (ver loginDesarrolloActivo). No existe en producción. */
export function LoginDesarrollo() {
  const [estado, accion, enviando] = useActionState<EstadoLoginDev, FormData>(entrarDesarrollo, {});
  return (
    <details className="border-campo w-full rounded-lg border border-dashed p-4 text-left">
      <summary className="cursor-pointer text-sm font-bold">Entrar (solo desarrollo)</summary>
      <form action={accion} className="mt-4 flex flex-col gap-3">
        <CampoTexto
          etiqueta="Correo"
          name="correo"
          type="email"
          defaultValue="dueno@loveroots.test"
          list="cuentas-demo"
          ayuda="dueno@, admin@, ana@ o luis@loveroots.test"
        />
        <datalist id="cuentas-demo">
          {CUENTAS.map((c) => (
            <option key={c} value={`${c}@loveroots.test`} />
          ))}
        </datalist>
        <CampoTexto
          etiqueta="Contraseña"
          name="contrasena"
          type="password"
          defaultValue="loveroots123"
        />
        {estado.error && <Alerta tono="error">{estado.error}</Alerta>}
        <Boton type="submit" variante="secundario" disabled={enviando}>
          {enviando ? 'Entrando…' : 'Entrar'}
        </Boton>
      </form>
    </details>
  );
}
