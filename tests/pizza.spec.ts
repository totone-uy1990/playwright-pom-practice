// Convenciones del proyecto: `.agents/skills/playwright-test-conventions/SKILL.md`
//
// Lo que este spec ya respeta:
//   - título libre en español, sin Gherkin
//   - un `test.step` por fase, con nombres Dado / Cuando / Entonces / Y
//   - tag del vocabulario cerrado: @smoke | @regression | @slow
//   - aserciones web-first, siempre con mensaje propio
//   - datos hardcodeados arriba, sin hooks y sin fixtures externas
//   - el describe NO envuelve tests: solo config del grupo, y después los tests
//
// POM: el test no conoce ni un locator ni una URL. Todo eso vive en
// `./Pages/SandboxPage.ts`; acá quedan el flujo, los datos y las aserciones.
import { expect, test } from '@playwright/test';

import { SandboxPage } from './Pages/SandboxPage';

// Datos de prueba: hardcodeados y al tope del archivo.
const PIZZA = 'Pizza 🍕';

// El sandbox tiene 5 checkboxes de comida; elegir una no debe tocar las otras 4.
const OTHER_FOODS = ['Hamburguesa 🍔', 'Pasta 🍝', 'Helado 🍧', 'Torta 🍰'];

// ---------------------------------------------------------------------------
// El describe abre el archivo y NO contiene tests: nombra el feature y declara
// la config del grupo. Los tests van abajo, a nivel raíz.
// ---------------------------------------------------------------------------
test.describe('Checkboxes de comida', () => {
    test.describe.configure({ mode: 'default' });
});

test(
    'debería marcar Pizza 🍕 sin tocar las otras comidas',
    { tag: '@smoke' },
    async ({ page }) => {
        // El page object se instancia con el `page` del fixture: sin `new
        // SandboxPage(browser)` ni estado global. Cada test arma el suyo.
        const sandbox = new SandboxPage(page);

        await test.step('Dado que abro el sandbox', async () => {
            await sandbox.goto();
        });

        await test.step('Cuando marco la comida Pizza', async () => {
            await sandbox.checkPizza();
        });

        await test.step('Entonces el checkbox de Pizza queda marcado', async () => {
            await expect(sandbox.pizzaCheckbox, `"${PIZZA}" debería quedar marcado`).toBeChecked();
        });

        await test.step('Y las demás comidas siguen sin marcar', async () => {
            for (const food of OTHER_FOODS) {
                await expect(
                    sandbox.foodCheckbox(food),
                    `"${food}" no debería marcarse al elegir Pizza`,
                ).not.toBeChecked();
            }
        });
    },
);
