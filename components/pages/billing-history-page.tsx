"use client"

import { useEffect, useMemo, useState } from "react"
import { useProducts } from "@/lib/product-context"
import { Button } from "@/components/ui/button"
import { Calendar, FileText, Printer, Share } from "lucide-react"

interface BillingItem {
  id: number
  product?: string
  productName?: string
  quantity: number
  looseQuantity: number
  amountPerUnit: number
  totalAmount: number
  isLooseProduct: boolean
  discountPercent?: number
  discountAmount?: number
}

interface BillingRecord {
  id: number
  billNumber: string
  date: string
  totalAmount: number
  createdAt: string
  items: BillingItem[]
}


export default function BillingHistoryPage() {
  const [billingRecords, setBillingRecords] = useState<BillingRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const { products, getPendingLooseRevenue } = useProducts() as any

  const groupedByDate = useMemo(() => {
    const grouped: Record<string, typeof billingRecords> = {}
    billingRecords.forEach((record) => {
      if (!grouped[record.date]) {
        grouped[record.date] = []
      }
      grouped[record.date].push(record)
    })
    return grouped
  }, [billingRecords])


   const fetchBillingRecords = async () => {
    try {
      setLoading(true)
      const res = await fetch("/api/billing")
      if (!res.ok) throw new Error("Failed to fetch billing records")
      const data = await res.json()
      setBillingRecords(data)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error fetching billing records")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchBillingRecords()
  }, [])

  const sortedDates = Object.keys(groupedByDate).sort().reverse()

  const formatCurrency = (n: number) => `₹${Number(n).toFixed(2)}`

  const buildPrintableHtml = (record: BillingRecord) => {
    const companyName = "Al-Barkat Enterprises"
    const taxPercent = 0
    const subtotal = record.items.reduce((s, it) => s + (((Number(it.quantity || 0) + Number(it.looseQuantity || 0)) * Number(it.amountPerUnit || 0))), 0)
    const discountSum = record.items.reduce((s, it) => s + Number(it.discountAmount || 0), 0)
    const subtotalAfterDiscount = Math.max(0, subtotal - discountSum)
    const inferredTax = Math.max(0, Number(record.totalAmount) - subtotalAfterDiscount)
    const taxAmount = inferredTax > 0 ? inferredTax : subtotalAfterDiscount * (taxPercent / 100)
    const discount = discountSum
    const total = subtotalAfterDiscount + taxAmount
    const dateStr = new Date(record.date).toLocaleDateString("en-US", { day: "2-digit", month: "short", year: "numeric" })
    const itemsRows = record.items.map((it) => `
      <tr>
        <td class="item-name">${it.product}</td>
        <td class="qty">${it.isLooseProduct ? it.looseQuantity : it.quantity}</td>
        <td class="price">${formatCurrency(it.amountPerUnit)}</td>
        <td class="total">${formatCurrency(it.totalAmount)}</td>
      </tr>
    `).join("")
    const customer = (record as any).customerName || "Walk-in"
    const payment = (record as any).paymentMethod || "—"
    return `<!doctype html>
    <html>
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Invoice ${record.billNumber}</title>
        <style>
          :root { --blue:#1f3a8a; --muted:#6b7280; --card:#ffffff; --bg:#f8fafc; --green:#65a30d; }
          body { margin:0; background:var(--bg); font-family:system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial; color:#0f172a; }
          .wrap { max-width:420px; margin:20px auto; padding:16px; }
          .brand { text-align:center; }
          .logo-img { width:100px; height:100px; border-radius:8px; margin:2px auto 10px auto; object-fit:contain; }
          .title { font-size:24px; font-weight:800; color:#1e3a8a; margin:8px 0 2px; }
          .subtitle { font-size:13px; color:var(--muted); }
          .card { background:var(--card); border-radius:12px; box-shadow:0 2px 6px rgba(0,0,0,0.06); padding:14px; margin-top:14px; }
          .meta { display:flex; justify-content:space-between; font-size:13px; color:#0f172a; }
          .meta .muted { color:var(--muted); font-size:12px; }
          table { width:100%; border-collapse:collapse; margin-top:10px; }
          thead th { text-align:left; font-size:11px; letter-spacing:0.02em; color:var(--muted); padding:8px 0; border-bottom:1px solid #e5e7eb; }
          tbody td { padding:8px 0; border-bottom:1px solid #f1f5f9; font-size:13px; }
          .item-name { width:50%; }
          .qty, .price, .total { width:16%; text-align:right; }
          .summary { margin-top:8px; }
          .row { display:flex; justify-content:space-between; font-size:13px; margin:6px 0; }
          .total-row { font-weight:800; color:#1f2937; font-size:16px; }
          .actions { display:flex; gap:12px; margin-top:12px; }
          .btn { flex:1; padding:10px 12px; border-radius:10px; border:1px solid #1f2937; background:#fff; color:#1f2937; font-weight:600; }
          .btn-green { border-color:#65a30d; background:#65a30d; color:#fff; }
          @media print { .actions { display:none } .wrap { box-shadow:none; } }
        </style>
      </head>
      <body>
        <div class="wrap">
          <div class="brand">
            <img class="logo-img" src="/logo.png" alt="Al-Barkat Enterprises" />
            <div class="title">${companyName}</div>
            <div class="subtitle">Tax Invoice</div>
          </div>
          <div class="card">
            <div class="meta">
              <div>
                <div>Invoice #${record.billNumber}</div>
                <div class="muted">Date: ${dateStr}</div>
              </div>
              <div>
                <div>Customer</div>
                <div class="muted">${customer}</div>
                <div class="muted">Payment: ${payment}</div>
              </div>
            </div>
            <table>
              <thead>
                <tr><th>ITEM</th><th class="qty">QTY</th><th class="price">PRICE</th><th class="total">TOTAL</th></tr>
              </thead>
              <tbody>
                ${itemsRows}
              </tbody>
            </table>
            <div class="summary">
              <div class="row"><span>Subtotal</span><span>${formatCurrency(subtotal)}</span></div>
              <div class="row"><span>Discounts</span><span>${formatCurrency(discount)}</span></div>
              <div class="row"><span>Tax (${taxPercent}%)</span><span>${formatCurrency(taxAmount)}</span></div>
              <div class="row total-row"><span>Total</span><span>${formatCurrency(total)}</span></div>
            </div>
            <div class="actions">
              <button class="btn" onclick="window.print()">Print</button>
              <button class="btn btn-green" onclick="navigator.share ? navigator.share({ title: 'Invoice ${record.billNumber}', text: '${companyName}', url: location.href }) : alert('Share not supported')">Share</button>
            </div>
          </div>
        </div>
      </body>
    </html>`
  }

  const printBill = (record: BillingRecord) => {
    const html = buildPrintableHtml(record)
    const w = window.open("", "PRINT", "width=520,height=800")
    if (!w) return
    w.document.open()
    w.document.write(html)
    w.document.close()
    w.focus()
    w.print()
    w.close()
  }

  if (loading) {
    return (
      <div className="flex-1 overflow-auto">
        <div className="p-6 lg:p-8">
          <div className="text-center py-12">
            <FileText className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-800 mb-2">Loading Billing Records…</h2>
            <p className="text-gray-600">Please wait while we fetch your data</p>
          </div>
        </div>
      </div>
    )
  }

  if (billingRecords.length === 0) {
    return (
      <div className="flex-1 overflow-auto">
        <div className="p-6 lg:p-8">
          <div className="text-center py-12">
            <FileText className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-800 mb-2">No Billing Records</h2>
            <p className="text-gray-600">Create your first bill to see it here</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-auto">
      <div className="p-6 lg:p-8 space-y-6">
        <div className="text-center">
          <h1 className="text-3xl font-bold">Billing History</h1>
          <p className="text-muted-foreground mt-1">View all created bills organized by date</p>
        </div>

        <div className="space-y-6">
          {sortedDates.map((date) => (
            <div key={date} className="space-y-3">
              <div className="flex items-center gap-2 text-lg font-semibold">
                <Calendar className="h-5 w-5 text-blue-500" />
                {new Date(date).toLocaleDateString("en-US", {
                  weekday: "long",
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </div>

              <div className="grid gap-3">
                {groupedByDate[date].map((record) => (
                  <div key={record.id} className="rounded-xl bg-muted/20 p-4">
                    <div className="text-center">
                      <div className="mx-auto w-20 h-20 rounded-lg bg-foreground text-background flex items-center justify-center font-bold">AB</div>
                      <h2 className="mt-3 text-2xl font-extrabold text-blue-900">Al-Barkat Enterprises</h2>
                      <p className="text-sm text-muted-foreground">Tax Invoice</p>
                    </div>
                    <div className="mt-4  rounded-xl border shadow-sm">
                      <div className="flex items-start justify-between px-4 pt-4">
                        <div>
                          <p className="font-semibold">Invoice #{record.billNumber}</p>
                          <p className="text-xs text-muted-foreground">Date: {new Date(record.date).toLocaleDateString("en-US", { day: "2-digit", month: "short", year: "numeric" })}</p>
                        </div>
                        <div>
                          <p className="font-semibold">Customer</p>
                          <p className="text-xs text-muted-foreground">Walk-in</p>
                        </div>
                      </div>
                      <div className="px-4 mt-3">
                        <div className="grid grid-cols-12 text-xs text-muted-foreground border-b pb-2">
                          <div className="col-span-6">ITEM</div>
                          <div className="col-span-2 text-right">QTY</div>
                          <div className="col-span-2 text-right">PRICE</div>
                          <div className="col-span-2 text-right">TOTAL</div>
                        </div>
                        <div className="max-h-40 overflow-y-auto">
                          {record.items.map((item) => (
                            <div key={item.id} className="grid grid-cols-12 py-2 border-b last:border-b-0 text-sm">
                              <div className="col-span-6 font-medium text-foreground">{item.product || (item as any).productName}</div>
                              <div className="col-span-2 text-right">{item.isLooseProduct ? item.looseQuantity : item.quantity}</div>
                              <div className="col-span-2 text-right">{formatCurrency(item.amountPerUnit)}</div>
                              <div className="col-span-2 text-right font-semibold">{formatCurrency(item.totalAmount)}</div>
                            </div>
                          ))}
                        </div>
                        <div className="space-y-1 pt-3">
                          <div className="flex justify-between text-sm"><span className="text-muted-foreground">Subtotal</span><span>{formatCurrency(record.items.reduce((s,it)=> s + Number(((it.quantity||0)+(it.looseQuantity||0))*(it.amountPerUnit||0)), 0))}</span></div>
                          <div className="flex justify-between text-sm"><span className="text-muted-foreground">Discounts</span><span>{formatCurrency(record.items.reduce((s,it)=> s + Number(it.discountAmount||0), 0))}</span></div>
                          <div className="flex justify-between text-sm"><span className="text-muted-foreground">Tax (5%)</span><span>{formatCurrency(Math.max(0, Number(record.totalAmount) - Math.max(0, record.items.reduce((s,it)=> s + Number(((it.quantity||0)+(it.looseQuantity||0))*(it.amountPerUnit||0)), 0) - record.items.reduce((s,it)=> s + Number(it.discountAmount||0), 0))))}</span></div>
                          <div className="flex justify-between text-sm"><span className="text-muted-foreground">Loose Product Profit</span><span>{formatCurrency(uniqueLooseProducts(record.items).reduce((sum, pid)=> sum + looseProfit(pid), 0))}</span></div>
                          <div className="flex justify-between text-base font-extrabold"><span>Total</span><span>{formatCurrency(Number(record.totalAmount))}</span></div>
                        </div>
                      </div>
                    </div>
                    <div className="mt-4 flex gap-3">
                      <Button variant="outline" className="flex-1 gap-2" onClick={() => printBill(record)}>
                        <Printer size={16} />
                        Print
                      </Button>
                      <Button className="flex-1 gap-2 bg-green-500 hover:bg-green-600" onClick={() => { if (navigator.share) { navigator.share({ title: `Invoice ${record.billNumber}`, text: "Al-Barkat Enterprises", url: window.location.href }) } else { window.alert("Sharing not supported on this device") } }}>
                        <Share size={16} />
                        Share
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
  function uniqueLooseProducts(items: BillingItem[]) {
    const ids = new Set<number>()
    items.forEach((it) => { if (it.isLooseProduct && it.product) { const p = products.find((pr: any)=> pr.name === it.product); if (p) ids.add(p.id) } })
    return Array.from(ids)
  }
  function looseProfit(productId: number) {
    const p = products.find((pr: any)=> pr.id === productId)
    if (!p) return 0
    const revenue = Number(getPendingLooseRevenue(productId) || 0)
    const packetPrice = Number(p.buyingPrice || 0)
    return Math.max(0, revenue - packetPrice)
  }
