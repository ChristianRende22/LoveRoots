import type { NombreFase } from '../domain/fase';

export interface TextoTransicion {
  boton: string;
  titulo: string;
  /** Qué pasa al confirmar: el diseño v2 pide explicarlo antes de cada cambio de fase. */
  consecuencia: string;
}

/**
 * Textos del diálogo "Pasar a X". Se separa del State (fase.ts) a propósito:
 * el State decide QUÉ transiciones existen; esto solo decide CÓMO se le explican al admin.
 * Así cambiar un texto no toca reglas de negocio (Single Responsibility).
 */
export function textoTransicion(desde: NombreFase, hacia: NombreFase): TextoTransicion {
  if (desde === 'cerrado' && hacia === 'evaluacion') {
    return {
      boton: 'Reabrir evaluación',
      titulo: '¿Reabrir la evaluación?',
      consecuencia:
        'Quien no terminó podrá volver a enviar hasta la fecha límite. Revisa que la fecha límite esté en el futuro.',
    };
  }
  const TEXTOS: Record<NombreFase, TextoTransicion> = {
    borrador: {
      boton: 'Volver a Borrador',
      titulo: '¿Volver a Borrador?',
      consecuencia:
        'Los participantes dejarán de poder vincular su carnet hasta que vuelvas a abrir el registro.',
    },
    registro: {
      boton: 'Pasar a Registro',
      titulo: '¿Pasar a Registro?',
      consecuencia:
        'Los participantes podrán entrar con Google y vincular su carnet. Todavía no pueden evaluar.',
    },
    evaluacion: {
      boton: 'Pasar a Evaluación',
      titulo: '¿Abrir la evaluación?',
      consecuencia:
        'Los participantes podrán evaluar a su grupo hasta la fecha límite, la lista ya no se podrá re-importar y se enviará un correo de aviso a todos los registrados.',
    },
    cerrado: {
      boton: 'Cerrar evento',
      titulo: '¿Cerrar el evento?',
      consecuencia:
        'Nadie más podrá enviar evaluaciones. Podrás reabrirlo ampliando la fecha límite.',
    },
  };
  return TEXTOS[hacia];
}
