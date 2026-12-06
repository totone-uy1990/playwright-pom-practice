// Plantilla de spec para este proyecto.
// Copiala a `tests/<feature>.spec.ts` y reemplazá los placeholders.
// Convenciones completas: `../SKILL.md`.
//
// Lo que esta plantilla ya respeta:
//   - título libre en español, sin Gherkin
//   - un `test.step` por fase, con nombres Dado / Cuando / Entonces / Y
//   - tag obligatorio del vocabulario cerrado: @smoke | @regression | @slow
//   - `getByRole` primero; CSS solo como plan B, comentado
//   - aserciones web-first, siempre con mensaje propio
//   - datos hardcodeados arriba, helpers fuera del describe, sin hooks
//   - el describe NO envuelve tests: solo config del grupo, y después los tests
import { test, expect, type Locator } from '@playwright/test';

// Datos de prueba: hardcodeados y al tope del archivo.
// El dominio vive en `playwright.config.ts` (`use.baseURL`), así que acá va una
// ruta relativa: el spec nunca repite la URL base.
const HOME: string = '/';

const OPCION_ELEGIDA = 'Fútbol';

// Helpers arriba y fuera del describe: los comparten todos los tests del archivo.
/** Falla nombrando la opción que falta y listando las que sí existen. */
async function expectOptionAvailable(dropdown: Locator, option: string) {
    const available = await dropdown.locator('option').allTextContents();

    await expect(
        dropdown.getByRole('option', { name: option, exact: true }),
        `El dropdown no contiene la opción "${option}". Opciones disponibles: ${available.join(' | ')}`,
    ).toHaveCount(1);
}

// ---------------------------------------------------------------------------
// El describe abre el archivo y NO contiene tests: nombra el feature y declara
// la config que aplica a todos (mode, retries, timeout). Los tests van abajo, a
// nivel raíz, para no anidar tres niveles de indentación por nada.
// ---------------------------------------------------------------------------
test.describe('<Feature>', () => {
    // `mode: 'default'` es el valor por defecto: queda explícito para marcar
    // dónde va la config del grupo y que acá no va ningún test.
    test.describe.configure({ mode: 'default' });
});

test(
    '<título libre en español: qué hace el test y qué resultado espera>',
    { tag: '@regression' },
    async ({ page }) => {
        // El <select> no tiene atributo `role`, pero su rol ARIA implícito es
        // `combobox` y su nombre accesible sale del <label> que lo envuelve.
        const dropdown = page.getByRole('combobox', { name: 'Dropdown' });

        await test.step('Dado que abro el sandbox', async () => {
            await page.goto(HOME);
        });

        await test.step('Cuando elijo Fútbol en el dropdown', async () => {
            await dropdown.selectOption({ label: OPCION_ELEGIDA });
        });

        await test.step('Entonces el valor del dropdown cambia', async () => {
            // TRAMPA: un <select> se lee con toHaveValue, nunca con toHaveText.
            await expect(
                dropdown,
                `el dropdown debería quedar en "${OPCION_ELEGIDA}"`,
            ).toHaveValue(OPCION_ELEGIDA);
        });

        await test.step('Y la opción existe en la lista', async () => {
            await expectOptionAvailable(dropdown, OPCION_ELEGIDA);
        });
    },
);

// -----------------------------------------------------------------------
// Variante: bug conocido y rastreado -> test.fail + annotation con el issue.
// El cuerpo corre de verdad; si falla, el run queda verde, y el día que
// pase, el run se pone rojo y hay que sacar el marker.
// -----------------------------------------------------------------------
test(
    '<título que dice qué está roto>',
    {
        tag: '@regression',
        annotation: { type: 'issue', description: 'JIRA-123' },
    },
    async ({ page }) => {
        await test.step('Dado que abro el sandbox', async () => {
            await page.goto(HOME);
        });

        await test.step('Entonces la opción que falta existe', async () => {
            const dropdown = page.getByRole('combobox', { name: 'Dropdown' });

            await expectOptionAvailable(dropdown, 'Bochas'); // falla a propósito
        });
    },
);

// -----------------------------------------------------------------------
// Otras variantes, para copiar cuando hagan falta:
//
//   test('<título>', { tag: '@slow' }, async ({ page }) => {
//       test.slow(); // triplica el timeout del test: 30s -> 90s
//   });
//
//   // Plan B de locator: CSS solo si el elemento no expone rol útil.
//   // Bootstrap no le pone rol ARIA al menú, por eso se baja por clase.
//   const menu = page.locator('.dropdown-menu');
//
// Prohibido en este proyecto:
//   test.skip(...)                  -> playwright/no-skipped-test
//   test.fixme(...)                 -> playwright/no-skipped-test
//   test.only(...)                  -> forbidOnly lo frena en CI
//   page.locator('//div[@id="x"]')  -> XPath
//   await page.waitForTimeout(1000) -> playwright/no-wait-for-timeout
// -----------------------------------------------------------------------
