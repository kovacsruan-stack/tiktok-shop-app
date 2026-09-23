import { test, expect } from '@playwright/test'

test.describe('Achados em 1 Min local Chromium smoke', () => {
  test('desktop loads the real application shell', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveTitle('Achados em 1 Min')
    await expect(page.getByText('Achados em 1 Min').first()).toBeVisible()
    await expect(page.getByRole('button', { name: 'Produtos' }).first()).toBeVisible()
    await expect(page.getByRole('button', { name: 'Configurações' }).first()).toBeVisible()
  })

  test('mobile keeps the navigation entry point usable', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('button', { name: 'Abrir menu' })).toBeVisible()
    await page.getByRole('button', { name: 'Abrir menu' }).click()
    await expect(page.getByRole('button', { name: 'Configurações' }).first()).toBeVisible()
  })
})
