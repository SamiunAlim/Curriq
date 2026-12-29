import { afterEach, describe, expect, it } from 'vitest'
import { GET, POST } from '../../api/ai'
const post = (body: string, ip = '1.1.1.1') => POST(new Request('http://x/api/ai', { method: 'POST', body, headers: { 'x-forwarded-for': ip } }))
afterEach(() => { delete process.env.AI_API_KEY })
describe('/api/ai', () => {
  it('says no_key when none is set', async () => { expect(await (await post('{}')).json()).toEqual({ ok: false, reason: 'no_key' }); expect(await GET().json()).toEqual({ ok: true, configured: false }) })
  it('refuses bad input before calling the model', async () => {
    process.env.AI_API_KEY = 'test'
    expect((await post('nope')).status).toBe(400)
    expect(await (await post('{"agent":"x"}')).json()).toEqual({ ok: false, reason: 'invalid_input' })
    expect((await post('x'.repeat(60_001))).status).toBe(413)
  })
  it('limits calls per address', async () => { process.env.AI_API_KEY = 'test'; for (let i = 0; i < 20; i++) expect((await post('nope', '9.9.9.9')).status).toBe(400); expect((await post('nope', '9.9.9.9')).status).toBe(429); expect((await post('nope', '8.8.8.8')).status).toBe(400) })
})
