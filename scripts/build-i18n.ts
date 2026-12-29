// Turns src/i18n/source/*.txt ("key || English || Bangla") into en.json and bn.json.
// Numeric key parts become arrays. A missing side stops the build, so both languages stay complete.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
type Tree = { [k: string]: Tree | string }
const en: Tree = {}, bn: Tree = {}
let n = 0
const put = (root: Tree, path: string[], v: string) => { let t = root; path.slice(0, -1).forEach((p) => { t = (t[p] ??= {}) as Tree }); const k = path.at(-1)!; if (k in t) throw new Error(`Duplicate key ${path.join('.')}`); t[k] = v }
for (const f of readdirSync('src/i18n/source').sort()) for (const [i, line] of readFileSync(`src/i18n/source/${f}`, 'utf8').split(/\r?\n/).entries()) {
  if (!line.trim() || line.startsWith('#')) continue
  const [key, e, b, extra] = line.split('||').map((s) => s.trim())
  if (!key || !e || !b || extra !== undefined) throw new Error(`${f}:${i + 1} needs "key || English || Bangla"`)
  const vars = (s: string) => (s.match(/{{\w+}}/g) ?? []).sort().join()
  if (vars(e) !== vars(b)) throw new Error(`${f}:${i + 1} variables differ: ${key}`)
  put(en, key.split('.'), e); put(bn, key.split('.'), b); n++
}
const arrays = (t: Tree | string): unknown => { if (typeof t === 'string') return t; const ks = Object.keys(t); return ks.length && ks.every((k) => /^\d+$/.test(k)) ? ks.sort((a, b) => +a - +b).map((k) => arrays(t[k])) : Object.fromEntries(ks.map((k) => [k, arrays(t[k])])) }
writeFileSync('src/i18n/en.json', JSON.stringify(arrays(en), null, 1) + '\n'); writeFileSync('src/i18n/bn.json', JSON.stringify(arrays(bn), null, 1) + '\n')
console.log(`${n} strings in English and Bangla`)
