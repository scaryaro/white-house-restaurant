import { expect, test, Browser } from '@playwright/test';

/**
 * Full stack flow. Needs: docker compose up --build  &&  docker compose exec server npm run seed
 * The seeder prints the owner email, and a one-time password unless SEED_OWNER_PASSWORD is set.
 * Pass those to the run:  ADMIN_EMAIL=... ADMIN_PASSWORD=... npm run test:e2e
 * Run:  cd client && npx playwright install chromium
 */
const EMAIL = process.env.ADMIN_EMAIL || 'owner@whitehouse.local';
const PASSWORD = process.env.ADMIN_PASSWORD ?? '';
const PHONE = '08012345678';

test.skip(!PASSWORD, 'Set ADMIN_EMAIL / ADMIN_PASSWORD to the seeded owner credentials to run the e2e suite.');

// A valid 64x64 PNG generated at runtime so it passes server-side magic-byte and sharp checks.
async function receiptPng(): Promise<Buffer> {
  const sharp = (await import('sharp')).default;
  return sharp({ create: { width: 320, height: 480, channels: 3, background: { r: 244, g: 239, b: 230 } } }).png().toBuffer();
}

async function adminLogin(browser: Browser) {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto('/admin/login');
  await page.locator('#email').fill(EMAIL);
  await page.locator('#pw').fill(PASSWORD);
  await page.getByRole('button', { name: /Enter the House/ }).click();
  await expect(page).toHaveURL(/\/admin$/);
  return { ctx, page };
}

test('admin navigation displays each section', async ({ browser }) => {
  const { ctx, page: admin } = await adminLogin(browser);

  for (const [label, heading] of [
    ['Menu', 'Menu'],
    ['Customers', 'Customers'],
    ['Settings', 'Settings'],
    ['Orders', 'Orders'],
    ['Staff', 'Staff'],
  ]) {
    // On phones the nav lives in a drawer that closes after every route change. If the first
    // tap lands before the page is interactive it is swallowed, so retry until the drawer is up.
    const link = admin.getByRole('link', { name: label, exact: true });
    if (!(await link.isVisible())) {
      const toggle = admin.getByRole('button', { name: 'Open navigation' });
      await expect(async () => {
        if (!(await link.isVisible())) await toggle.click();
        await expect(link).toBeVisible({ timeout: 2000 });
      }).toPass({ timeout: 20_000 });
    }
    await link.click();
    await expect(admin).toHaveURL(new RegExp(`/admin/${label.toLowerCase()}$`));
    await expect(admin.getByRole('heading', { name: heading, level: 1 })).toBeVisible();
    await expect(admin.locator('aside.w-72')).toBeHidden();
  }

  await ctx.close();
});

test('customer orders with proof, admin approves, customer sees it live', async ({ page, browser }) => {
  // customer: add an item without required options
  await page.goto('/menu');
  await page.getByRole('button', { name: 'Add Fried Plantain' }).click();
  await page.getByRole('button', { name: /Open cart/ }).click();
  await page.getByRole('dialog').getByRole('link', { name: /Checkout/ }).click();

  await page.getByLabel('Your name').fill('E2E Customer');
  await page.getByLabel('Phone number').fill(PHONE);
  const zone = page.getByLabel('Delivery area');
  if (await zone.count()) await zone.selectOption({ index: 1 });
  await page.getByLabel('Delivery address').fill('1 Test Street, Abuja');
  await page.getByRole('button', { name: /Continue to payment/ }).click();

  // bank details visible, copy button present, proof is mandatory
  await expect(page.getByRole('button', { name: 'Copy account number' })).toBeVisible();
  await page.getByRole('button', { name: /Review order/ }).click();
  await expect(page.getByText('Upload your transfer receipt to continue.')).toBeVisible();

  await page.setInputFiles('#proof', { name: 'receipt.png', mimeType: 'image/png', buffer: await receiptPng() });
  await page.getByRole('button', { name: /Review order/ }).click();
  await page.getByRole('button', { name: /Place order/ }).click();

  const codeEl = page.locator('p.font-display.tracking-wider');
  await expect(codeEl).toHaveText(/WH-[A-Z0-9]{5}/);
  const code = (await codeEl.textContent())!.trim();

  // customer opens the tracking page and stays on it
  await page.goto(`/track?code=${code}&phone=${PHONE}`);
  await expect(page.getByText('Awaiting verification').first()).toBeVisible();

  // admin approves the payment
  const { ctx, page: admin } = await adminLogin(browser);
  await admin.goto('/admin/orders');
  await admin.getByRole('button', { name: new RegExp(`Open order ${code}`) }).click();
  await expect(admin.getByRole('heading', { name: 'Proof of transfer' })).toBeVisible();
  const orderDialog = admin.getByRole('dialog');
  await orderDialog.getByRole('button', { name: 'Approve payment' }).click();
  await expect(admin.getByText(/Payment approved/)).toBeVisible();

  // customer's page updates without a reload (socket, or the 15s polling fallback)
  await expect(page.getByText('Payment confirmed').first()).toBeVisible({ timeout: 25_000 });

  // admin moves it forward
  await orderDialog.getByRole('button', { name: 'Start preparing' }).click();
  await expect(page.getByText('The kitchen is cooking your order now.')).toBeVisible({ timeout: 25_000 });
  await ctx.close();
});

test('rejected payment tells the customer what to do', async ({ page, browser }) => {
  await page.goto('/menu');
  await page.getByRole('button', { name: 'Add Fried Plantain' }).click();
  await page.goto('/checkout');
  await page.getByRole('radio', { name: /Pickup/ }).click();
  await page.getByLabel('Your name').fill('Reject Test');
  await page.getByLabel('Phone number').fill(PHONE);
  await page.getByRole('button', { name: /Continue to payment/ }).click();
  await page.setInputFiles('#proof', { name: 'receipt.png', mimeType: 'image/png', buffer: await receiptPng() });
  await page.getByRole('button', { name: /Review order/ }).click();
  await page.getByRole('button', { name: /Place order/ }).click();
  const code = (await page.locator('p.font-display.tracking-wider').textContent())!.trim();

  const { ctx, page: admin } = await adminLogin(browser);
  await admin.goto('/admin/orders');
  await admin.getByRole('button', { name: new RegExp(`Open order ${code}`) }).click();
  await admin.getByRole('button', { name: 'Reject…' }).click();
  await admin.getByLabel('Reason for rejection').fill('Amount does not match');
  await admin.getByRole('button', { name: 'Reject payment' }).click();

  await page.goto(`/track?code=${code}&phone=${PHONE}`);
  await expect(page.getByText('We could not verify your payment')).toBeVisible();
  await expect(page.getByText('Amount does not match')).toBeVisible();
  await ctx.close();
});

test('non-admin routes are protected', async ({ page }) => {
  await page.goto('/admin');
  await expect(page).toHaveURL(/\/admin\/login/);
});
