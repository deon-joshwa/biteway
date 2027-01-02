import { expect, test } from '@playwright/test';

// F09 scenario (AGENTS.md section 9): register -> browse -> add to cart ->
// checkout -> confirmation -> order history, against the REAL backend
// (server/ from main) on localhost:5000 with the Vite client on 5173.
// The database is biteway_e2e only (see playwright.config.js / e2e/env.js),
// reset and seeded by global-setup before this run.
// Seed facts used: Coastal Spice Kitchen (open, minimum order 9900 paise)
// and Neer Dosa (6000 paise). Two dosas = 12000 subtotal, +4000 delivery,
// +600 tax (5%) = 16600 paise → ₹166.00.
test('register, browse, add to cart, checkout, confirmation, history', async ({ page }) => {
  const stamp = Date.now();
  const email = `e2e-${stamp}@example.com`;

  // Register a fresh customer.
  await page.goto('/register');
  await page.getByLabel('Full name').fill('E2E Tester');
  await page.getByLabel('Email').fill(email);
  // exact: the password show/hide toggle's aria-label also contains "password"
  await page.getByLabel('Password', { exact: true }).fill('password123');
  await page.getByLabel('Phone').fill('9876543210');
  await page.getByRole('button', { name: 'Create account' }).click();

  // Home (now signed in): the seeded restaurants are listed.
  await expect(page).toHaveURL('/');
  await expect(page.getByRole('link', { name: /Coastal Spice Kitchen/ })).toBeVisible();

  // Browse into the restaurant and add Neer Dosa twice (meets the minimum).
  await page.getByRole('link', { name: /Coastal Spice Kitchen/ }).click();
  await expect(page.getByRole('heading', { name: 'Coastal Spice Kitchen' })).toBeVisible();
  const dosaRow = page.locator('article.food-row', {
    has: page.getByRole('heading', { name: 'Neer Dosa' }),
  });
  await dosaRow.getByRole('button', { name: 'Add to cart' }).click();
  await dosaRow.getByRole('button', { name: 'Increase quantity of Neer Dosa' }).click();
  await expect(dosaRow.locator('.qty-value')).toHaveText('2');

  // Cart: two dosas, subtotal ₹120.00, minimum met.
  await page.getByRole('link', { name: /Cart/ }).first().click();
  await expect(page.getByRole('heading', { name: 'Cart' })).toBeVisible();
  await expect(page.getByText('Neer Dosa')).toBeVisible();
  await expect(page.getByText('₹120.00').first()).toBeVisible();
  await page.getByRole('link', { name: 'Go to checkout' }).click();

  // Checkout: server quote shows the authoritative total (₹166.00).
  await expect(page.getByRole('heading', { name: 'Checkout' })).toBeVisible();
  await expect(page.getByText('₹166.00')).toBeVisible();
  await page.getByLabel('Address line').fill('12 Lalbagh Road');
  await page.getByLabel('City').fill('Mangaluru');
  await page.getByLabel('Pincode').fill('575003');
  await page.getByLabel('Phone').fill('9876543210');
  await page.getByLabel(/Delivery instructions/).fill('Ring the bell twice');
  await page.getByRole('button', { name: 'Place order' }).click();

  // Confirmation on the order detail page.
  await expect(page).toHaveURL(/\/orders\/.+/);
  await expect(page.getByText('Order placed.')).toBeVisible();
  const heading = page.getByRole('heading', { name: /BW-\d{6}-\d{4}/ });
  await expect(heading).toBeVisible();
  const orderNumber = (await heading.textContent()).trim().split(/\s+/)[0];
  expect(orderNumber).toMatch(/^BW-\d{6}-\d{4}$/);
  await expect(page.getByText('placed', { exact: true }).first()).toBeVisible();

  // Order history contains the order just placed.
  await page.getByRole('link', { name: 'Orders', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Your orders' })).toBeVisible();
  await expect(page.getByText(orderNumber)).toBeVisible();
  await expect(page.getByText('Neer Dosa').first()).toBeVisible();
});
