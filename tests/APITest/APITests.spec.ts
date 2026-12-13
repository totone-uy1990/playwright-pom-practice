import { test, expect } from '@playwright/test';

const REPO = 'playwright-pom-practice';
const USER = 'totone-uy1990';

test('Se puede crear un Issue en el repositorio de GitHub', async ({ request }) => {
    const newIssue = await request.post(`/repos/${USER}/${REPO}/issues`, {
        data: {
            title: '[Bug] reporte 1',
            body: 'Descripción del bug',
        }
    });
    expect(newIssue.status(), 'La creación del issue no fue exitosa').toBe(201);

    // Eventual consistency: GitHub indexa el issue después del POST. Reintentamos
    // la lectura de la lista hasta que aparezca (o se acabe el timeout).
    await expect.poll(async () => {
        const r = await request.get(`/repos/${USER}/${REPO}/issues`);
        const list = await r.json();
        return list.some((i: { title?: string }) => i.title === '[Bug] reporte 1');
    }, {
        timeout: 10_000,
        intervals: [500],
        message: 'El issue recién creado no apareció en GET /repos/.../issues tras 10s',
    }).toBe(true);
});
