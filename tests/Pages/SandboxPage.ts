import { type Locator, type Page } from '@playwright/test';

/**
 * Sandbox de Free Range Testers: https://thefreerangetester.github.io/sandbox-automation-testing/
 *
 * Regla del POM acá: los locators y las acciones viven en la page; las
 * aserciones se quedan en el test. Por eso `pizzaCheckbox` es público y el test
 * hace `expect(...)` sobre él, en vez de que la page tenga un `expectPizzaChecked`.
 */
export class SandboxPage {
    private readonly page: Page;
    readonly pizzaCheckbox: Locator;

    constructor(page: Page) {
        this.page = page;
        // El <input type="checkbox"> no tiene texto ni `name` propios: su nombre
        // accesible sale del <label for="checkbox-0"> que lo apunta.
        this.pizzaCheckbox = page.getByRole('checkbox', { name: 'Pizza 🍕' });
    }

    /**
     * Abre el sandbox. La ruta es relativa porque el dominio vive en
     * `use.baseURL` (`playwright.config.ts`); es `'./'` y no `'/'`, que se
     * llevaría puesto el path `/sandbox-automation-testing/`.
     */
    async goto(): Promise<void> {
        await this.page.goto('./');
    }

    /**
     * Locator de cualquier checkbox de comida por su etiqueta. Evita que el test
     * baje a `page.getByRole(...)` y se saltee la page.
     */
    foodCheckbox(food: string): Locator {
        return this.page.getByRole('checkbox', { name: food });
    }

    /** Marco la comida Pizza. Un método por acción; nada de `check(name)`. */
    async checkPizza(): Promise<void> {
        await this.pizzaCheckbox.check();
    }
}
