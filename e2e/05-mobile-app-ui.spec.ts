import { expect, test } from '@playwright/test'
import { enterGuestDashboard, expectNoMojibake, trackPageErrors } from './helpers/qa.js'

test.describe('QA 05 — Mobile App UI (Bottom Nav & Center All Apps Launcher)', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('shows curved bottom nav, opens center All Apps launcher, and opens WhatWasIT? AI', async ({ page }) => {
    const errors = trackPageErrors(page)
    await enterGuestDashboard(page)

    // Bottom nav must be visible on mobile
    const mobileNav = page.getByRole('navigation', { name: /mobile navigation/i })
    await expect(mobileNav).toBeVisible({ timeout: 8000 })
    await expect(mobileNav.getByRole('button', { name: /library/i })).toBeVisible()
    await expect(mobileNav.getByRole('button', { name: /recall/i })).toBeVisible()
    await expect(mobileNav.getByRole('button', { name: /open all apps/i })).toBeVisible()
    await expect(mobileNav.getByRole('button', { name: /local/i })).toBeVisible()
    await expect(mobileNav.getByRole('button', { name: /profile/i })).toBeVisible()

    // Tap center All Apps floating circle
    await mobileNav.getByRole('button', { name: /open all apps/i }).click()

    const launcherSheet = page.getByRole('region', { name: /all vault functions/i })
    await expect(launcherSheet).toBeVisible()
    await expect(launcherSheet.getByRole('button', { name: /quick capture/i })).toBeVisible()
    await expect(launcherSheet.getByRole('button', { name: /whatwasit\? ai/i })).toBeVisible()
    await expect(launcherSheet.getByRole('button', { name: /my computer/i })).toBeVisible()

    // Launch WhatWasIT? AI from the mobile launcher
    await launcherSheet.getByRole('button', { name: /whatwasit\? ai/i }).click()
    await expect(page.getByRole('region', { name: /whatwasit\? assistant/i })).toBeVisible({ timeout: 5000 })

    await expectNoMojibake(page)
    expect(errors).toEqual([])
  })
})
