import type { Correo, Destinatario, DestinatarioNuevos } from './correo';

/** Datos del evento que necesitan las plantillas (no la entidad completa: Interface Segregation). */
export interface DatosAviso {
  nombreEvento: string;
  /** Ya formateada en hora de El Salvador. */
  fechaLimite: string;
  urlApp: string;
}

/**
 * Escapa texto antes de meterlo en HTML. El nombre del evento y del participante los escribe
 * un humano: sin esto, un nombre como `<img src=x onerror=...>` se inyectaría en el correo.
 */
export function escaparHtml(texto: string): string {
  return texto
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function primerNombre(nombre: string): string {
  return nombre.trim().split(/\s+/)[0] ?? nombre;
}

/** Envoltura común: estilos en línea (los clientes de correo ignoran <style>) y texto oscuro sobre claro. */
function envolver(cuerpo: string, urlApp: string, textoBoton: string): string {
  const url = escaparHtml(urlApp);
  return `<!doctype html><html lang="es"><body style="margin:0;background:#F9FAFB;font-family:Nunito,Arial,sans-serif;color:#1F2937">
<div style="max-width:520px;margin:0 auto;padding:24px">
<p style="font-size:20px;font-weight:800;margin:0 0 16px">LoveRoots</p>
${cuerpo}
<p style="margin:24px 0"><a href="${url}" style="display:inline-block;background:#6EC6E9;color:#1F2937;font-weight:700;text-decoration:none;padding:12px 20px;border-radius:8px">${textoBoton}</a></p>
<p style="font-size:13px;color:#4B5563">Si el botón no funciona, copia este enlace: ${url}</p>
</div></body></html>`;
}

/** Aviso 1 de NUEVO-07: se abrió la evaluación. */
export function correoApertura(d: Destinatario, datos: DatosAviso): Correo {
  const nombre = primerNombre(d.nombre);
  const evento = datos.nombreEvento;
  return {
    para: d.correo,
    asunto: `Ya puedes evaluar a tu grupo: ${evento}`,
    texto: [
      `Hola ${nombre},`,
      `La evaluación 360 de "${evento}" ya está abierta.`,
      `Tienes hasta el ${datos.fechaLimite} para evaluar a tu grupo y a ti mismo.`,
      `Entra aquí: ${datos.urlApp}`,
    ].join('\n\n'),
    html: envolver(
      `<p>Hola ${escaparHtml(nombre)},</p>
<p>La evaluación 360 de <strong>${escaparHtml(evento)}</strong> ya está abierta.</p>
<p>Tienes hasta el <strong>${escaparHtml(datos.fechaLimite)}</strong> para evaluar a tu grupo y a ti mismo.</p>`,
      datos.urlApp,
      'Ir a evaluar',
    ),
  };
}

/** Avisos 3 y 4 de NUEVO-07: recordatorio a quien le faltan evaluaciones. */
export function correoRecordatorio(d: Destinatario, datos: DatosAviso): Correo {
  const nombre = primerNombre(d.nombre);
  const faltan = d.pendientes === 1 ? '1 evaluación' : `${d.pendientes} evaluaciones`;
  return {
    para: d.correo,
    asunto: `Te falta${d.pendientes === 1 ? '' : 'n'} ${faltan}: ${datos.nombreEvento}`,
    texto: [
      `Hola ${nombre},`,
      `Te falta${d.pendientes === 1 ? '' : 'n'} ${faltan} en "${datos.nombreEvento}".`,
      `La evaluación cierra el ${datos.fechaLimite}.`,
      `Entra aquí: ${datos.urlApp}`,
    ].join('\n\n'),
    html: envolver(
      `<p>Hola ${escaparHtml(nombre)},</p>
<p>Te falta${d.pendientes === 1 ? '' : 'n'} <strong>${faltan}</strong> en <strong>${escaparHtml(datos.nombreEvento)}</strong>.</p>
<p>La evaluación cierra el <strong>${escaparHtml(datos.fechaLimite)}</strong>.</p>`,
      datos.urlApp,
      'Terminar mis evaluaciones',
    ),
  };
}

/** Aviso 2 de NUEVO-07: llegaron compañeros nuevos a tu grupo y vuelves a tener evaluaciones pendientes. */
export function correoNuevosCompaneros(d: DestinatarioNuevos, datos: DatosAviso): Correo {
  const nombre = primerNombre(d.nombre);
  const uno = d.nuevos === 1;
  const llegada = uno
    ? 'Se registró 1 compañero nuevo'
    : `Se registraron ${d.nuevos} compañeros nuevos`;
  const faltan = d.pendientes === 1 ? '1 evaluación' : `${d.pendientes} evaluaciones`;
  return {
    para: d.correo,
    asunto: `${uno ? 'Llegó un compañero nuevo' : 'Llegaron compañeros nuevos'} a tu grupo: ${datos.nombreEvento}`,
    texto: [
      `Hola ${nombre},`,
      `${llegada} en tu grupo de "${datos.nombreEvento}", así que ahora te ${d.pendientes === 1 ? 'falta' : 'faltan'} ${faltan}.`,
      `Tienes hasta el ${datos.fechaLimite}.`,
      `Entra aquí: ${datos.urlApp}`,
    ].join('\n\n'),
    html: envolver(
      `<p>Hola ${escaparHtml(nombre)},</p>
<p>${llegada} en tu grupo de <strong>${escaparHtml(datos.nombreEvento)}</strong>, así que ahora te ${d.pendientes === 1 ? 'falta' : 'faltan'} <strong>${faltan}</strong>.</p>
<p>Tienes hasta el <strong>${escaparHtml(datos.fechaLimite)}</strong>.</p>`,
      datos.urlApp,
      'Evaluar a mis compañeros',
    ),
  };
}
