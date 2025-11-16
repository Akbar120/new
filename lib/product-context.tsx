"use client"

import type React from "react"
import { createContext, useContext, useState, useEffect, useRef } from "react"
import { toast } from "sonner"

export interface Product {
  id: number
  name: string
  buyingPrice: number
  sellingPrice: number
  currentStock: number
  description?: string
  image?: string | null
  looseAmountPerUnit?: number
  isLooseProduct?: boolean
  unitsInPacket?: number
  tags?: string[]
  productType?: "loose" | "standard"
}

export interface SaleRecord {
  id: number
  productId: number
  productName: string
  quantity: number
  salePrice: number
  costPrice: number
  saleDate: string
}

export interface BillingRecord {
  id?: string
  billNumber: string
  date: string
  items: BillingItem[]
  totalAmount: number
}

export interface BillingItem {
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

interface ServiceStatus {
  available: boolean
  lastChecked: string | null
  message?: string | null
}

interface ProductContextType {
  products: Product[]
  sales: SaleRecord[]
  billingRecords: BillingRecord[]
  addProduct: (product: Omit<Product, "id">) => Promise<void>
  updateProduct: (id: number, product: Omit<Product, "id">) => Promise<void>
  deleteProduct: (id: number) => Promise<void>
  updateStock: (id: number, newStock: number) => Promise<void>
  addSale: (sale: Omit<SaleRecord, "id">) => Promise<void>
  getSalesByMonth: (monthYear: string) => Promise<SaleRecord[]>
  addBillingRecord: (record: Omit<BillingRecord, "id">) => Promise<void>
  getBillingRecordsByDate: (date: string) => Promise<BillingRecord[]>
  loading: boolean
  error: string | null
  serviceStatus: ServiceStatus
  refresh: () => Promise<void>
  getProducts: (opts?: { sort?: string; tag?: string; search?: string }) => Promise<Product[]>
  getTags: () => Promise<{ name: string; count: number }[]>
}

const ProductContext = createContext<ProductContextType | undefined>(undefined)

export function ProductProvider({ children }: { children: React.ReactNode }) {
  const [products, setProducts] = useState<Product[]>([])
  const [sales, setSales] = useState<SaleRecord[]>([])
  const [billingRecords, setBillingRecords] = useState<BillingRecord[]>([])
  const [pendingLooseRevenue, setPendingLooseRevenue] = useState<Record<number, number>>({})
  const [auditLogs, setAuditLogs] = useState<{ ts: string; type: string; productId?: number; message: string }[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [serviceStatus, setServiceStatus] = useState<ServiceStatus>({ available: true, lastChecked: null, message: null })
  const previousUnitsRef = useRef<Map<number, number>>(new Map())

  async function fetchWithRetry(input: RequestInfo, init?: RequestInit, attempts = 3, baseDelayMs = 500) {
    let lastError: any = null
    for (let i = 0; i < attempts; i++) {
      try {
        const res = await fetch(input, init)
        if (!res.ok) {
          // Treat 503 or 5xx as transient
          if (res.status >= 500) {
            throw new Error(`Server error ${res.status}`)
          }
          return res
        }
        return res
      } catch (err: any) {
        lastError = err
        const delay = baseDelayMs * Math.pow(2, i)
        await new Promise((r) => setTimeout(r, delay))
      }
    }
    throw lastError
  }

  const refresh = async () => {
    try {
      setLoading(true)
      const [productsRes, salesRes] = await Promise.all([
        fetchWithRetry("/api/products"),
        fetchWithRetry("/api/sales"),
      ])
      if (!productsRes.ok || !salesRes.ok) {
        const reasons = [
          !productsRes.ok ? `Products (${productsRes.status})` : null,
          !salesRes.ok ? `Sales (${salesRes.status})` : null,
        ].filter(Boolean).join(", ")
        throw new Error(`Failed to fetch: ${reasons}`)
      }
      const productsData = await productsRes.json()
      const salesData = await salesRes.json()
      setProducts(productsData)
      setSales(salesData)
      setError(null)
      setServiceStatus({ available: true, lastChecked: new Date().toISOString(), message: null })
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Service unavailable"
      const friendly = msg.includes("Database connection") ? "Database configuration missing. Please set NEON_DATABASE_URL." : msg
      setError(friendly)
      setServiceStatus({ available: false, lastChecked: new Date().toISOString(), message: friendly })
      toast.error("Service Unavailable", { description: friendly })
    } finally {
      setLoading(false)
    }
  }

  async function getProducts(opts?: { sort?: string; tag?: string; search?: string }) {
    const params = new URLSearchParams()
    if (opts?.sort) params.set("sort", opts.sort)
    if (opts?.tag) params.set("tag", opts.tag)
    if (opts?.search) params.set("search", opts.search)
    const res = await fetchWithRetry(`/api/products?${params.toString()}`)
    if (!res.ok) throw new Error("Failed to fetch products")
    const data = await res.json()
    return data as Product[]
  }

  async function getTags() {
    const res = await fetchWithRetry(`/api/tags`)
    if (!res.ok) throw new Error("Failed to fetch tags")
    const data = await res.json()
    return data as { name: string; count: number }[]
  }

  useEffect(() => {
    refresh()
  }, [])

  // Monitoring: if service unavailable, auto-retry a few times with backoff
  useEffect(() => {
    if (serviceStatus.available) return
    let cancelled = false
    const attempt = async () => {
      let delay = 1000
      for (let i = 0; i < 3 && !cancelled; i++) {
        try {
          await refresh()
          break
        } catch (e) {
          // ignore
        }
        await new Promise((r) => setTimeout(r, delay))
        delay *= 2
      }
    }
    attempt()
    return () => { cancelled = true }
  }, [serviceStatus.available])

  useEffect(() => {
    for (const p of products) {
      const isLoose = p.productType === "loose" || p.isLooseProduct === true
      if (!isLoose) continue
      const current = p.unitsInPacket || 0
      const prev = previousUnitsRef.current.get(p.id)
      if (prev === undefined) {
        previousUnitsRef.current.set(p.id, current)
        continue
      }
      if (prev > 0 && current === 0) {
        const accumulated = pendingLooseRevenue[p.id] || 0
        const costPricePerUnit = p.buyingPrice / Math.max(prev, 1)
        addSale({
          productId: p.id,
          productName: p.name,
          quantity: 1,
          salePrice: Math.round(accumulated * 100) / 100,
          costPrice: Math.round(costPricePerUnit * 100) / 100,
          saleDate: new Date().toISOString(),
        })
        setPendingLooseRevenue((prevMap) => ({ ...prevMap, [p.id]: 0 }))
        setAuditLogs((prevLogs) => [...prevLogs, { ts: new Date().toISOString(), type: "loose-sale", productId: p.id, message: `Loose packet depleted; recorded sale ₹${Math.round(accumulated * 100) / 100}` }])
      }
      previousUnitsRef.current.set(p.id, current)
    }
  }, [products, pendingLooseRevenue])

  const addProduct = async (product: Omit<Product, "id">) => {
    try {
      const response = await fetchWithRetry("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(product),
      })
      if (!response.ok) throw new Error("Failed to add product")
      const newProduct = await response.json()
      setProducts([...products, newProduct])
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add product")
      toast.error("Failed to add product")
    }
  }

  const updateProduct = async (id: number, product: Omit<Product, "id">) => {
    try {
      const response = await fetchWithRetry(`/api/products/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(product),
      })
      if (!response.ok) throw new Error("Failed to update product")
      const updated = await response.json()
      setProducts(products.map((p) => (p.id === id ? updated : p)))
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update product")
      toast.error("Failed to update product")
    }
  }

  const deleteProduct = async (id: number) => {
    try {
      const response = await fetchWithRetry(`/api/products/${id}`, { method: "DELETE" })
      if (!response.ok) throw new Error("Failed to delete product")
      setProducts(products.filter((p) => p.id !== id))
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete product")
      toast.error("Failed to delete product")
    }
  }

  const updateStock = async (id: number, newStock: number) => {
    const product = products.find((p) => p.id === id)
    if (!product) return
    await updateProduct(id, { ...product, currentStock: newStock })
    setAuditLogs((prev) => [...prev, { ts: new Date().toISOString(), type: "stock", productId: id, message: `Stock updated to ${newStock}` }])
  }

  const addSale = async (sale: Omit<SaleRecord, "id">) => {
    try {
      const response = await fetchWithRetry("/api/sales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sale),
      })
      if (!response.ok) throw new Error("Failed to add sale")
      const newSale = await response.json()
      setSales([...sales, newSale])

      const product = products.find((p) => p.id === sale.productId)
      const isLoose = product?.productType === "loose" || product?.isLooseProduct === true
      if (product && !isLoose) {
        await updateStock(sale.productId, product.currentStock - sale.quantity)
      }
      setAuditLogs((prev) => [...prev, { ts: new Date().toISOString(), type: "sale", productId: sale.productId, message: `Sale recorded qty=${sale.quantity} price=₹${sale.salePrice.toFixed(2)}` }])
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add sale")
      toast.error("Failed to add sale")
    }
  }

  const getSalesByMonth = async (monthYear: string) => {
    try {
      const response = await fetchWithRetry(`/api/sales?month=${monthYear}`)
      if (!response.ok) throw new Error("Failed to fetch sales")
      return await response.json()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch sales")
      toast.error("Failed to fetch sales")
      return []
    }
  }

  const addBillingRecord = async (record: Omit<BillingRecord, "id">) => {
    try {
      const response = await fetchWithRetry("/api/billing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(record),
      })
      if (!response.ok) throw new Error("Failed to add billing record")
      const newRecord = await response.json()
      setBillingRecords([...billingRecords, newRecord])
      setAuditLogs((prev) => [...prev, { ts: new Date().toISOString(), type: "billing", message: `Billing record ${newRecord.billNumber} added total=₹${Number(newRecord.totalAmount).toFixed(2)}` }])

      for (const item of record.items) {
        const productId = Number.parseInt(item.productId)
        const product = products.find((p) => p.id === productId)
        if (!product) continue

        const isLoose = product.productType === "loose" || item.isLooseProduct || product.isLooseProduct === true
        if (isLoose) {
          const currentUnits = product.unitsInPacket || 0
          const newUnits = Math.max(0, currentUnits - (item.looseQuantity || 0))
          const newStock = currentUnits > 0 && newUnits === 0 ? Math.max(0, product.currentStock - 1) : product.currentStock
          await updateProduct(productId, { ...product, unitsInPacket: newUnits, currentStock: newStock })
          setPendingLooseRevenue((prevMap) => ({ ...prevMap, [productId]: (prevMap[productId] || 0) + Number(item.totalAmount || 0) }))
          setAuditLogs((prevLogs) => [...prevLogs, { ts: new Date().toISOString(), type: "loose-revenue", productId, message: `Billed loose amount +₹${Number(item.totalAmount || 0).toFixed(2)}` }])
        } else {
          const qty = Number(item.quantity || 0)
          const soldPricePerUnit = qty > 0 ? Number(item.totalAmount || 0) / qty : Number(product.sellingPrice || 0)
          const buying = Number(product.buyingPrice || 0)
          await addSale({
            productId: productId,
            productName: product.name,
            quantity: qty,
            salePrice: Math.round(soldPricePerUnit * 100) / 100,
            costPrice: Math.round(buying * 100) / 100,
            saleDate: record.date,
          })
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add billing record")
      toast.error("Failed to add billing record")
    }
  }

  const getBillingRecordsByDate = async (date: string) => {
    try {
      const response = await fetchWithRetry(`/api/billing?date=${date}`)
      if (!response.ok) throw new Error("Failed to fetch billing records")
      return await response.json()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch billing records")
      toast.error("Failed to fetch billing records")
      return []
    }
  }

  const getPendingLooseRevenue = (productId: number) => pendingLooseRevenue[productId] || 0

  return (
    <ProductContext.Provider
      value={{
        products,
        sales,
        billingRecords,
        addProduct,
        updateProduct,
        deleteProduct,
        updateStock,
        addSale,
        getSalesByMonth,
        addBillingRecord,
        getBillingRecordsByDate,
        loading,
        error,
        serviceStatus,
        refresh,
        getProducts,
        getTags,
        getPendingLooseRevenue,
      }}
    >
      {children}
    </ProductContext.Provider>
  )
}

export function useProducts() {
  const context = useContext(ProductContext)
  if (!context) {
    throw new Error("useProducts must be used within a ProductProvider")
  }
  return context
}
