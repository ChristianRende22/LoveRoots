import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import prettier from 'eslint-config-prettier/flat';

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // Prohibido "any": obliga a tipar los datos que vienen de Supabase y de archivos.
      '@typescript-eslint/no-explicit-any': 'error',
      // Los imports de tipos separados ayudan a que el bundle del cliente no arrastre código de servidor.
      '@typescript-eslint/consistent-type-imports': 'error',
    },
  },
  {
    // Regla de arquitectura: el dominio no puede depender de infraestructura ni de Next/Supabase.
    files: ['src/modules/*/domain/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/infrastructure/**', '@/modules/*/infrastructure/*'],
              message: 'El dominio no depende de infraestructura.',
            },
            {
              group: ['next', 'next/*', '@supabase/*', 'react'],
              message: 'El dominio es TypeScript puro.',
            },
          ],
        },
      ],
    },
  },
  // Desactiva las reglas de formato que chocan con Prettier (Prettier formatea, ESLint busca bugs).
  prettier,
  globalIgnores(['.next/**', 'out/**', 'build/**', 'next-env.d.ts', 'design/**']),
]);

export default eslintConfig;
