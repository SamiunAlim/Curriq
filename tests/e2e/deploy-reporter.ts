// Writes the result of a run against the public site to the file that /audit shows.
import { readFileSync, writeFileSync } from 'node:fs'
import type { Reporter, TestCase, TestResult } from '@playwright/test/reporter'

export default class DeployReporter implements Reporter {
  rows = new Map<string, { id: string; name: string; pass: boolean; ms: number; at: string }>()
  onTestEnd(test: TestCase, r: TestResult) {
    const [id, name] = test.title.split(' | ')
    if (name) this.rows.set(id, { id, name, pass: r.status === 'passed', ms: r.duration, at: r.startTime.toISOString() })
  }
  onEnd() {
    const order = (id: string) => (id.startsWith('F') ? 1000 + Number(id.slice(1)) : 0)
    const results = [...this.rows.values()].sort((a, b) => order(a.id) - order(b.id) || a.id.localeCompare(b.id))
    writeFileSync('src/data/deploy-check.json', JSON.stringify({ url: process.env.BASE_URL, checked_at: new Date().toISOString(), results }, null, 1) + '\n')
    const file = 'src/data/features.json'
    const features = JSON.parse(readFileSync(file, 'utf8')) as { id: string; built: boolean }[]
    for (const f of features) { const r = this.rows.get(f.id); if (r) f.built = r.pass }
    writeFileSync(file, `[\n${features.map((f) => JSON.stringify(f)).join(',\n')}\n]\n`)
  }
}
