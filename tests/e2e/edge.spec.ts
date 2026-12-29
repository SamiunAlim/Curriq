import { expect, test } from './base'
const ad = async (page: import('@playwright/test').Page, n: number) => { await page.goto('/app/employers/new'); await page.getByRole('button', { name: `Use sample ad ${n}` }).click(); await page.getByRole('button', { name: /^Extract/ }).click(); return page.getByTestId('ai-insight') }

test('E1, E2, E3 are visible in the ad list', async ({ page }) => {
  await page.goto('/app/employers')
  const show = page.getByLabel('Show', { exact: true }), ads = page.getByTestId('ad')
  await show.selectOption('merged'); await expect(ads.getByText('3 sources')).toHaveCount(2)
  await show.selectOption('none'); await expect(ads).toHaveCount(8); await expect(ads.first()).toContainText('No measurable skills')
  await show.selectOption('bangla'); await ads.first().getByText('Original text').click(); await expect(ads.first().locator('details p')).toHaveText(/[\u0980-\u09ff]/)
})
test('E2 an ad without skills is explained', async ({ page }) => { const c = await ad(page, 4); await expect(c).toContainText(/no measurable skill/i) })
test('E3 a Bangla ad is parsed and its text is kept', async ({ page }) => { const c = await ad(page, 2); await expect(c.getByTestId('extracted').first()).toBeVisible(); await expect(c).toContainText('স্ক্যাডা') })
test('E4 a new skill reaches the admin queue and can be added', async ({ page }) => {
  await page.goto('/admin')
  const row = page.getByTestId('candidate').filter({ has: page.locator('p strong', { hasText: 'Prompt engineering' }) })
  await row.getByRole('button', { name: /^Add/ }).click()
  await expect(row).toHaveCount(0)
})
test('E5 low data shows Low confidence', async ({ page }) => { await page.goto('/app/demand'); await page.getByLabel('City', { exact: true }).selectOption({ label: 'Rajshahi' }); await expect(page.getByText('Low confidence').first()).toBeVisible() })
test('E7 a change that breaks a rule is shown as blocked', async ({ page }) => {
  let found = 0
  for (const slug of ['cse', 'bba', 'eet']) {
    await page.goto(`/app/programs/${slug}/recommendations`)
    await expect(page.locator('h1')).toBeVisible()
    for (const b of await page.getByRole('button', { name: /^Open recommendation/ }).all()) { await b.click(); found += await page.getByTestId('blocked').count(); if (found) break }
    if (found) break
  }
  expect(found).toBeGreaterThan(0)
  await expect(page.getByTestId('blocked').first()).toContainText(/R5|R6/)
})
test('E8 the fallback is labelled', async ({ page }) => { await page.route('**/api/ai', (r) => r.fulfill({ json: { ok: false, reason: 'timeout' } })); const c = await ad(page, 1); await expect(c).toContainText('Rule-based fallback') })
test('E10 invalid input and files are refused', async ({ page }) => {
  await page.goto('/app/employers/new')
  await page.getByRole('button', { name: /^Extract/ }).click()
  await expect(page.getByRole('alert').first()).toBeVisible()
  await page.locator('input[type=file]').setInputFiles({ name: 'ad.docx', mimeType: 'application/msword', buffer: Buffer.from('x') })
  await expect(page.getByText(/PDF or TXT/).last()).toBeVisible()
  await page.locator('input[type=file]').setInputFiles({ name: 'big.txt', mimeType: 'text/plain', buffer: Buffer.alloc(5 * 1024 * 1024 + 1, 'a') })
  await expect(page.getByText(/5 MB/).last()).toBeVisible()
  await expect(page.getByTestId('ai-insight')).toHaveCount(0)
})
test('a role may not do what it is not allowed to', async ({ page }) => {
  await page.goto('/demo-user'); await expect(page.getByTestId('tour')).toBeVisible()
  await page.goto('/admin')
  await expect(page.getByText('Read only for this role')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Save', exact: true })).toBeDisabled()
})
test('memory can be deleted and the demo reset', async ({ page }) => {
  await page.goto('/app/coach'); await page.getByRole('button', { name: 'Make my plan' }).click(); await expect(page.getByTestId('plan')).toBeVisible()
  await page.goto('/app/settings'); await expect(page.getByText('coach.plan')).toBeVisible()
  await page.getByRole('button', { name: /^Delete/ }).click(); await page.getByRole('dialog').getByRole('button', { name: /^Delete/ }).click()
  await expect(page.getByText('coach.plan')).toHaveCount(0)
  await page.goto('/admin'); await page.getByRole('button', { name: 'Reset demo data' }).click(); await page.getByRole('dialog').getByRole('button', { name: 'Reset demo data' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.goto('/audit'); await expect(page.getByTestId('log')).toContainText('demo.reset')
})
test('slides move with the keyboard', async ({ page }) => { await page.goto('/presentation'); await expect(page.getByTestId('slide')).toBeVisible(); await page.keyboard.press('ArrowRight'); await expect(page.getByTestId('slide')).toHaveAttribute('aria-label', 'Slide 2 of 8'); await page.keyboard.press('End'); await expect(page.getByTestId('slide')).toHaveAttribute('aria-label', 'Slide 8 of 8') })
test('sign-up checks its fields', async ({ page }) => {
  await page.goto('/launch'); const f = page.getByTestId('signup')
  await f.getByRole('button').click(); await expect(f.getByRole('alert')).toHaveCount(3)
  await f.getByLabel('Name').fill('Test Person'); await f.getByLabel('Work email').fill('test@example.edu'); await f.getByLabel('Institution or company').fill('Example'); await f.getByRole('button').click()
  await expect(f.getByRole('status')).toBeVisible()
})
