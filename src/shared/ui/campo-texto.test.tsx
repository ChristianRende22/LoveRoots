import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Casilla } from './casilla';
import { CampoTexto } from './campo-texto';

describe('CampoTexto', () => {
  it('conecta la etiqueta y la ayuda con el input', () => {
    render(<CampoTexto etiqueta="Carnet" ayuda="8 dígitos numéricos, sin guiones" />);
    const input = screen.getByLabelText('Carnet');
    expect(input).toHaveAccessibleDescription('8 dígitos numéricos, sin guiones');
    expect(input).not.toHaveAttribute('aria-invalid');
  });

  it('marca el input como inválido y lee el error', () => {
    render(<CampoTexto etiqueta="Carnet" error="El carnet debe tener 8 dígitos" />);
    const input = screen.getByLabelText('Carnet');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('El carnet debe tener 8 dígitos');
  });
});

describe('Casilla', () => {
  it('es un checkbox nativo con su texto como nombre', () => {
    render(<Casilla>He leído el aviso de privacidad</Casilla>);
    expect(
      screen.getByRole('checkbox', { name: 'He leído el aviso de privacidad' }),
    ).toBeInTheDocument();
  });
});
