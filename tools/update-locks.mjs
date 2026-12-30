// Writes the lockfiles again after a dependency in core/package.json or hosts/*/host.json changes.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { hosts, starter } from './create.mjs'

// Each lockfile is made in an empty folder. Beside a node_modules folder, npm leaves out the
// native packages of every other system, and `npm ci` then breaks on a Mac or in a container.
function lock(pkg, from) {
  const dir = mkdtempSync(join(tmpdir(), 'lock-'))
  try {
    writeFileSync(join(dir, 'package.json'), JSON.stringify(pkg))
    if (from) writeFileSync(join(dir, 'package-lock.json'), from)
    execFileSync('npm', ['install', '--package-lock-only', '--no-audit', '--no-fund'], {
      cwd: dir,
      stdio: 'inherit',
    })
    return readFileSync(join(dir, 'package-lock.json'), 'utf8')
  } finally {
    rmSync(dir, { recursive: true })
  }
}

const read = (...path) => JSON.parse(readFileSync(join(starter, ...path), 'utf8'))
const coreLock = lock(read('core/package.json'))
writeFileSync(join(starter, 'core/package-lock.json'), coreLock)
for (const host of hosts().filter((h) => h !== 'node')) {
  const pkg = read('core/package.json')
  Object.assign(pkg.dependencies, read('hosts', host, 'host.json').dependencies)
  // Starting from core's lockfile keeps every shared version the same.
  writeFileSync(join(starter, 'hosts', host, 'package-lock.json'), lock(pkg, coreLock))
}
