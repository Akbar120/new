"use client"

import React from "react"

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

interface BillingItem {
  id: string
  productId: string
  product: string
  quantity: number
  looseQuantity: number
  amountPerUnit: number
  totalAmount: number
  isLooseProduct: boolean
  discountPercent?: number
  discountAmount?: number
}

interface BillSummaryProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  items: BillingItem[]
  onBillFinalize?: (items: BillingItem[], customerName?: string) => void
}

export function BillSummary({ open, onOpenChange, items, onBillFinalize }: BillSummaryProps) {
  const round2 = (n: number) => Math.round(n * 100) / 100
  const [editableItems, setEditableItems] = React.useState<BillingItem[]>(items)
  React.useEffect(() => { setEditableItems(items) }, [items])
  const [audit, setAudit] = React.useState<{ ts: string; msg: string }[]>([])
  const log = (msg: string) => setAudit((prev) => [...prev, { ts: new Date().toISOString(), msg }])
  const [customerName, setCustomerName] = React.useState<string>("")
  const [customerError, setCustomerError] = React.useState<string | null>(null)

  const subtotalBeforeDiscount = editableItems.reduce((sum, it) => {
    const units = (it.quantity || 0) + (it.looseQuantity || 0)
    return sum + units * (it.amountPerUnit || 0)
  }, 0)
  const totalDiscountAmount = editableItems.reduce((sum, it) => sum + (it.discountAmount || 0), 0)
  const totalBillAmount = round2(editableItems.reduce((sum, it) => sum + (it.totalAmount || 0), 0))
  const discountPercentTotal = subtotalBeforeDiscount > 0 ? round2((totalDiscountAmount / subtotalBeforeDiscount) * 100) : 0
  

  const updateItem = (id: string, patch: Partial<BillingItem>) => {
    setEditableItems((prev) => prev.map((it) => {
      if (it.id !== id) return it
      const next = { ...it, ...patch }
      const units = (next.quantity || 0) + (next.looseQuantity || 0)
      const gross = units * (next.amountPerUnit || 0)
      const dPct = Math.min(Math.max(next.discountPercent || 0, 0), 100)
      const dAmt = round2(gross * (dPct / 100))
      next.discountPercent = dPct
      next.discountAmount = dAmt
      next.totalAmount = round2(gross - dAmt)
      log(`Item ${next.product} updated: qty=${next.quantity}, loose=${next.looseQuantity}, discount%=${dPct.toFixed(2)}, total=${next.totalAmount.toFixed(2)}`)
      return next
    }))
  }
  const updateItemTotal = (id: string, totalStr: string) => {
    const entered = Number.parseFloat(totalStr)
    setEditableItems((prev) => prev.map((it) => {
      if (it.id !== id) return it
      const units = (it.quantity || 0) + (it.looseQuantity || 0)
      const gross = units * (it.amountPerUnit || 0)
      if (!Number.isFinite(entered)) return it
      const t = Math.min(Math.max(entered, 0), gross)
      const pct = gross > 0 ? ((gross - t) / gross) * 100 : 0
      const dp = Math.min(Math.max(round2(pct), 0), 100)
      const da = round2(gross - t)
      log(`Item ${it.product} total override: total=${t.toFixed(2)} -> discount%=${dp.toFixed(2)}, discountAmt=${da.toFixed(2)}`)
      return { ...it, totalAmount: round2(t), discountPercent: dp, discountAmount: da }
    }))
  }

  const handleFinalize = () => {
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={` max-w-none max-h-none overflow-y-auto overflow-x-hidden`}>
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold">Bill Summary</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="border rounded-lg p-4 bg-white text-black">
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <Label htmlFor="customerName" className="text-sm">Customer Name (Optional)</Label>
                <Input
                  id="customerName"
                  placeholder="Enter customer name"
                  value={customerName}
                  onChange={(e) => {
                    const v = e.target.value
                    if (v.length > 100) { setCustomerError("Max 100 characters"); setCustomerName(v.slice(0,100)) } else { setCustomerError(null); setCustomerName(v) }
                  }}
                />
                {customerError && <p className="text-xs text-red-600 mt-1">{customerError}</p>}
              </div>
            </div>
          </div>
          <div className="space-y-4">
            {editableItems.map((item) => (
              <div key={item.id} className="flex items-center justify-between bg-white p-5 rounded-lg border">
                <div className="flex-1 text-black">
                  <p className="font-semibold text-black text-lg">{item.product}</p>
                  <p className="text-sm  mt-1">
                    {item.quantity > 0 && `Qty: ${item.quantity} `}
                    {item.looseQuantity > 0 && `Loose: ${item.looseQuantity}`}
                    {item.isLooseProduct && (
                      <span className="ml-2 text-xs bg-amber-200 text-amber-800 px-2 py-1 rounded">
                        Loose Product
                      </span>
                    )}
                  </p>
                  <div className="">
                    <span className="text-right text-sm text-black font-semibold">Line Total: ₹{Number(item.totalAmount).toFixed(2)}</span>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold text-black">₹{Number(item.totalAmount).toFixed(2)}</p>
                  <p className="text-xs text-black/70">Saved: ₹{Number(item.discountAmount || 0).toFixed(2)}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="border-t-2 pt-4 grid gap-3">
            <div className="flex justify-between text-sm">
              <span className="">Subtotal (no tax)</span>
              <span className="font-semibold ">₹{Number(subtotalBeforeDiscount).toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="">Discount Total</span>
              <span className="font-semibold ">₹{Number(totalDiscountAmount).toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="">Discount Total %</span>
              <span className="font-semibold ">{discountPercentTotal.toFixed(2)}%</span>
            </div>
            <div className="flex justify-between text-base font-bold">
              <span>Total</span>
              <span className="text-2xl">₹{Number(totalBillAmount).toFixed(2)}</span>
            </div>
          </div>

          <div className="flex gap-2">
            <Button onClick={() => onOpenChange(false)} variant="outline" className="flex-1">
              Close
            </Button>
            <Button onClick={() => { if (onBillFinalize) onBillFinalize(editableItems, customerName.trim() || undefined); handleFinalize() }} className="flex-1 bg-blue-500 hover:bg-blue-600">
              Print & Finalize Bill
            </Button>
          </div>

          {audit.length > 0 && (
            <div className="mt-4 border rounded p-3 bg-white">
              <p className="text-sm font-semibold text-black">Audit Trail</p>
              {audit.map((a, idx) => (
                <p key={idx} className="text-xs text-black/70">[{new Date(a.ts).toLocaleString()}] {a.msg}</p>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
