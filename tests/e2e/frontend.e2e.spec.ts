import { test, expect, Page } from '@playwright/test'

test.describe('Frontend', () => {
  let page: Page

  test.beforeAll(async ({ browser }, testInfo) => {
    const context = await browser.newContext()
    page = await context.newPage()
  })

  test('can go on homepage and view ReviewNest landing page', async ({ page }) => {
    await page.goto('http://localhost:3000')

    await expect(page).toHaveTitle(/ReviewNest/)

    const heading = page.locator('h1').first()
    await expect(heading).toHaveText('Make It Easier for Customers to Share Their Experience.')
  })
})
