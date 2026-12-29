import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import en from '@/i18n/en.json'
import bn from '@/i18n/bn.json'
import { ALL_PERMISSIONS } from '@/lib/session'

// These look like text keys but are permission and audit action names.
const NOT_TEXT = new Set<string>([...ALL_PERMISSIONS, 'coach.plan'])

const files = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(d, e.name)) : /\.tsx?$/.test(e.name) ? [join(d, e.name)] : []))
const has = (o: unknown, path: string) => path.split('.').reduce<unknown>((x, k) => (x as Record<string, unknown> | undefined)?.[k], o) !== undefined
it('every text key used in the code exists in both languages', () => {
  const missing: string[] = []
  let checked = 0
  for (const f of files('src').filter((x) => x.endsWith('.tsx') || /agents.index/.test(x))) for (const m of readFileSync(f, 'utf8').matchAll(/['`]([a-z]\w*(?:\.\w+)*)(\.\$\{|['`])/gi)) {
    // For a key built at run time, only its fixed start can be checked.
    const [, key, end] = m, root = key.split('.')[0]
    if (!(root in en) || NOT_TEXT.has(key) || (end !== '.${' && !key.includes('.'))) continue
    checked++
    if (!has(en, key) || !has(bn, key)) missing.push(`${f}: ${key}`)
  }
  expect(checked).toBeGreaterThan(400)
  expect(missing).toEqual([])
})
