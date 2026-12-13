import { expect, test } from '@playwright/test';

test('homepage hydrates without reduced-motion mismatches', async ({ page }) => {
  const hydrationErrors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error' && /hydration|text content does not match/i.test(message.text())) {
      hydrationErrors.push(message.text());
    }
  });
  page.on('pageerror', (error) => {
    if (/hydration|text content does not match/i.test(error.message)) hydrationErrors.push(error.message);
  });

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  expect(hydrationErrors).toEqual([]);
});
