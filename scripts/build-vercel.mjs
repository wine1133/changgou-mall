import fs from 'node:fs'
import path from 'node:path'
import { build } from 'esbuild'

console.log('step root')
const root = process.cwd()
const outputRoot = path.join(root, '.vercel', 'output')
if (!outputRoot.startsWith(root)) throw new Error('Unsafe output path')
console.log('step rm')
fs.rmSync(outputRoot, { recursive: true, force: true })
fs.mkdirSync(path.join(outputRoot, 'static'), { recursive: true })
fs.mkdirSync(path.join(outputRoot, 'functions', 'api.func'), { recursive: true })
console.log('step copy')
function copyDir(source, target) {
  fs.mkdirSync(target, { recursive: true })
  for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
    const from = path.join(source, entry.name)
    const to = path.join(target, entry.name)
    if (entry.isDirectory()) copyDir(from, to)
    else fs.copyFileSync(from, to)
  }
}
copyDir(path.join(root, 'dist'), path.join(outputRoot, 'static'))
console.log('step build')
console.log('before esbuild')
await build({
  entryPoints: [path.join(root, 'api', 'index.js')],
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'cjs',
  outfile: path.join(outputRoot, 'functions', 'api.func', 'index.js'),
  footer: { js: 'module.exports = module.exports.default;' },
  external: ['node:sqlite'],
  sourcemap: false,
  logLevel: 'info'
})
console.log('after esbuild')
const functionConfig = {
  runtime: 'nodejs22.x',
  handler: 'index.js',
  launcherType: 'Nodejs',
  shouldAddHelpers: true,
  supportsResponseStreaming: true
}
fs.writeFileSync(path.join(outputRoot, 'functions', 'api.func', '.vc-config.json'), JSON.stringify(functionConfig, null, 2))
fs.writeFileSync(path.join(outputRoot, 'functions', 'api.func', 'package.json'), JSON.stringify({ type: 'commonjs' }, null, 2))

const config = {
  version: 3,
  routes: [
    { src: '/api(?:/.*)?', dest: '/api' },
    { handle: 'filesystem' },
    { src: '/(.*)', dest: '/index.html' }
  ]
}
fs.writeFileSync(path.join(outputRoot, 'config.json'), JSON.stringify(config, null, 2))
console.log('Vercel Build Output created at .vercel/output')



