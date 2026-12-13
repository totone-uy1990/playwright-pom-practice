import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

import { defineConfig, devices } from '@playwright/test';

/* Node no carga un archivo de entorno por sí solo, y Playwright tampoco:
 * un .env en la raíz del repo solo llega a process.env si alguien lo lee.
 * Este es el lector sin dependencias (Node >= 20.12).
 *
 * La ruta es explícita porque la default se resuelve desde el directorio de
 * trabajo actual: `npx playwright test` desde la raíz del repo encuentra el
 * archivo, desde cualquier otro lado no.
 *
 * Si el archivo no existe: no hacemos nada, así las corridas de UI que no
 * necesitan token siguen funcionando. Si existe pero está mal armado:
 * loadEnvFile tira y la corrida se corta con el error real de parseo, en vez
 * de seguir como si no hubiera token (un error tragado acá es cómo un typo
 * se convierte en un 404 una hora después). El shell sigue ganando sobre el
 * archivo, que es lo que CI necesita. */
const ENV_FILE = resolve(process.cwd(), '.env');
if (existsSync(ENV_FILE)) process.loadEnvFile(ENV_FILE);

/**
 * Lee variables de entorno desde un archivo.
 * https://github.com/motdotla/dotenv
 */
// import dotenv from 'dotenv';
// import path from 'path';
// dotenv.config({ path: path.resolve(__dirname, '.env') });

/* Donde arranca cada test. Un solo lugar, así un spec no repite la URL y un
 * futuro ambiente de staging es un cambio de una línea. Ojo: el path final
 * importa; un spec resuelve las URLs relativas contra él, así que
 * `page.goto('./')` cae en el sandbox, no en la raíz de GitHub Pages. */
const SANDBOX = 'https://thefreerangetester.github.io/sandbox-automation-testing/';

/* Donde viven los specs de API. No son tests de browser: llaman a
 * api.github.com a través del fixture `request` de Playwright, entonces
 * necesitan su propio proyecto y los proyectos de browser tienen que ignorar
 * la carpeta. Si no, el spec de API también corre bajo
 * chromium/firefox/webkit contra SANDBOX y `POST /repos/...` cae en
 * GitHub Pages, que responde 405 (no un 401, no un 201). */
const API_TEST_DIR = 'APITest';

/**
 * Ver https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  testDir: './tests',
  /* Corre los tests en archivos en paralelo */
  fullyParallel: true,
  /* Rompe el build en CI si dejaste un test.only por accidente en el código. */
  forbidOnly: !!process.env.CI,
  /* Reintenta solo en CI */
  retries: process.env.CI ? 2 : 0,
  /* Saca el paralelismo en CI. */
  workers: process.env.CI ? 1 : undefined,
  /* Reporter a usar. Ver https://playwright.dev/docs/test-reporters.
   * `github` anota los fallos inline en la vista de diff de Actions; no hace
   * nada fuera de GitHub Actions, pero el branch mantiene la salida local
   * limpia. */
  reporter: process.env.CI
    ? [['github'], ['list'], ['html', { open: 'never' }]]
    : [['list'], ['html', { open: 'never' }]],
  /* Las aserciones web-first reintentan hasta que se acabe este presupuesto.
   * 5s es el default y queda corto para un sitio público por la red: 10s
   * compra un round trip lento sin esconder un bug real. */
  expect: { timeout: 10_000 },
  /* Configuración compartida por todos los proyectos de abajo.
   * Ver https://playwright.dev/docs/api/class-testoptions. */
  use: {
    /* URL base usada por cada `page.goto` con un path relativo. */
    baseURL: SANDBOX,

    /* Tope duro en lugar de los defaults ilimitados de Playwright: en CI un
     * click o navegación colgada se queda hasta el timeout de 60 minutos del
     * job sin output que explique por qué. */
    actionTimeout: 15_000,
    navigationTimeout: 30_000,

    /* Guarda el trace en caso de fallo, también cuando corre local sin retries.
       Ver https://playwright.dev/docs/trace-viewer */
    trace: 'retain-on-failure',

    /* Toma un screenshot solo cuando un test falla. */
    screenshot: 'only-on-failure',
  },

  /* Configura proyectos para los navegadores principales */
  projects: [
    {
      name: 'chromium',
      testIgnore: `${API_TEST_DIR}/**`,
      use: { ...devices['Desktop Chrome'] },
    },

    {
      name: 'firefox',
      testIgnore: `${API_TEST_DIR}/**`,
      use: { ...devices['Desktop Firefox'] },
    },

    {
      name: 'webkit',
      testIgnore: `${API_TEST_DIR}/**`,
      use: { ...devices['Desktop Safari'] },
    },

    {
      name: 'API Tests',
      /* testMatch es un filtro **adentro** de testDir, nunca una ruta. Los dos
       * se resuelven relativos al proyecto, entonces apuntar testDir a la
       * carpeta de API y matchear todo *.spec.ts adentro evita que un
       * helpers.ts al lado de los specs se colecte como archivo de test. */
      testDir: `./tests/${API_TEST_DIR}`,
      testMatch: '**/*.spec.ts',
      use: {
        baseURL: 'https://api.github.com',
        extraHTTPHeaders: {
          Accept: 'application/vnd.github+json',
          'X-GitHub-Api-Version': '2022-11-28',
          /* Sin token, sin header. Mandar `Bearer undefined` gana un 401 que
           * se lee como "token inválido", cuando el problema real es que la
           * variable nunca llegó. */
          ...(process.env.API_TOKEN ? { Authorization: `Bearer ${process.env.API_TOKEN}` } : {}),
        },
      },
    },

    /* Testea contra viewports móviles. */
    // {
    //   name: 'Mobile Chrome',
    //   use: { ...devices['Pixel 5'] },
    // },
    // {
    //   name: 'Mobile Safari',
    //   use: { ...devices['iPhone 12'] },
    // },

    /* Testea contra navegadores con marca. */
    // {
    //   name: 'Microsoft Edge',
    //   use: { ...devices['Desktop Edge'], channel: 'msedge' },
    // },
    // {
    //   name: 'Google Chrome',
    //   use: { ...devices['Desktop Chrome'], channel: 'chrome' },
    // },
  ],

  /* Corre tu dev server local antes de arrancar los tests */
  // webServer: {
  //   command: 'npm run start',
  //   url: 'http://localhost:3000',
  //   reuseExistingServer: !process.env.CI,
  // },
});
