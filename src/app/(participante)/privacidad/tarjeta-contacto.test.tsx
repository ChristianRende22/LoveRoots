import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TarjetaContacto } from './tarjeta-contacto';

describe('TarjetaContacto (NUEVO-08)', () => {
  it('muestra el correo como enlace mailto cuando está configurado', () => {
    render(<TarjetaContacto correo="contacto.loveroots@gmail.com" />);
    expect(screen.getByRole('heading', { name: '¿Cómo contactarnos?' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'contacto.loveroots@gmail.com' })).toHaveAttribute(
      'href',
      'mailto:contacto.loveroots@gmail.com',
    );
  });

  it('sin correo configurado no muestra ningún enlace', () => {
    render(<TarjetaContacto />);
    expect(screen.getByText(/escribe al equipo de LoveRoots/)).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });
});
