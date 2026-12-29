import { expect, test as base } from '@playwright/test'
/** Every test also fails on a console error or an uncaught exception. */
export const test = base.extend<{ clean: void }>({
  clean: [async ({ page }, use) => {
    const errors: string[] = []
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
    page.on('pageerror', (e) => errors.push(String(e)))
    await use()
    expect(errors).toEqual([])
  }, { auto: true }],
})
export { expect }
