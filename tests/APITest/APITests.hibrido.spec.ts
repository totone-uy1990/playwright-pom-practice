// Convenciones del proyecto: `.agents/skills/playwright-test-conventions/SKILL.md`
//
// Test híbrido: la API crea los datos (fixture `request`) y la UI de GitHub los
// valida (fixture `page`). Van en el mismo test porque la validación necesita
// el rastro que dejó la creación.
//
// Por qué valida la página de cada issue y no la lista: la lista de issues de
// GitHub es de consistencia eventual. Medido: un issue recién creado tarda
// ~20s en aparecer en la lista anónima, y `toBeVisible` NO recarga la página
// (solo reintenta la aserción sobre el DOM que ya bajó), así que esperar no
// alcanza. La página individual responde 200 al instante: es la misma prueba
// sin la fragilidad.
import { expect, test } from '@playwright/test';

const USUARIO = 'totone-uy1990';
const REPOSITORIO = 'playwright-pom-practice';
const API_ISSUES = `/repos/${USUARIO}/${REPOSITORIO}/issues`;

// La API REST no borra issues: `DELETE /issues/{n}` devuelve 404 (no existe).
// El único borrado real es esta mutation de GraphQL, que pide el id global.
const BORRAR_ISSUE = 'mutation($id: ID!) { deleteIssue(input: { issueId: $id }) { clientMutationId } }';

// Títulos únicos por corrida: sin la marca, dos corridas seguidas chocan y la
// aserción no sabría cuál de los issues es el suyo.
const MARCA = Date.now();
const TITULOS = [
    `[Bug] la UI no refleja el issue ${MARCA}`,
    `[Mejora] segundo issue de la corrida ${MARCA}`,
];

// El describe nombra el feature y NO envuelve tests: estos van abajo, a nivel
// raíz, que es la estructura que pide la convención del repo.
test.describe('Issue creado por API y visible en la UI', () => {
    test.describe.configure({ mode: 'default' });
});

test(
    'debería mostrar en la UI los issues que creó la API',
    { tag: '@regression' },
    async ({ page, request }) => {
        // Lo que la UI y el borrado necesitan de cada POST: cómo se llama, por
        // dónde se lo abre y con qué id se lo borra.
        const creados: { titulo: string; url: string; nodeId: string }[] = [];

        await test.step('Dado que creo dos issues por API', async () => {
            for (const titulo of TITULOS) {
                const respuesta = await request.post(API_ISSUES, {
                    data: { title: titulo, body: 'Creado por el test híbrido' },
                });

                expect(
                    respuesta.status(),
                    `POST ${API_ISSUES} con el título "${titulo}" no fue exitoso`,
                ).toBe(201);

                const issue = await respuesta.json();
                creados.push({ titulo, url: issue.html_url, nodeId: issue.node_id });
            }
        });

        for (const issue of creados) {
            await test.step(`Cuando abro el issue "${issue.titulo}" en la UI`, async () => {
                await page.goto(issue.url);
            });

            await test.step('Entonces veo su título en la página', async () => {
                await expect(
                    page.getByRole('heading', { level: 1, name: issue.titulo }),
                    `El título "${issue.titulo}" debería verse en ${issue.url}`,
                ).toBeVisible();
            });
        }

        await test.step('Y borro los issues de esta corrida', async () => {
            for (const issue of creados) {
                const borrado = await request.post('/graphql', {
                    data: { query: BORRAR_ISSUE, variables: { id: issue.nodeId } },
                });
                const cuerpo = await borrado.json();

                expect(borrado.status(), `El borrado de "${issue.titulo}" falló`).toBe(200);
                expect(
                    cuerpo.errors,
                    `GraphQL rechazó el borrado de "${issue.titulo}"`,
                ).toBeUndefined();
            }
        });
    },
);
