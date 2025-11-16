import { sql, withSqlRetry } from "@/lib/db"
import { NextResponse } from "next/server"

async function ensureTagTables() {
  await sql`CREATE TABLE IF NOT EXISTS tags (id SERIAL PRIMARY KEY, name TEXT UNIQUE NOT NULL)`
  await sql`CREATE TABLE IF NOT EXISTS product_tags (product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE, tag_id INTEGER NOT NULL REFERENCES tags(id) ON DELETE CASCADE, PRIMARY KEY (product_id, tag_id))`
  await sql`CREATE INDEX IF NOT EXISTS idx_tags_name ON tags(name)`
  await sql`CREATE INDEX IF NOT EXISTS idx_product_tags_tag_id ON product_tags(tag_id)`
  await sql`CREATE INDEX IF NOT EXISTS idx_product_tags_product_id ON product_tags(product_id)`
}

export async function GET() {
  try {
    await ensureTagTables()
    const rows = await withSqlRetry(async () => sql`
      SELECT t.name, COUNT(pt.product_id) as count
      FROM tags t
      LEFT JOIN product_tags pt ON pt.tag_id = t.id
      GROUP BY t.id, t.name
      ORDER BY t.name
    `)
    return NextResponse.json(rows)
  } catch (error) {
    console.error("Error fetching tags:", error instanceof Error ? error.message : error)
    return NextResponse.json({ error: "Failed to fetch tags" }, { status: 500 })
  }
}