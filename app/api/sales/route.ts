import { sql, withSqlRetry } from "@/lib/db"
import { NextResponse } from "next/server"

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const month = searchParams.get("month")

    let sales

    if (month) {
      const [year, monthNum] = month.split("-")
      sales = await withSqlRetry(async () => sql`
        SELECT id, product_id as "productId", product_name as "productName", quantity,
               sale_price as "salePrice", cost_price as "costPrice", sale_date as "saleDate"
        FROM sales
        WHERE DATE_TRUNC('month', sale_date) = DATE_TRUNC('month', ${new Date(year + "-" + monthNum + "-01")}::date)
        ORDER BY sale_date DESC
      `)
    } else {
      sales = await withSqlRetry(async () => sql`
        SELECT id, product_id as "productId", product_name as "productName", quantity,
               sale_price as "salePrice", cost_price as "costPrice", sale_date as "saleDate"
        FROM sales
        ORDER BY sale_date DESC
      `)
    }

    return NextResponse.json(sales)
  } catch (error) {
    console.error("Error fetching sales:", error)
    return NextResponse.json({ error: "Failed to fetch sales" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { productId, productName, quantity, salePrice, costPrice, saleDate } = body

    const result = await withSqlRetry(async () => sql`
      INSERT INTO sales (product_id, product_name, quantity, sale_price, cost_price, sale_date)
      VALUES (${productId}, ${productName}, ${quantity}, ${salePrice}, ${costPrice}, ${saleDate})
      RETURNING id, product_id as "productId", product_name as "productName", quantity,
                sale_price as "salePrice", cost_price as "costPrice", sale_date as "saleDate"
    `)
    return NextResponse.json(result[0], { status: 201 })
  } catch (error) {
    console.error("Error creating sale:", error)
    return NextResponse.json({ error: "Failed to create sale" }, { status: 500 })
  }
}
