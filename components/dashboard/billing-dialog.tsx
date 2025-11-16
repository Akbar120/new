"use client"

import { useState, useEffect } from "react"
import { Plus, Trash2, Edit2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { useProducts, type Product } from "@/lib/product-context"
import { ProductSearchModal } from "@/components/product-search-modal"
import { BillSummary } from "@/components/bill-summary"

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

export default function BillingDialog() {
  const { products, addBillingRecord } = useProducts()
  const [open, setOpen] = useState(false)
  const [showSearchModal, setShowSearchModal] = useState(false)
  const [showBillSummary, setShowBillSummary] = useState(false)
  
  const [addedItems, setAddedItems] = useState<BillingItem[]>([])
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [currentItem, setCurrentItem] = useState<BillingItem>({
    id: "",
    productId: "",
    product: "",
    quantity: 0,
    looseQuantity: 0,
    amountPerUnit: 0,
    totalAmount: 0,
    isLooseProduct: false,
    discountPercent: 0,
    discountAmount: 0,
  })

  useEffect(() => {
    if (open) {
      setAddedItems([])
      setShowSearchModal(false)
      setSelectedProduct(null)
      setCurrentItem({
        id: "",
        productId: "",
        product: "",
        quantity: 0,
        looseQuantity: 0,
        amountPerUnit: 0,
        totalAmount: 0,
        isLooseProduct: false,
        discountPercent: 0,
        discountAmount: 0,
      })
    }
  }, [open])

  const round2 = (n: number) => Math.round(n * 100) / 100
  const clamp = (n: number, min = 0, max = Number.POSITIVE_INFINITY) => Math.min(Math.max(n, min), max)

  const handleQuantityChange = (field: "quantity" | "looseQuantity" | "discountPercent", value: string) => {
    const numValue = Number.parseFloat(value) || 0
    const updatedItem = { ...currentItem, [field]: field === "discountPercent" ? clamp(numValue, 0, 100) : clamp(numValue, 0) }

    const totalUnits = updatedItem.quantity + updatedItem.looseQuantity
    const gross = totalUnits * updatedItem.amountPerUnit
    const discountAmt = round2(gross * ((updatedItem.discountPercent || 0) / 100))
    updatedItem.discountAmount = discountAmt
    updatedItem.totalAmount = round2(gross - discountAmt)

    setCurrentItem(updatedItem)
  }

  const [totalError, setTotalError] = useState<string | null>(null)
  const handleTotalOverride = (value: string) => {
    const entered = Number.parseFloat(value)
    const totalUnits = currentItem.quantity + currentItem.looseQuantity
    const gross = round2(totalUnits * currentItem.amountPerUnit)
    if (!Number.isFinite(entered)) {
      setTotalError("Enter a valid amount")
      return
    }
    let t = clamp(entered, 0, gross)
    setTotalError(entered > gross ? "Cannot exceed original total" : null)
    const pct = gross > 0 ? ((gross - t) / gross) * 100 : 0
    const dp = clamp(round2(pct), 0, 100)
    const da = round2(gross - t)
    setCurrentItem({ ...currentItem, totalAmount: round2(t), discountPercent: dp, discountAmount: da })
  }

  const handleProductSelect = (product: Product) => {
    setShowSearchModal(false)
    setSelectedProduct(product)
    const amountPerUnit = product.isLooseProduct
      ? product.looseAmountPerUnit || product.sellingPrice
      : product.sellingPrice

    setCurrentItem({
      id: "",
      productId: product.id.toString(),
      product: product.name,
      quantity: 0,
      looseQuantity: 0,
      amountPerUnit: amountPerUnit,
      totalAmount: 0,
      isLooseProduct: product.isLooseProduct || false,
      discountPercent: 0,
      discountAmount: 0,
    })
  }

  const handleDone = () => {
    if (currentItem.product && (currentItem.quantity > 0 || currentItem.looseQuantity > 0)) {
      const newItem: BillingItem = {
        ...currentItem,
        id: Date.now().toString(),
      }
      setAddedItems([...addedItems, newItem])

      setCurrentItem({
        id: "",
        productId: "",
        product: "",
        quantity: 0,
        looseQuantity: 0,
        amountPerUnit: 0,
        totalAmount: 0,
        isLooseProduct: false,
        discountPercent: 0,
        discountAmount: 0,
      })
      setSelectedProduct(null)
    }
  }

  const handleRemoveItem = (id: string) => {
    setAddedItems(addedItems.filter((item) => item.id !== id))
  }

  const handleViewBillSummary = () => {
    setShowBillSummary(true)
    setOpen(false)
  }

  const handleBillFinalize = (itemsToFinalize?: BillingItem[], customerName?: string) => {
    const payload = itemsToFinalize && itemsToFinalize.length > 0 ? itemsToFinalize : addedItems
    if (payload.length > 0) {
      addBillingRecord({
        billNumber: `BILL-${Date.now()}`,
        date: new Date().toISOString().split("T")[0],
        items: payload,
        totalAmount: payload.reduce((sum, item) => sum + item.totalAmount, 0),
        customerName,
      })
    }
  }

  return (
    <>
      <Button
        onClick={() => setOpen(true)}
        size="lg"
        className="bg-gradient-to-r from-blue-500 to-teal-500 hover:from-blue-600 hover:to-teal-600 text-white font-semibold shadow-lg"
      >
        Open Billing
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className={` max-w-none max-h-none overflow-y-auto`}>
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold">Billing</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4 flex flex-col">
            <div className="order-0 sticky top-0 z-10 bg-background/80 backdrop-blur border-b pb-3">
              {!showSearchModal && !selectedProduct && (
                <Button onClick={() => setShowSearchModal(true)} className="w-full bg-blue-500 hover:bg-blue-600">
                  <Plus className="mr-2 h-4 w-4" />
                  Add Product
                </Button>
              )}
            </div>

            {addedItems.length > 0 && (
              <div className="order-2 space-y-2 border rounded-lg p-4 bg-white max-h-[40vh] sm:max-h-[50vh] overflow-y-auto relative z-10">
                <h3 className="font-semibold text-lg text-black">Added Products</h3>
                {addedItems.map((item) => (
                  <div key={item.id} className="flex items-center justify-between bg-white p-4 rounded border gap-4 transition-colors">
                    <div className="flex-1">
                      <p className="font-medium text-black">
                        {item.product}
                        {item.isLooseProduct && (
                          <span className="text-xs ml-2 bg-orange-200 text-orange-800 px-2 py-1 rounded">
                            Loose Product
                          </span>
                        )}
                      </p>
                      <p className="text-sm text-black/80 mt-1">
                        {item.quantity > 0 && `Qty: ${item.quantity} `}
                        {item.looseQuantity > 0 && `Loose: ${item.looseQuantity}`} | ₹{Number(item.amountPerUnit).toFixed(2)}/unit
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="text-right mr-2">
                        <p className="text-xs text-black/70">Total</p>
                        <p className="text-lg font-bold text-black">₹{Number(item.totalAmount).toFixed(2)}</p>
                        <p className="text-xs text-black/70">Discount: {Number(item.discountPercent || 0).toFixed(0)}%</p>
                      </div>
                      <Button
                        aria-label="Edit item"
                        onClick={() => {
                          setAddedItems((prev) => prev.filter((i) => i.id !== item.id))
                          const prod = products.find((p: Product) => p.id.toString() === item.productId)
                          if (prod) setSelectedProduct(prod)
                          setCurrentItem(item)
                        }}
                        variant="ghost"
                        size="icon"
                        className="text-blue-600 hover:text-blue-700"
                      >
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button
                        aria-label="Delete item"
                        onClick={() => handleRemoveItem(item.id)}
                        variant="ghost"
                        size="icon"
                        className="text-red-500 hover:text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {selectedProduct && !showSearchModal ? (
              <div className="order-1 space-y-4 border rounded-lg p-4 relative z-20 ">
                <div className="space-y-4">
                  <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                    <p className="text-sm font-medium text-green-800">
                      Selected: {selectedProduct.name}
                      {selectedProduct.isLooseProduct && (
                        <span className="ml-2 text-xs bg-orange-200 text-orange-800 px-2 py-1 rounded">
                          Loose Product
                        </span>
                      )}
                    </p>
                  </div>

                  {!selectedProduct.isLooseProduct && (
                    <div className="space-y-2">
                      <Label htmlFor="quantity" className="" >Quantity</Label>
                      <Input
                        id="quantity"
                        type="number"
                        value={currentItem.quantity || ""}
                        onChange={(e) => handleQuantityChange("quantity", e.target.value)}
                        placeholder="0"
                      />
                    </div>
                  )}

                  {selectedProduct.isLooseProduct && (
                    <div className="space-y-2">
                      <Label htmlFor="looseQuantity">Units in Packet (Loose Quantity)</Label>
                      <Input
                        id="looseQuantity"
                        type="number"
                        value={currentItem.looseQuantity || ""}
                        onChange={(e) => handleQuantityChange("looseQuantity", e.target.value)}
                        placeholder="0"
                      />
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label htmlFor="amountPerUnit">
                      {selectedProduct.isLooseProduct ? "Loose Unit Price (₹)" : "Unit Price (₹)"}
                    </Label>
                    <Input
                      id="amountPerUnit"
                      type="number"
                      value={currentItem.amountPerUnit || ""}
                      disabled
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="discountPercent">Discount (%)</Label>
                    <Input
                      id="discountPercent"
                      type="number"
                      value={currentItem.discountPercent ?? 0}
                      onChange={(e) => handleQuantityChange("discountPercent", e.target.value)}
                      placeholder="0"
                    />
                    <p className="text-xs text-gray-600">Discount: {Number(currentItem.discountPercent || 0).toFixed(0)}%</p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="totalAmount">Total Amount (₹)</Label>
                    <Input
                      id="totalAmount"
                      type="number"
                      value={currentItem.totalAmount}
                      onChange={(e) => handleTotalOverride(e.target.value)}
                      className="bg-background"
                    />
                    {totalError && <p className="text-xs text-red-600">{totalError}</p>}
                  </div>

                  <div className="flex gap-2">
                    <Button onClick={handleDone} className="flex-1 bg-green-500 hover:bg-green-600">
                      Done
                    </Button>
                    <Button
                      onClick={() => {
                        setShowSearchModal(true)
                        setSelectedProduct(null)
                      }}
                      variant="outline"
                      className="flex-1"
                    >
                      Change Product
                    </Button>
                  </div>
                </div>
              </div>
            ) : null}

            {addedItems.length > 0 && !showSearchModal && !selectedProduct && (
              <Button
                onClick={handleViewBillSummary}
                className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold"
              >
                Done - View Bill Summary
              </Button>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <ProductSearchModal
        open={showSearchModal}
        onOpenChange={setShowSearchModal}
        products={products}
        onSelect={handleProductSelect}
      />

      <BillSummary
        open={showBillSummary}
        onOpenChange={setShowBillSummary}
        items={addedItems}
        onBillFinalize={handleBillFinalize}
      />
    </>
  )
}
