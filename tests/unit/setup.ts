import 'fake-indexeddb/auto'
import { vi } from 'vitest'
// No test may reach the network. Each one sets the answer it needs.
vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ ok: false, reason: 'no_key' }))))
