import { expect, test } from '@playwright/test'
import { enterGuestDashboard, expectNoMojibake, trackPageErrors } from './helpers/qa.js'

test.describe('QA 03 — Local-First WhatWasIT? AI Assistant', () => {
  test('opens Pet AI panel, runs local commands, and creates a Vault Space offline', async ({ page }) => {
    const errors = trackPageErrors(page)
    await enterGuestDashboard(page)

    // Open floating WhatWasIT? Pet launcher on Desktop
    const launcher = page.getByRole('button', { name: /open whatwasit\?/i })
    await expect(launcher).toBeVisible({ timeout: 8000 })
    await launcher.click()

    const panel = page.getByRole('region', { name: /whatwasit\? assistant/i })
    await expect(panel).toBeVisible()
    await expect(panel.getByText(/local · offline/i)).toBeVisible()

    // Run local Summary quick prompt
    await panel.getByRole('button', { name: /^summary$/i }).click()
    await expect(panel.getByText(/memories/i).first()).toBeVisible({ timeout: 5000 })

    // Create a Vault Space via local AI command
    const input = panel.getByPlaceholder(/ctrl\+v screenshot or ask/i)
    await input.fill('create space Study Notes')
    await input.press('Enter')

    await expect(panel.getByText(/#Study Notes/i).first()).toBeVisible({ timeout: 5000 })
    await expectNoMojibake(page)
    expect(errors).toEqual([])
  })
})
