import { z } from 'zod'

// Disable Zod v4 JIT function compilation globally so strict CSP (script-src without 'unsafe-eval')
// never blocks or reports `new Function(...)` probes during schema validation.
z.config({ jitless: true })

export default defineNuxtPlugin({
  name: 'zod-jitless',
  enforce: 'pre',
  setup() {
    z.config({ jitless: true })
  },
})
