import { test, expect } from '@playwright/test'

function captureRuntimeErrors(page: Parameters<Parameters<typeof test>[2]>[0]['page']) {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(`pageerror: ${error.message}`))
  page.on('console', message => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`)
  })
  page.on('response', response => {
    if (response.status() >= 500) errors.push(`http ${response.status()}: ${response.url()}`)
  })
  page.on('requestfailed', request => {
    errors.push(`requestfailed: ${request.url()} — ${request.failure()?.errorText ?? 'unknown'}`)
  })
  return errors
}

test.describe('Achados em 1 Min local Chromium smoke', () => {
  test('desktop loads the real application shell', async ({ page }) => {
    const runtimeErrors = captureRuntimeErrors(page)
    const response = await page.goto('/')
    expect(response?.ok()).toBeTruthy()
    await expect(page).toHaveTitle('Achados em 1 Min')
    await expect(page.getByText('Achados em 1 Min').first()).toBeVisible()
    await expect(page.getByRole('button', { name: 'Produtos' }).first()).toBeVisible()
    await expect(page.getByRole('button', { name: 'Configurações' }).first()).toBeVisible()
    await expect(page.locator('body')).not.toContainText('404')
    expect(runtimeErrors, 'No browser/runtime/network errors should occur during smoke QA').toEqual([])
  })

  test('mobile keeps the navigation entry point usable', async ({ page }) => {
    const runtimeErrors = captureRuntimeErrors(page)
    const response = await page.goto('/')
    expect(response?.ok()).toBeTruthy()
    await expect(page.getByRole('button', { name: 'Abrir menu' })).toBeVisible()
    await page.getByRole('button', { name: 'Abrir menu' }).click()
    await expect(page.getByRole('button', { name: 'Configurações' }).first()).toBeVisible()
    expect(runtimeErrors, 'No browser/runtime/network errors should occur during mobile smoke QA').toEqual([])
  })
})
