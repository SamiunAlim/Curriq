import { expect, test } from './base'
const ROUTES: [string, string][] = [
  ['/', 'Teach what jobs need'], ['/app', 'Skills and jobs at a glance'], ['/features', 'What Estudios does'], ['/admin', 'Admin'], ['/data', 'Data'], ['/security', 'Security and responsible AI'], ['/architecture', 'Architecture'],
  ['/presentation', 'Presentation'], ['/pitchdeck', 'Pitch deck'], ['/audit', 'Audit'], ['/docs', 'Docs'], ['/launch', 'Launch plan'], ['/demo-user', 'Career Coach'], ['/demo-admin', 'Skills and jobs at a glance'],
  ['/app/demand', 'Demand Radar'], ['/app/employers', 'Employers'], ['/app/employers/new', ''], ['/app/programs', 'Programs'], ['/app/programs/cse', 'BSc CSE'], ['/app/programs/cse/recommendations', 'Recommendations'], ['/app/coach', 'Career Coach'], ['/app/outcomes', ''], ['/app/settings', 'Settings'],
]
for (const [path, h1] of ROUTES) test(`${path} | Page opens`, async ({ page }) => {
  const res = await page.goto(path)
  expect(res?.status()).toBe(200)
  await expect(page.locator('h1').first()).toContainText(h1 || /\S/)
  await expect(page.locator('[aria-busy=true]')).toHaveCount(0)
  // Look again once the data has arrived, so a page that breaks late is caught.
  await page.waitForTimeout(700)
  await expect(page.locator('h1').first()).toContainText(h1 || /\S/)
  // No text key may leak to the screen.
  expect(await page.locator('body').innerText()).not.toMatch(/\b(common|nav|demand|prog|rec|coach|out|adm|set|audit|land|launch|data|sec|arch|pres|pitch|docs|feat|emp|intake|insight|severity|status|role|perm|limits)\.[a-z]\w*(\.\w+)*\b(?! )/)
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
})
test('a first visit to the home page shows live demand', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByTestId('top-card')).toContainText(/\d+%/)
  expect(await page.locator('.strip ul').first().locator('li').count()).toBeGreaterThanOrEqual(9)
  // The skyline is drawn from the data, so its buildings differ in height.
  const heights = await page.locator('figure svg g > rect:first-child').evaluateAll((r) => r.map((x) => x.getAttribute('height')))
  expect(new Set(heights).size).toBeGreaterThan(5)
})
test('a first visit to the data page counts the rows', async ({ page }) => { await page.goto('/data'); await expect(page.getByRole('row', { name: /^job_ads/ })).toContainText('180') })
test('unknown address shows a way back', async ({ page }) => { await page.goto('/nope'); await expect(page.locator('h1')).toHaveText('This page does not exist') })
test('the menu reaches every public route', async ({ page }) => {
  await page.goto('/'); await page.getByTestId('menu').click()
  const links = await page.getByRole('dialog').getByRole('link').evaluateAll((a) => a.map((x) => x.getAttribute('href')))
  for (const r of ['/', '/app', '/features', '/demo-user', '/demo-admin', '/admin', '/data', '/security', '/architecture', '/presentation', '/pitchdeck', '/audit', '/docs', '/launch']) expect(links).toContain(r)
})
