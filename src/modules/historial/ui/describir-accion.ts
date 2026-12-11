/** Convierte una entrada del historial en una frase legible ("Agregó a ana@gmail.com como admin"). */
export function describirAccion(accion: string, detalle: Record<string, unknown>): string {
  const t = (clave: string) => {
    const v = detalle[clave];
    return typeof v === 'string' || typeof v === 'number' ? String(v) : '';
  };
  switch (accion) {
    case 'admin.agregar':
      return `Agregó a ${t('correo')} como admin`;
    case 'admin.quitar':
      return `Quitó el acceso de ${t('correo')}`;
    case 'admin.hacer_dueno':
      return `Hizo dueño a ${t('correo')}`;
    case 'admin.quitar_dueno':
      return `Volvió admin a ${t('correo')} (ya no es dueño)`;
    case 'evento.crear':
      return `Creó el evento "${t('nombre')}"`;
    case 'evento.editar':
      return `Editó el evento "${t('nombre')}"`;
    case 'evento.eliminar':
      return `Eliminó el evento "${t('nombre')}"`;
    case 'evento.cambiar_fase':
      return `Cambió la fase de ${t('desde')} a ${t('hacia')}`;
    case 'participantes.importar':
      return `Importó ${t('importados')} participantes`;
    case 'participante.agregar':
      return `Agregó a ${t('nombre')} al grupo ${t('grupo')}`;
    case 'participante.editar':
      return `Editó a ${t('nombre')} (grupo ${t('grupo')})`;
    case 'participante.eliminar':
      return `Eliminó a ${t('nombre')} (${t('carnet')})`;
    case 'grupo.asignar_lider':
      return `Marcó a ${t('nombre')} como líder del grupo ${t('grupo')}`;
    case 'lider.reclamar':
      return `Un participante pidió ser líder del grupo ${t('grupo')}`;
    case 'lider.ceder':
      return `El líder del grupo ${t('grupo')} cedió el liderazgo a otro integrante`;
    case 'entrega.subir':
      return `El grupo ${t('grupo')} subió su PDF`;
    case 'correo.apertura':
      return `Envió el aviso de apertura (${t('enviados')} enviados, ${t('fallidos')} fallidos)`;
    case 'correo.recordatorio':
      return `Recordó a pendientes (${t('enviados')} enviados, ${t('fallidos')} fallidos)`;
    case 'correo.recordatorio_24h':
      return `Recordatorio automático antes del cierre (${t('enviados')} enviados, ${t('fallidos')} fallidos)`;
    case 'correo.registro_tardio':
      return `Aviso automático de compañeros nuevos en el grupo (${t('enviados')} enviados, ${t('fallidos')} fallidos)`;
    case 'exportar.csv':
      return t('tipo') === 'detalle'
        ? 'Exportó el CSV de detalle de evaluaciones'
        : 'Exportó el CSV de resumen por participante';
    default:
      return accion;
  }
}
