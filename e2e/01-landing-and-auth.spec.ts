import { expect, test } from '@playwright/test'
import { expectNoMojibake, seedCleanLocalSession, trackPageErrors } from './helpers/qa.js'

test.describe('QA 01 — Landing Page, Pricing, Sign In Modal & Onboarding', () => {
  test('renders landing sections, clean peso pricing, and download badges with zero errors', async ({ page }) => {
    const errors = trackPageErrors(page)
    await seedCleanLocalSession(page)
    await page.goto('/')

    await expect(page.getByText(/Unsa Gani To\?/i).first()).toBeVisible({ timeout: 10000 })

    // Scroll to Pricing and verify clean ₱ formatting (no mojibake)
    const pricing = page.locator('#pricing')
    await pricing.scrollIntoViewIfNeeded()
    await expect(pricing.getByText('Free Vault')).toBeVisible({ timeout: 8000 })
    await expect(pricing.getByText('Vault Plus')).toBeVisible()
    await expect(pricing.getByText('Vault Max')).toBeVisible()
    await expect(pricing.getByText('₱129')).toBeVisible()
    await expect(pricing.getByText('₱299')).toBeVisible()

    // Scroll to Offline & Footer section and verify Desktop + Google Play download badges
    const offline = page.locator('#offline')
    await offline.scrollIntoViewIfNeeded()
    await expect(offline.getByText(/Desktop/i).first()).toBeVisible({ timeout: 8000 })
    await expect(offline.getByText(/Google Play/i).first()).toBeVisible()

    await expectNoMojibake(page)
    expect(errors).toEqual([])
  })

  test('validates Sign In modal inputs cleanly', async ({ page }) => {
    const errors = trackPageErrors(page)
    await seedCleanLocalSession(page)
    await page.goto('/')

    await page.getByRole('button', { name: /sign in/i }).first().click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()

    // Submit empty form -> shows validation error
    await dialog.getByRole('button', { name: /^sign in$/i }).click()
    await expect(dialog.getByRole('alert')).toContainText(/valid email/i)

    // Close via Escape
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    expect(errors).toEqual([])
  })

  test('walks through Sign Up Steps 1 -> 4 (Account, Details, Best Picks, Storage & Plan)', async ({ page }) => {
    const errors = trackPageErrors(page)
    await seedCleanLocalSession(page)
    await page.goto('/signup')

    await expect(page.getByRole('heading', { name: /create your account/i })).toBeVisible({ timeout: 10000 })

    // Step 1: Account
    await page.locator('#signup-email').fill('qa.tester@example.com')
    await page.locator('#signup-password').fill('StrongPass!99')
    await page.locator('#signup-confirm').fill('StrongPass!99')
    await page.locator('input[type="checkbox"]').first().check()
    await page.getByRole('button', { name: /continue/i }).last().click()

    // Step 2: Details
    await expect(page.locator('#display-name')).toBeVisible()
    await page.locator('#display-name').fill('QA Tester')
    await page.getByRole('button', { name: /pick categories/i }).click()

    // Step 3: Best Picks
    await expect(page.getByRole('heading', { name: /choose your best picks/i })).toBeVisible()
    await page.getByRole('button', { name: /storage & plan/i }).click()

    // Step 4: Storage, Optional Cloud Sync, Optional Vault PIN & Plan
    await expect(page.getByRole('heading', { name: /connect storage & pick a plan/i })).toBeVisible()
    await expect(page.getByText(/connect local files/i)).toBeVisible()
    await expect(page.getByText(/cloud sync/i).first()).toBeVisible()
    await expect(page.getByText(/vault mpin lock/i)).toBeVisible()

    // Toggle Vault MPIN Lock ON and verify 4-digit PIN inputs appear
    await page.getByRole('switch', { name: /toggle vault mpin lock/i }).click()
    await expect(page.locator('#onboarding-vault-pin')).toBeVisible()
    await expect(page.locator('#onboarding-confirm-pin')).toBeVisible()

    await expectNoMojibake(page)
    expect(errors).toEqual([])
  })
})
