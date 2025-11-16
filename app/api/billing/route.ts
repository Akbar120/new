import { sql, withSqlRetry } from "@/lib/db"
import { NextResponse } from "next/server"

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const date = searchParams.get("date")

    await withSqlRetry(async () => sql`
      ALTER TABLE billing_records
      ADD COLUMN IF NOT EXISTS customer_name text,
      ADD COLUMN IF NOT EXISTS payment_method text,
      ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT NOW()
    `)

    let records

    if (date) {
      records = await withSqlRetry(async () => sql`
        SELECT id, bill_number as "billNumber", date, total_amount as "totalAmount"
        FROM billing_records
        WHERE date = ${date}
        ORDER BY date DESC
      `)
    } else {
      records = await withSqlRetry(async () => sql`
        SELECT id, bill_number as "billNumber", date, total_amount as "totalAmount",
               customer_name as "customerName", payment_method as "paymentMethod", created_at as "createdAt"
        FROM billing_records
        ORDER BY date DESC
      `)
    }

    // Fetch items for each billing record
    const recordsWithItems = await Promise.all(
      records.map(async (record: any) => {
        const items = await withSqlRetry(async () => sql`
          SELECT id, product_id as "productId", product_name as "productName", quantity,
                 loose_quantity as "looseQuantity", amount_per_unit as "amountPerUnit",
                 total_amount as "totalAmount", is_loose_product as "isLooseProduct",
                 COALESCE(discount_percent, 0) as "discountPercent", COALESCE(discount_amount, 0) as "discountAmount"
          FROM billing_items
          WHERE billing_record_id = ${record.id}
        `)
        return { ...record, items }
      }),
    )

    return NextResponse.json(recordsWithItems)
  } catch (error) {
    console.error("Error fetching billing records:", error)
    return NextResponse.json({ error: "Failed to fetch billing records" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { billNumber, date, items, totalAmount, customerName, paymentMethod } = body

    await withSqlRetry(async () => sql`BEGIN`)
    const billingResult = await withSqlRetry(async () => sql`
      INSERT INTO billing_records (bill_number, date, total_amount, customer_name, payment_method)
      VALUES (${billNumber}, ${date}, ${totalAmount}, ${customerName || null}, ${paymentMethod || null})
      RETURNING id, bill_number as "billNumber", date, total_amount as "totalAmount",
                customer_name as "customerName", payment_method as "paymentMethod", created_at as "createdAt"
    `)

    const billingId = billingResult[0].id

    // Insert billing items
    await withSqlRetry(async () => sql`
      ALTER TABLE billing_items
      ADD COLUMN IF NOT EXISTS discount_percent numeric,
      ADD COLUMN IF NOT EXISTS discount_amount numeric
    `)

    const itemResults = await Promise.all(
      items.map(async (item: any) => {
        return await withSqlRetry(async () => sql`
          INSERT INTO billing_items (billing_record_id, product_id, product_name, quantity,
                                     loose_quantity, amount_per_unit, total_amount, is_loose_product,
                                     discount_percent, discount_amount)
          VALUES (${billingId}, ${item.productId}, ${item.product}, ${item.quantity},
                  ${item.looseQuantity}, ${item.amountPerUnit}, ${item.totalAmount}, ${item.isLooseProduct},
                  ${item.discountPercent || 0}, ${item.discountAmount || 0})
          RETURNING id, product_id as "productId", product_name as "productName", quantity,
                    loose_quantity as "looseQuantity", amount_per_unit as "amountPerUnit",
                    total_amount as "totalAmount", is_loose_product as "isLooseProduct",
                    discount_percent as "discountPercent", discount_amount as "discountAmount"
        `)
      }),
    )
    await withSqlRetry(async () => sql`COMMIT`)

    return NextResponse.json(
      {
        ...billingResult[0],
        items: itemResults.map((r: any) => r[0]),
      },
      { status: 201 },
    )
  } catch (error) {
    try { await withSqlRetry(async () => sql`ROLLBACK`) } catch {}
    console.error("Error creating billing record:", error)
    return NextResponse.json({ error: "Failed to create billing record" }, { status: 500 })
  }
}
