// Prueba de extremo a extremo (E2E): un navegador real usa la aplicación como lo haría una persona.
// Ejecuta:  npm run test:e2e   (la primera vez: npx playwright install chromium)
import { expect, test } from '@playwright/test';

// Prueba base 1: verifica el flujo completo de creación y marcado de una tarea
test('una persona agrega una tarea y la marca como hecha', async ({ page }) => {
  // Abre la aplicación en la ruta raíz y comprueba que se renderice el encabezado principal (<h1>)
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

  // Genera un título único usando Date.now() para evitar colisiones con registros previos
  const title = `Tarea E2E ${Date.now()}`;
  await page.getByLabel('Título').fill(title);
  await page.getByRole('button', { name: 'Agregar', exact: true }).click();

  // Verifica que el nuevo elemento aparezca en el DOM, lo marca y confirma su estado checked
  const checkbox = page.getByRole('checkbox', { name: title });
  await expect(checkbox).toBeVisible();
  await checkbox.check();
  await expect(checkbox).toBeChecked();
});

// Prueba base 2: verifica que la validación del formulario impida guardar títulos vacíos
test('muestra un error si el título está vacío', async ({ page }) => {
  await page.goto('/');
  // Pulsa "Agregar" sin llenar el campo y comprueba el mensaje de error accesible (role="alert")
  await page.getByRole('button', { name: 'Agregar', exact: true }).click();
  await expect(page.getByRole('alert')).toHaveText('El título es obligatorio');
});

// Historia H3.2: prueba en navegador real los atajos de teclado Ctrl+Z y Ctrl+Y
test('deshace con Ctrl+Z y rehace con Ctrl+Y la última acción', async ({ page }) => {
  await page.goto('/');
  const title = `Tarea UndoRedo ${Date.now()}`;

  // 1. Creamos una tarea nueva desde el formulario
  await page.getByLabel('Título').fill(title);
  await page.getByRole('button', { name: 'Agregar', exact: true }).click();

  const checkbox = page.getByRole('checkbox', { name: title });
  await expect(checkbox).toBeVisible();

  // 2. Presionamos Ctrl+Z: la tarea debe desaparecer de la lista
  await page.keyboard.press('Control+z');
  await expect(checkbox).toHaveCount(0);

  // 3. Presionamos Ctrl+Y: la tarea debe reaparecer en la lista
  await page.keyboard.press('Control+y');
  await expect(page.getByRole('checkbox', { name: title })).toBeVisible();
});