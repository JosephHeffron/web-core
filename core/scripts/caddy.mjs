// Prints this site's block for the Caddyfile on your server, from site.config.json.
//   npm run caddy            the site on 127.0.0.1:4321
//   npm run caddy -- 4322    another port, for the next site on the same server
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

export function caddyBlock({ url, port = 4321 }) {
  const { hostname } = new URL(url)
  if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error('Not a usable port')
  const www = hostname.startsWith('www.') ? hostname.slice(4) : `www.${hostname}`
  return `${hostname} {
	encode zstd gzip
	header {
		Strict-Transport-Security "max-age=31536000"
		X-Content-Type-Options nosniff
		X-Frame-Options DENY
		Referrer-Policy strict-origin-when-cross-origin
		Permissions-Policy "camera=(), microphone=(), geolocation=()"
		-Server
	}
	reverse_proxy 127.0.0.1:${port}
}

# Delete this block if ${www} has no DNS record.
${www} {
	redir https://${hostname}{uri} permanent
}
`
}

if (import.meta.main) {
  const { url } = JSON.parse(readFileSync(join(process.cwd(), 'site.config.json'), 'utf8'))
  process.stdout.write(caddyBlock({ url, port: Number(process.argv[2] ?? 4321) }))
}
