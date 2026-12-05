'use client';

import Link from 'next/link';
import { useActionState, useEffect, useRef, useState } from 'react';
import {
  COMENTARIO_MAXIMO,
  COMENTARIO_MINIMO,
  CRITERIOS,
  GUIA_ESCALA,
  type ClaveCriterio,
} from '@/modules/evaluaciones/domain/criterios';
import {
  largoComentario,
  validarEvaluacion,
  type EntradaEvaluacion,
} from '@/modules/evaluaciones/domain/evaluacion';
import { claveBorrador, guardarBorrador, leerBorrador } from '@/modules/evaluaciones/ui/borrador';
import { mensajeCampo } from '@/modules/evaluaciones/ui/mensajes';
import { Alerta } from '@/shared/ui/alerta';
import { Boton } from '@/shared/ui/boton';
import { EscalaNota } from '@/shared/ui/escala-nota';
import { enviarEvaluacion, type EstadoEvaluacion } from './acciones';

const VACIA: EntradaEvaluacion = { notas: {}, fortalezas: '', mejoras: '' };

/**
 * "Formulario de evaluación" (diseño v2): 5 escalas, 2 comentarios, guía de escala,
 * borrador local y confirmación antes del envío definitivo.
 */
export function FormularioEvaluacion({
  eventoId,
  evaluadoId,
  primerNombre,
  anterior,
  siguiente,
}: {
  eventoId: string;
  evaluadoId: string;
  primerNombre: string;
  anterior?: string;
  siguiente?: string;
}) {
  const [estado, accion, enviando] = useActionState<EstadoEvaluacion, FormData>(
    enviarEvaluacion,
    {},
  );
  const [entrada, setEntrada] = useState<EntradaEvaluacion>(VACIA);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [borradorGuardado, setBorradorGuardado] = useState(false);
  const cargado = useRef(false);
  const dialogo = useRef<HTMLDialogElement>(null);
  const clave = claveBorrador(eventoId, evaluadoId);

  // Al abrir: recupera el borrador de este dispositivo (si hay).
  useEffect(() => {
    const previo = leerBorrador(window.localStorage, clave);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage solo existe en el navegador
    if (previo) setEntrada(previo);
    cargado.current = true;
  }, [clave]);

  // Cada cambio se guarda en el dispositivo (no en el servidor).
  useEffect(() => {
    if (!cargado.current) return;
    setBorradorGuardado(guardarBorrador(window.localStorage, clave, entrada));
  }, [clave, entrada]);

  const erroresVisibles = { ...estado.campos, ...errores };
  const setNota = (c: ClaveCriterio, n: number) => {
    setEntrada((e) => ({ ...e, notas: { ...e.notas, [c]: n } }));
    setErrores((previos) => {
      const resto = { ...previos };
      delete resto[c];
      return resto;
    });
  };

  /** Valida en el navegador antes de preguntar "¿Enviar?": feedback inmediato por campo. */
  function pedirConfirmacion() {
    const r = validarEvaluacion(entrada);
    if (!r.ok) {
      setErrores(Object.fromEntries(r.error.map((e) => [e.campo, mensajeCampo(e)])));
      return;
    }
    setErrores({});
    dialogo.current?.showModal();
  }

  return (
    <>
      <details className="border-outline rounded-lg border p-4">
        <summary className="cursor-pointer font-bold">Guía de escala (1–10)</summary>
        <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {GUIA_ESCALA.map((g) => (
            <div key={g.rango} className="bg-surface-container rounded-lg p-3">
              <dt className="font-bold">{g.rango}</dt>
              <dd className="text-ink-muted text-sm">{g.texto}</dd>
            </div>
          ))}
        </dl>
      </details>

      <form id="form-evaluacion" action={accion} className="flex flex-col gap-5" noValidate>
        <input type="hidden" name="eventoId" value={eventoId} />
        <input type="hidden" name="evaluadoId" value={evaluadoId} />
        {CRITERIOS.map((c, i) => (
          <EscalaNota
            key={c.clave}
            nombre={c.clave}
            titulo={`${i + 1}. ${c.nombre}`}
            descripcion={c.descripcion}
            valor={entrada.notas[c.clave] ?? null}
            onCambio={(n) => setNota(c.clave, n)}
            error={erroresVisibles[c.clave]}
          />
        ))}
        <Comentario
          nombre="fortalezas"
          etiqueta="Fortalezas principales (obligatorio)"
          placeholder={`¿Qué hace bien ${primerNombre}? Da un ejemplo concreto.`}
          valor={entrada.fortalezas}
          onCambio={(v) => setEntrada((e) => ({ ...e, fortalezas: v }))}
          error={erroresVisibles.fortalezas}
        />
        <Comentario
          nombre="mejoras"
          etiqueta="Áreas de mejora (obligatorio)"
          placeholder={`¿Qué le ayudaría a ${primerNombre} a mejorar?`}
          valor={entrada.mejoras}
          onCambio={(v) => setEntrada((e) => ({ ...e, mejoras: v }))}
          error={erroresVisibles.mejoras}
        />
      </form>

      {estado.error && <Alerta tono="error">{estado.error}</Alerta>}
      {Object.keys(errores).length > 0 && (
        <Alerta tono="error">
          Te falta completar {Object.keys(errores).length} campo(s) marcados en rojo.
        </Alerta>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-3">
          {anterior && (
            <Link
              href={anterior}
              className="border-campo inline-flex min-h-11 items-center rounded-lg border px-4 text-sm font-bold"
            >
              <span aria-hidden="true">‹&nbsp;</span>Anterior
            </Link>
          )}
          {siguiente && (
            <Link
              href={siguiente}
              className="border-campo inline-flex min-h-11 items-center rounded-lg border px-4 text-sm font-bold"
            >
              Siguiente<span aria-hidden="true">&nbsp;›</span>
            </Link>
          )}
        </div>
        <Boton onClick={pedirConfirmacion} disabled={enviando}>
          {enviando ? 'Enviando…' : 'Enviar evaluación'}
        </Boton>
      </div>
      <p role="status" className="text-ink-muted text-sm">
        {borradorGuardado ? '✓ Borrador guardado en este dispositivo' : ''}
      </p>

      {/* Fuera del <form>: un <form method="dialog"> no puede ir anidado. El botón confirma con form="…". */}
      <dialog
        ref={dialogo}
        aria-labelledby="titulo-enviar"
        className="bg-surface text-ink m-auto w-[min(28rem,calc(100%-2rem))] rounded-lg p-6 backdrop:bg-black/40"
      >
        <h2 id="titulo-enviar" className="text-title font-bold">
          ¿Enviar evaluación?
        </h2>
        <p className="text-ink-muted mt-2 text-sm">Una vez enviada no se puede editar.</p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row-reverse">
          <Boton
            type="submit"
            form="form-evaluacion"
            anchoCompleto
            disabled={enviando}
            onClick={() => dialogo.current?.close()}
          >
            Confirmar envío
          </Boton>
          <Boton variante="secundario" anchoCompleto onClick={() => dialogo.current?.close()}>
            Cancelar
          </Boton>
        </div>
      </dialog>
    </>
  );
}

function Comentario({
  nombre,
  etiqueta,
  placeholder,
  valor,
  onCambio,
  error,
}: {
  nombre: string;
  etiqueta: string;
  placeholder: string;
  valor: string;
  onCambio: (v: string) => void;
  error?: string;
}) {
  const largo = largoComentario(valor);
  const id = `comentario-${nombre}`;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-bold">
        {etiqueta}
      </label>
      <textarea
        id={id}
        name={nombre}
        value={valor}
        onChange={(e) => onCambio(e.target.value)}
        placeholder={placeholder}
        maxLength={COMENTARIO_MAXIMO + 50}
        aria-invalid={error ? true : undefined}
        aria-describedby={`${id}-ayuda${error ? ` ${id}-error` : ''}`}
        className={[
          'bg-surface text-ink placeholder:text-ink-muted min-h-28 rounded-lg px-4 py-3 text-base',
          error ? 'border-2 border-[#B4234A]' : 'border-campo border',
        ].join(' ')}
      />
      <div id={`${id}-ayuda`} className="text-ink-muted flex justify-between text-sm">
        <span>
          Mínimo {COMENTARIO_MINIMO}, máximo {COMENTARIO_MAXIMO} caracteres
        </span>
        <span className="tabular-nums">
          {largo} / {COMENTARIO_MAXIMO}
        </span>
      </div>
      {error && (
        <p id={`${id}-error`} className="text-sm font-bold text-[#9F1239]">
          {error}
        </p>
      )}
    </div>
  );
}
