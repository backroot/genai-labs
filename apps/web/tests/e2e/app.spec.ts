import { test, expect } from '@playwright/test';

test('2分割チャット画面が表示される', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('会話履歴')).toBeVisible();
  await expect(page.getByText('left panel')).toBeVisible();
  await expect(page.getByText('right panel')).toBeVisible();
});
