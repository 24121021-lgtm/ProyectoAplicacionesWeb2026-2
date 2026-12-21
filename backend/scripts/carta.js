import 'dotenv/config'
import pg from 'pg'
import {readFileSync} from 'node:fs'

if (!process.env.DATABASE_URL) throw new Error('Falta DATABASE_URL')
const db = new pg.Client({connectionString:process.env.DATABASE_URL})
try {
  await db.connect()
  db.on('notice', n => console.log(n.message))
  const results = await db.query(readFileSync(new URL('../sql/carta.sql',import.meta.url),'utf8'))
  console.table(results.at(-1).rows)
} finally {
  await db.end()
}
