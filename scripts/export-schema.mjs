import fs from 'node:fs'
import { db } from '../server/db.js'

const rows = db.prepare("SELECT sql FROM sqlite_master WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%' ORDER BY CASE type WHEN 'table' THEN 1 WHEN 'index' THEN 2 ELSE 3 END, name").all()
const header = `-- 兔南畅购商城 SQLite 数据库结构\n-- 由 npm run db:schema 生成；运行时数据位于 data/changgou-mall.db\nPRAGMA foreign_keys = ON;\n\n`
fs.writeFileSync('database/schema.sql', header + rows.map((row) => `${row.sql};`).join('\n\n') + '\n')
console.log(`Schema exported: database/schema.sql (${rows.length} objects)`)
db.close()
