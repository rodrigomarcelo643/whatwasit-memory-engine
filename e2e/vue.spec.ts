import { expect, test } from '@playwright/test'
import { seedCleanLocalSession } from './helpers/qa.js'

test('visits the WhatWasIT? app root url', async ({ page }) => {
  await seedCleanLocalSession(page)
  await page.goto('/')
  await expect(page.getByText(/Unsa Gani To\?/i).first()).toBeVisible({ timeout: 10000 })
})
