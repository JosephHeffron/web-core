// Where the site runs. This is the only file that differs between hosts.
// Vercel sets VERCEL itself when it builds. Everywhere else the plain Node server is used,
// so `npm start` and the browser tests work on your own machine.
import node from '@astrojs/node'
import vercel from '@astrojs/vercel'

export const adapter = process.env.VERCEL
  ? vercel()
  : node({ mode: 'standalone', staticHeaders: true, bodySizeLimit: 64 * 1024 })
