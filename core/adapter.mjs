// Where the site runs. This is the only file that differs between hosts.
import node from '@astrojs/node'

export const adapter = node({
  mode: 'standalone',
  // Sends the content security policy as a header, not only as a <meta> tag.
  staticHeaders: true,
  // The default is 1 GB. The forms need far less.
  bodySizeLimit: 64 * 1024,
})
