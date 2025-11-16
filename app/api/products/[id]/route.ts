import { sql, withSqlRetry } from "@/lib/db"
import { NextResponse } from "next/server"
import { sql as raw } from "@/lib/db"

async function ensureTagTables() {
  await sql`CREATE TABLE IF NOT EXISTS tags (id SERIAL PRIMARY KEY, name TEXT UNIQUE NOT NULL)`
  await sql`CREATE TABLE IF NOT EXISTS product_tags (product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE, tag_id INTEGER NOT NULL REFERENCES tags(id) ON DELETE CASCADE, PRIMARY KEY (product_id, tag_id))`
  await sql`CREATE INDEX IF NOT EXISTS idx_tags_name ON tags(name)`
  await sql`CREATE INDEX IF NOT EXISTS idx_product_tags_tag_id ON product_tags(tag_id)`
  await sql`CREATE INDEX IF NOT EXISTS idx_product_tags_product_id ON product_tags(product_id)`
}

async function upsertTags(names: string[]) {
  const unique = Array.from(new Set(names.map((n) => n.trim()).filter((n) => n.length > 0)))
  const tagIds: number[] = []
  for (const name of unique) {
    const rows = await sql`INSERT INTO tags(name) VALUES(${name}) ON CONFLICT(name) DO UPDATE SET name = EXCLUDED.name RETURNING id`
    tagIds.push(rows[0].id as number)
  }
  return tagIds
}

async function setProductTags(productId: number, names: string[]) {
  await ensureTagTables()
  const tagIds = await upsertTags(names)
  await sql`DELETE FROM product_tags WHERE product_id = ${productId}`
  if (tagIds.length > 0) {
    for (const tagId of tagIds) {
      await sql`INSERT INTO product_tags(product_id, tag_id) VALUES(${productId}, ${tagId}) ON CONFLICT DO NOTHING`
    }
  }
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await ensureTagTables()
    const { id } = await params
    const result = await withSqlRetry(async () => sql`
      SELECT p.id, p.name, p.buying_price as "buyingPrice", p.selling_price as "sellingPrice",
             p.current_stock as "currentStock", p.description, p.image,
             p.loose_amount_per_unit as "looseAmountPerUnit", p.is_loose_product as "isLooseProduct",
             p.units_in_packet as "unitsInPacket",
             COALESCE((SELECT ARRAY_AGG(t.name ORDER BY t.name) FROM product_tags pt JOIN tags t ON t.id = pt.tag_id WHERE pt.product_id = p.id), ARRAY[]::text[]) as tags
      FROM products p
      WHERE p.id = ${Number.parseInt(id)}
    `)
    if (result.length === 0) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 })
    }
    return NextResponse.json(result[0])
  } catch (error) {
    console.error("Error fetching product:", error)
    return NextResponse.json({ error: "Failed to fetch product" }, { status: 500 })
  }
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await ensureTagTables()
    const { id } = await params
    const body = await request.json()
    const { name, buyingPrice, sellingPrice, currentStock, looseAmountPerUnit, isLooseProduct, unitsInPacket, tags = [] } = body

    const result = await withSqlRetry(async () => sql`
      UPDATE products
      SET name = ${name}, buying_price = ${buyingPrice}, selling_price = ${sellingPrice},
          current_stock = ${currentStock}, loose_amount_per_unit = ${looseAmountPerUnit || null},
          is_loose_product = ${isLooseProduct || false}, units_in_packet = ${unitsInPacket ?? 100},
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ${Number.parseInt(id)}
      RETURNING id, name, buying_price as "buyingPrice", selling_price as "sellingPrice",
                current_stock as "currentStock", loose_amount_per_unit as "looseAmountPerUnit",
                is_loose_product as "isLooseProduct", units_in_packet as "unitsInPacket"
    `)
    if (result.length === 0) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 })
    }
    const product = result[0]
    if (Array.isArray(tags)) {
      await withSqlRetry(async () => setProductTags(Number.parseInt(id), tags as string[]))
    }
    const withTags = await withSqlRetry(async () => sql`
      SELECT p.id, p.name, p.buying_price as "buyingPrice", p.selling_price as "sellingPrice",
             p.current_stock as "currentStock", p.description, p.image,
             p.loose_amount_per_unit as "looseAmountPerUnit", p.is_loose_product as "isLooseProduct",
             p.units_in_packet as "unitsInPacket",
             COALESCE((SELECT ARRAY_AGG(t.name ORDER BY t.name) FROM product_tags pt JOIN tags t ON t.id = pt.tag_id WHERE pt.product_id = p.id), ARRAY[]::text[]) as tags
      FROM products p
      WHERE p.id = ${product.id}
    `)
    return NextResponse.json(withTags[0])
  } catch (error) {
    console.error("Error updating product:", error)
    return NextResponse.json({ error: "Failed to update product" }, { status: 500 })
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    await sql`DELETE FROM products WHERE id = ${Number.parseInt(id)}`
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error deleting product:", error)
    return NextResponse.json({ error: "Failed to delete product" }, { status: 500 })
  }
}
