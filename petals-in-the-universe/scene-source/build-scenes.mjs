import { spawnSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.dirname(fileURLToPath(import.meta.url))
const projects = ['her-garden', 'love-words-flower']

function trimGeneratedJavaScript(cwd, project) {
  const assets = path.resolve(cwd, '../../public/scenes', project, 'assets')
  for (const name of readdirSync(assets)) {
    if (!name.endsWith('.js')) continue
    const file = path.join(assets, name)
    const source = readFileSync(file, 'utf8')
    writeFileSync(file, source.replace(/[ \t]+$/gm, ''))
  }
}

for (const project of projects) {
  const cwd = path.join(root, project)

  if (!existsSync(path.join(cwd, 'node_modules'))) {
    const install = spawnSync('bun', ['install'], { cwd, stdio: 'inherit' })
    if (install.status !== 0) process.exit(install.status ?? 1)
  }

  const build = spawnSync('bun', ['run', 'build'], { cwd, stdio: 'inherit' })
  if (build.status !== 0) process.exit(build.status ?? 1)
  trimGeneratedJavaScript(cwd, project)
}

console.log('Built the original Garden and Flower scenes into public/scenes/.')