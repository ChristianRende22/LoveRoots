import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const signInWithOAuth = vi.fn();
let query = '';

vi.mock('@/shared/lib/supabase/client', () => ({
  crearClienteNavegador: () => ({ auth: { signInWithOAuth } }),
}));
vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(query),
}));

const { BotonGoogle } = await import('./boton-google');

beforeEach(() => {
  signInWithOAuth.mockReset();
  signInWithOAuth.mockResolvedValue({ error: null });
  query = '';
});

describe('BotonGoogle', () => {
  it('usa el origen de la página para el redirectTo, no NEXT_PUBLIC_SITE_URL', async () => {
    render(<BotonGoogle />);
    await userEvent.click(screen.getByRole('button', { name: /continuar con google/i }));

    expect(signInWithOAuth).toHaveBeenCalledWith(
      expect.objectContaining({
        provider: 'google',
        options: expect.objectContaining({
          redirectTo: `${window.location.origin}/auth/callback`,
        }),
      }),
    );
  });

  it('muestra el error cuando el callback regresa con ?motivo=', () => {
    query = 'motivo=intercambio';
    render(<BotonGoogle />);
    expect(screen.getByRole('alert')).toHaveTextContent(/no pudimos iniciar tu sesión/i);
  });
});
