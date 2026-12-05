import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { EscalaNota } from './escala-nota';

function Envoltorio() {
  const [valor, setValor] = useState<number | null>(null);
  return (
    <EscalaNota
      nombre="comunicacion"
      titulo="1. Comunicación"
      descripcion="Escucha con atención y expresa sus ideas con claridad."
      valor={valor}
      onCambio={setValor}
    />
  );
}

describe('EscalaNota', () => {
  it('es un grupo de 10 opciones con nombre accesible', () => {
    render(<Envoltorio />);
    expect(screen.getByRole('group', { name: '1. Comunicación' })).toBeInTheDocument();
    expect(screen.getAllByRole('radio')).toHaveLength(10);
  });

  it('marca la nota elegida con click', async () => {
    render(<Envoltorio />);
    await userEvent.click(screen.getByText('7'));
    expect(screen.getByRole('radio', { name: '7' })).toBeChecked();
  });

  it('se puede cambiar con las flechas del teclado', async () => {
    render(<Envoltorio />);
    await userEvent.click(screen.getByText('5'));
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('radio', { name: '6' })).toBeChecked();
  });
});
