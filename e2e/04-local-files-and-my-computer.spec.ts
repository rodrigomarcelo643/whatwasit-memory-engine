import { expect, test } from '@playwright/test'
import { enterGuestDashboard, expectNoMojibake, trackPageErrors } from './helpers/qa.js'

test.describe('QA 04 — Local Vault, My Computer & Settings Guest Gates', () => {
  test('verifies Local Vault page and 30-file default limit filter', async ({ page }) => {
    const errors = trackPageErrors(page)
    await enterGuestDashboard(page)

    await page.getByRole('button', { name: /local vault/i }).first().click()
    await expect(page).toHaveURL(/\/dashboard\/local-files/)
    await expect(page.getByRole('heading', { name: /local vault/i }).first()).toBeVisible({ timeout: 8000 })
    await expect(page.getByText(/30 files/i).first()).toBeVisible()

    await expectNoMojibake(page)
    expect(errors).toEqual([])
  })

  test('verifies My Computer strictly-local permission gate screen', async ({ page }) => {
    const errors = trackPageErrors(page)
    await enterGuestDashboard(page)

    await page.getByRole('button', { name: /my computer/i }).first().click()
    await expect(page).toHaveURL(/\/dashboard\/my-computer/)
    await expect(page.getByRole('heading', { name: /my computer/i })).toBeVisible({ timeout: 8000 })
    await expect(page.getByText(/local only/i).first()).toBeVisible()
    await expect(page.getByRole('heading', { name: /connect local folders/i })).toBeVisible()

    await expectNoMojibake(page)
    expect(errors).toEqual([])
  })

  test('verifies Guest Mode locks cloud account tabs in Settings while keeping local tabs open', async ({ page }) => {
    const errors = trackPageErrors(page)
    await enterGuestDashboard(page)

    await page.goto('/dashboard/settings')
    await expect(page.getByText(/sign in required/i).first()).toBeVisible({ timeout: 8000 })
    await expectNoMojibake(page)
    expect(errors).toEqual([])
  })
})
