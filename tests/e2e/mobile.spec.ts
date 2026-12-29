import { expect, test } from './base'
test.use({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true })
const PAGES = ['/', '/app', '/app/demand', '/app/programs/cse', '/app/programs/cse/recommendations', '/app/coach', '/app/outcomes', '/app/employers/new', '/admin', '/audit', '/features', '/data', '/security', '/architecture', '/presentation', '/pitchdeck', '/docs', '/launch', '/app/settings', '/app/employers']
for (const lang of ['en', 'bn']) for (const part of [0, 1]) test(`phone width has no sideways scroll, ${lang} ${part + 1}`, async ({ page }) => {
  await page.addInitScript((l) => localStorage.setItem('estudios.lang', l), lang)
  for (const p of PAGES.filter((_, i) => i % 2 === part)) {
    await page.goto(p); await expect(page.locator('h1').first()).toBeVisible(); await expect(page.locator('[aria-busy=true]')).toHaveCount(0)
    const wide = await page.evaluate(() => (document.documentElement.scrollWidth <= window.innerWidth ? [] : [...document.querySelectorAll('main *')].filter((e) => e.getBoundingClientRect().right > window.innerWidth + 1 && !e.closest('[role=region],.strip-wrap,nav')).slice(0, 4).map((e) => e.outerHTML.slice(0, 160))))
    expect(wide, p).toEqual([])
    if (lang === 'bn') expect(await page.locator('h1').first().innerText(), p).toMatch(/[\u0980-\u09ff]/)
  }
})
