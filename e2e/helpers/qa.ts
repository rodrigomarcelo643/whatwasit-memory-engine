import { expect, type Page } from '@playwright/test'

/**
 * Skips first-visit splash commercial and interactive tour so QA tests
 * can test core user flows deterministically.
 */
export async function seedCleanLocalSession(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem('whatwasit_first_visit_commercial_seen', '1')
    localStorage.setItem('whatwasit_vault_tour_seen_v1', '1')
  })
}

/**
 * Attaches a listener that fails the test if any uncaught runtime pageerror occurs.
 */
export function trackPageErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('pageerror', (err) => {
    errors.push(err.message)
  })
  return errors
}

/**
 * Verifies the visible page text has no garbled UTF-8 mojibake characters.
 */
export async function expectNoMojibake(page: Page) {
  const bodyText = await page.locator('body').innerText()
  expect(bodyText).not.toMatch(/â‚±|â€”|Â·|â€™|â†’/)
}

/**
 * Signs in as an Offline-First Guest user directly from the Landing Page
 * and waits for the Dashboard shell to finish booting.
 */
export async function enterGuestDashboard(page: Page) {
  await seedCleanLocalSession(page)
  await page.goto('/')

  // Wait for landing skeleton to finish and navbar Sign In button to appear
  const signInBtn = page.getByRole('button', { name: /sign in/i }).first()
  await expect(signInBtn).toBeVisible({ timeout: 10000 })
  await signInBtn.click()

  const guestBtn = page.getByRole('button', { name: /continue as guest/i })
  await expect(guestBtn).toBeVisible({ timeout: 5000 })
  await guestBtn.click()

  await expect(page).toHaveURL(/\/dashboard/, { timeout: 12000 })
  // Wait for dashboard boot skeleton to settle
  await page.waitForTimeout(800)
}
