// Agrega matchers como toBeInTheDocument() y toHaveAccessibleDescription() a expect.
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// Sin "globals: true", Testing Library no limpia sola: desmontamos lo renderizado tras cada test.
afterEach(() => cleanup());
