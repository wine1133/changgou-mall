import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')
const dbPath = process.env.DB_PATH?.trim() || path.join(root, 'data', 'changgou-mall.db')
if (fs.existsSync(dbPath)) fs.rmSync(dbPath, { force: true })
for (const suffix of ['-shm', '-wal']) {
  const file = `${dbPath}${suffix}`
  if (fs.existsSync(file)) fs.rmSync(file, { force: true })
}
console.log(`Database reset: ${dbPath}`)
