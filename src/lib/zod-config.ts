// The content security policy forbids eval, so Zod must not compile its schemas. Import this before building one.
import { config } from 'zod'

config({ jitless: true })
