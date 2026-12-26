import { expect, test } from '@playwright/test'
import { enterGuestDashboard, expectNoMojibake, trackPageErrors } from './helpers/qa.js'

test.describe('QA 02 — Guest Mode, Vault Space Gate & Quick Capture CRUD', () => {
  test('requires creating a Vault Space before capturing memories in Guest Mode', async ({ page }) => {
    const errors = trackPageErrors(page)
    await enterGuestDashboard(page)

    // Guest starts with 0 Vault Spaces -> Quick Capture must require creating a space first
    await page.getByRole('button', { name: /quick capture/i }).first().click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await expect(dialog.getByText(/create a vault space first/i)).toBeVisible()

    // Create first Vault Space inline inside Quick Capture
    await dialog.locator('#first-vault-space-name').fill('QA Receipts')
    await dialog.getByRole('button', { name: /create vault/i }).click()

    // Capture form unlocks immediately -> switch to Note tab and save a memory
    await dialog.getByRole('button', { name: /^note$/i }).click()
    await dialog.getByLabel(/title/i).fill('Mechanical Keyboard Receipt')
    await dialog.getByRole('button', { name: /save to memory vault/i }).click()

    // Memory appears in the Library
    await expect(page.getByText('Mechanical Keyboard Receipt').first()).toBeVisible({ timeout: 8000 })
    await expectNoMojibake(page)
    expect(errors).toEqual([])
  })
})
