import { fireEvent, render, screen } from '@testing-library/react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { DialogoConfirmacion } from './dialogo-confirmacion';

beforeAll(() => {
  // jsdom no implementa showModal: se simula abriendo el diálogo.
  HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
    this.open = true;
  });
});

describe('DialogoConfirmacion', () => {
  it('abre el diálogo con título y consecuencia enlazados por aria', () => {
    render(
      <DialogoConfirmacion
        textoDisparador="Pasar a Registro"
        titulo="¿Pasar a Registro?"
        descripcion="Los participantes podrán vincular su carnet."
      >
        <button type="submit">Confirmar</button>
      </DialogoConfirmacion>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Pasar a Registro' }));
    const dialogo = screen.getByRole('dialog', { name: '¿Pasar a Registro?' });
    expect(dialogo).toHaveAccessibleDescription('Los participantes podrán vincular su carnet.');
    expect(screen.getByRole('button', { name: 'Confirmar' })).toBeVisible();
  });
});
