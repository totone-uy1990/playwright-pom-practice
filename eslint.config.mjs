// @ts-check
import eslintConfigPrettier from 'eslint-config-prettier';
import pluginPlaywright from 'eslint-plugin-playwright';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      'node_modules/**',
      'playwright-report/**',
      'test-results/**',
      'blob-report/**',
      'playwright/.cache/**',
      'playwright/.auth/**',
      '.agents/**',
    ],
  },

  // Base JS/TS rules. `recommended` is the non type-checked preset, so no
  // tsconfig.json is required.
  tseslint.configs.recommended,

  {
    files: ['**/*.{js,mjs,cjs,ts,mts,cts}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: {
        ...globals.node,
      },
    },
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },

  // Playwright-specific rules only apply to spec files.
  {
    files: ['e2e/**/*.spec.ts', 'tests/**/*.spec.ts'],
    ...pluginPlaywright.configs['flat/recommended'],
  },

  // Must stay last: turns off rules that conflict with Prettier formatting.
  eslintConfigPrettier,
);
