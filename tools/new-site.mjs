import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { relative } from 'node:path'
import { parseArgs } from 'node:util'
import { create, describe, hosts, looks, presets } from './create.mjs'

const choices = (dir, first, names) =>
  names
    .map((name) => `    ${name.padEnd(13)}${name === first[0] ? first[1] : describe(dir, name)}`)
    .join('\n')

const help = `Make a new site.

  ./new-site northline
  ./new-site northline --preset services
  ./new-site --config northline.json

  --preset    what kind of site
${choices('presets', ['blank', 'Home, about, contact and privacy (used if you name none)'], presets())}

  --look      colors, type and shapes; each preset has its own unless you choose
${choices('looks', ['plain', 'System fonts and one blue, light and dark'], looks())}

  --host      ${hosts().join(', ')}   (node: your own server)
  --name      the name shown on the site   (from the folder name)
  --url       https://yourdomain.com
  --phone, --email, --tagline
  --dest      where to put it   (beside web-core)
  --config    a JSON file with any of the above; see docs/example-site.json
  --install   run npm ci afterwards
  --git       start a git repository with a first commit
`

try {
  const text = { type: 'string' }
  const flag = { type: 'boolean' }
  const { values, positionals } = parseArgs({
    // Phones and word processors turn "--" into a dash.
    args: process.argv.slice(2).map((arg) => arg.replace(/^[–—]-?/, '--')),
    allowPositionals: true,
    options: {
      preset: text,
      look: text,
      host: text,
      name: text,
      url: text,
      phone: text,
      email: text,
      tagline: text,
      dest: text,
      config: text,
      install: flag,
      git: flag,
      help: { ...flag, short: 'h' },
    },
  })
  if (values.help || (!positionals.length && !values.config)) {
    console.log(help)
    process.exit(values.help ? 0 : 1)
  }
  if (positionals.length > 1) throw new Error(`Only one site at a time: ${positionals.join(' ')}`)

  const file = values.config ? readConfig(values.config) : {}
  const { preset, look, host, dest, install, git, name, url, tagline, phone, email } = values
  const given = (object) =>
    Object.fromEntries(Object.entries(object).filter(([, v]) => v !== undefined))
  const contact = { ...file.site?.contact, ...given({ phone, email }) }
  const site = create({
    ...file,
    ...given({ slug: positionals[0], preset, look, host, dest }),
    site: {
      ...file.site,
      ...given({ name, url, tagline }),
      ...(Object.keys(contact).length && { contact }),
    },
  })

  const run = (command, ...args) =>
    execFileSync(command, args, { cwd: site.dest, stdio: 'inherit' })
  if (install) run('npm', 'ci', '--no-audit', '--no-fund')
  if (git) {
    run('git', 'init', '--quiet', '--initial-branch=main')
    run('git', 'add', '--all')
    run('git', 'commit', '--quiet', '--message', `Start ${site.name} from web-core`)
  }

  const folder = relative(process.cwd(), site.dest) || '.'
  const path = /[^\w./-]/.test(folder) ? `'${folder.replaceAll("'", "'\\''")}'` : folder
  console.log(`Made ${site.name} (${site.preset} preset, ${site.look} look, ${site.host} host) in ${site.dest}

Next:
  cd ${path} && ${install ? '' : 'npm ci && '}npm run dev

Then edit site.config.json, src/theme/theme.css and src/content/.`)
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}

function readConfig(path) {
  let config
  try {
    config = JSON.parse(readFileSync(path, 'utf8'))
  } catch (error) {
    throw new Error(`Could not read ${path}: ${error.message}`, { cause: error })
  }
  const known = ['$schema', 'slug', 'preset', 'look', 'host', 'dest', 'site', 'theme']
  for (const key of Object.keys(config))
    if (!known.includes(key))
      throw new Error(
        `${path} has an unknown setting "${key}". Known: ${known.slice(1).join(', ')}.`,
      )
  return config
}
