import { sql, withSqlRetry } from "@/lib/db"
import { NextResponse } from "next/server"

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

export async function GET(request: Request) {
  try {
    await ensureTagTables()
    const { searchParams } = new URL(request.url)
    const sort = searchParams.get("sort") || "id"
    const tag = searchParams.get("tag") || null
    const search = searchParams.get("search") || null

    // Build dynamic filters safely
    let whereSql = sql``
    if (tag && search) {
      whereSql = sql`WHERE EXISTS (SELECT 1 FROM product_tags pt JOIN tags t ON t.id = pt.tag_id WHERE pt.product_id = p.id AND t.name = ${tag}) AND LOWER(p.name) LIKE LOWER(${`%${search}%`})`
    } else if (tag) {
      whereSql = sql`WHERE EXISTS (SELECT 1 FROM product_tags pt JOIN tags t ON t.id = pt.tag_id WHERE pt.product_id = p.id AND t.name = ${tag})`
    } else if (search) {
      whereSql = sql`WHERE LOWER(p.name) LIKE LOWER(${`%${search}%`})`
    }

    // Sorting
    let orderSql = sql`ORDER BY p.id`
    switch (sort) {
      case "alpha":
        orderSql = sql`ORDER BY p.name ASC`
        break
      case "alpha_desc":
        orderSql = sql`ORDER BY p.name DESC`
        break
      case "price_asc":
        orderSql = sql`ORDER BY p.selling_price ASC`
        break
      case "price_desc":
        orderSql = sql`ORDER BY p.selling_price DESC`
        break
      case "tag":
        orderSql = sql`ORDER BY COALESCE((SELECT MIN(t.name) FROM product_tags pt JOIN tags t ON t.id = pt.tag_id WHERE pt.product_id = p.id), '') ASC`
        break
      case "stock_asc":
        orderSql = sql`ORDER BY p.current_stock ASC`
        break
      case "stock_desc":
        orderSql = sql`ORDER BY p.current_stock DESC`
        break
      case "updated_desc":
        orderSql = sql`ORDER BY p.updated_at DESC NULLS LAST`
        break
      case "updated_asc":
        orderSql = sql`ORDER BY p.updated_at ASC NULLS FIRST`
        break
    }

    const products = await withSqlRetry(async () => sql`
      SELECT p.id, p.name, p.buying_price as "buyingPrice", p.selling_price as "sellingPrice", 
             p.current_stock as "currentStock", p.description, p.image, 
             p.loose_amount_per_unit as "looseAmountPerUnit", p.is_loose_product as "isLooseProduct",
             p.units_in_packet as "unitsInPacket",
             COALESCE(
               (
                 SELECT ARRAY_AGG(t.name ORDER BY t.name)
                 FROM product_tags pt
                 JOIN tags t ON t.id = pt.tag_id
                 WHERE pt.product_id = p.id
               ),
               ARRAY[]::text[]
             ) as tags
      FROM products p
      ${whereSql}
      ${orderSql}
    `)
    return NextResponse.json(products)
  } catch (error) {
    console.error("Error fetching products:")
    return NextResponse.json({ error: "Failed to fetch products" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    await ensureTagTables()
    const body = await request.json()
    const { name, buyingPrice, sellingPrice, currentStock, looseAmountPerUnit, isLooseProduct, unitsInPacket, tags = [] ,image} = body

    const result = await withSqlRetry(async () => sql`
      INSERT INTO products (image,name, buying_price, selling_price, current_stock, 
                           loose_amount_per_unit, is_loose_product, units_in_packet)
      VALUES (${image},${name}, ${buyingPrice}, ${sellingPrice}, ${currentStock}, 
              ${looseAmountPerUnit || null}, ${isLooseProduct || false}, ${unitsInPacket ?? 100})
      RETURNING id,image, name, buying_price as "buyingPrice", selling_price as "sellingPrice",
                current_stock as "currentStock", loose_amount_per_unit as "looseAmountPerUnit",
                is_loose_product as "isLooseProduct", units_in_packet as "unitsInPacket"
    `)
    const product = result[0]
    if (Array.isArray(tags) && tags.length > 0) {
      await withSqlRetry(async () => setProductTags(product.id, tags as string[]))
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
    return NextResponse.json(withTags[0], { status: 201 })
  } catch (error) {
    console.error("Error creating product:", error instanceof Error ? error.message : error)
    return NextResponse.json({ error: "Database unavailable" }, { status: 500 })
  }
}
