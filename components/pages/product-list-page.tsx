"use client"

import { useState, useEffect, useRef } from "react"
import { Card } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { ChevronDown } from "lucide-react"
import ServiceStatusBanner from "@/components/service-status-banner"
import { useProducts } from "@/lib/product-context"
import Image from "next/image"

interface Product {
  id: string
  name: string
  image?: string
  buyingPrice: number
  sellingPrice: number
  looseAmountPerUnit?: number | null
  currentStock: number
  isLooseProduct?: boolean
}

function getStatusBadge(stock: number) {
  if (stock < 10) return { variant: "destructive" as const, label: "Low Stock" }
  if (stock < 50) return { variant: "secondary" as const, label: "Available" }
  if (stock >= 100) return { variant: "default" as const, label: "In Stock" }
  return { variant: "outline" as const, label: "Available" }
}

function getStockColor(stock: number) {
  if (stock < 10) return "bg-red-500/10 text-red-500"
  if (stock < 50) return "bg-yellow-500/10 text-yellow-500"
  if (stock >= 100) return "bg-green-500/10 text-green-500"
  return "bg-blue-500/10 text-blue-500"
}

export default function ProductListPage() {
  const { products, getProducts } = useProducts() as { products: Product[]; getProducts: Function }
  const [searchTerm, setSearchTerm] = useState<string>("")
  const [sort, setSort] = useState<string>("id")
  const [activeTag, setActiveTag] = useState<string | null>(null)
  const [serverProducts, setServerProducts] = useState<Product[]>(products)
  const [sortOpen, setSortOpen] = useState<boolean>(false)
  const sortRef = useRef<HTMLDivElement | null>(null)

  const filtered: Product[] = products
    .filter((p) => !p.isLooseProduct)
    .filter((p) => p.name.toLowerCase().includes(searchTerm.toLowerCase()))

  // server-side fetch for sort/tag/search
  useEffect(() => {
    (async () => {
      try {
        const res = await getProducts({ sort, tag: activeTag || undefined, search: searchTerm || undefined })
        setServerProducts((res as any[]).filter((p) => !p.isLooseProduct))
      } catch {}
    })()
  }, [sort, activeTag, searchTerm])

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (sortOpen && sortRef.current && !sortRef.current.contains(e.target as Node)) {
        setSortOpen(false)
      }
    }
    document.addEventListener("mousedown", onDocClick)
    return () => document.removeEventListener("mousedown", onDocClick)
  }, [sortOpen])

  return (
    <div className="p-6 lg:p-8 space-y-6 flex-1">
      <div>
        <h2 className="text-3xl font-bold text-foreground">Product List</h2>
        <p className="text-muted-foreground mt-1">
          Complete inventory details with pricing and profit analysis
        </p>
      </div>

      <ServiceStatusBanner />

      <Card className="border border-border/40">
        <div className="p-4 border-b border-border/40">
          <div className="flex items-center gap-2">
            <Input
              placeholder="Search products..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="max-w-md"
            />
            <div className="relative ml-auto" ref={sortRef}>
              <button
                id="list-sort-btn"
                aria-haspopup="menu"
                aria-expanded={sortOpen}
                onClick={() => setSortOpen((o) => !o)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") setSortOpen(false)
                  if (e.key === "Enter" || e.key === " ") setSortOpen((o) => !o)
                }}
                className="inline-flex items-center gap-1 px-3 py-2 border rounded-md text-sm"
              >
                Sort
                <ChevronDown size={16} />
              </button>
              {sortOpen && (
                <div
                  role="menu"
                  aria-labelledby="list-sort-btn"
                  className="absolute right-0 mt-1 bg-card border border-border rounded-md shadow-md z-20 min-w-40 transition ease-out duration-150 origin-top-right animate-in fade-in zoom-in-95"
                >
                  <button className="w-full text-left px-3 py-2 hover:bg-card/50" role="menuitem" onClick={() => { setSort("alpha"); setSortOpen(false) }}>Alphabetical (A-Z)</button>
                  <button className="w-full text-left px-3 py-2 hover:bg-card/50" role="menuitem" onClick={() => { setSort("alpha_desc"); setSortOpen(false) }}>Reverse Alphabetical (Z-A)</button>
                  <button className="w-full text-left px-3 py-2 hover:bg-card/50" role="menuitem" onClick={() => { setSort("price_desc"); setSortOpen(false) }}>Price High to Low</button>
                  <button className="w-full text-left px-3 py-2 hover:bg-card/50" role="menuitem" onClick={() => { setSort("price_asc"); setSortOpen(false) }}>Price Low to High</button>
                  <button className="w-full text-left px-3 py-2 hover:bg-card/50" role="menuitem" onClick={() => { setSort("tag"); setSortOpen(false) }}>Tag-based</button>
                </div>
              )}
            </div>
          </div>
        </div>

        {serverProducts.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground">No products found.</div>
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <Table>
              <TableHeader className="bg-card/50">
                <TableRow className="border-border/40 hover:bg-transparent">
                  <TableHead className="text-foreground font-semibold">Sr. No</TableHead>
                  <TableHead className="text-foreground font-semibold">Image</TableHead>
                  <TableHead className="text-foreground font-semibold">Product Name</TableHead>
                  <TableHead className="text-foreground font-semibold">Tags</TableHead>
                  <TableHead className="text-right text-foreground font-semibold">Buying Price/Unit</TableHead>
                  <TableHead className="text-right text-foreground font-semibold">Selling Price/Unit</TableHead>
                  <TableHead className="text-right text-foreground font-semibold">Loose Amount/Unit</TableHead>
                  <TableHead className="text-right text-foreground font-semibold">Stock</TableHead>
                  <TableHead className="text-center text-foreground font-semibold">Status</TableHead>
                  <TableHead className="text-right text-foreground font-semibold">Profit/Unit</TableHead>
                  <TableHead className="text-right text-foreground font-semibold">Total Stock Profit</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {serverProducts.map((product, index) => {
                  const buyingPrice = Number(product.buyingPrice) || 0
                  const sellingPrice = Number(product.sellingPrice) || 0
                  const currentStock = Number(product.currentStock) || 0

                  const profitPerUnit: number = sellingPrice - buyingPrice
                  const totalStockProfit: number = profitPerUnit * currentStock

                  const status = getStatusBadge(currentStock)
                  const stockColor = getStockColor(currentStock)

                  return (
                    <TableRow key={product.id} className="border-border/40 hover:bg-card/50">
                      <TableCell className="text-muted-foreground">{index + 1}</TableCell>
                      <TableCell className="text-muted-foreground">
                        <div className="w-10 h-10 rounded border border-border/40 bg-card/50 flex items-center justify-center overflow-hidden">
                          {product.image ? (
                            <Image
                              src={product.image || "/placeholder.svg"}
                              alt={product.name}
                              width={40}
                              height={40}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-xs text-muted-foreground">
                              No Image
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-foreground font-medium">{product.name}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {Array.isArray((product as any).tags) && (product as any).tags.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {(product as any).tags.map((t: string) => (
                              <button key={t} className={`px-2 py-0.5 text-xs rounded bg-card border`} onClick={() => setActiveTag(activeTag === t ? null : t)}>{t}</button>
                            ))}
                          </div>
                        ) : (
                          <span>-</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground">
                        ₹{buyingPrice.toFixed(2)}
                      </TableCell>
                      <TableCell className="text-right text-foreground font-semibold">
                        ₹{sellingPrice.toFixed(2)}
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground">
                        {product.looseAmountPerUnit != null
                          ? product.looseAmountPerUnit.toFixed(2)
                          : "-"}
                      </TableCell>
                      <TableCell className="text-right">
                        <div
                          className={`inline-flex justify-center px-3 py-1 rounded text-sm font-semibold ${stockColor}`}
                        >
                          {currentStock}
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        {currentStock === 0 ? (
                          <button className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold rounded transition-colors">
                            Order Now
                          </button>
                        ) : (
                          <Badge variant={status.variant}>{status.label}</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right text-green-400 font-semibold">
                        ₹{profitPerUnit.toFixed(2)}
                      </TableCell>
                      <TableCell className="text-right text-green-400 font-bold">
                        ₹{totalStockProfit.toFixed(2)}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
              </Table>
            </div>
            <div className="md:hidden space-y-3">
              {serverProducts.map((product, index) => {
                const buyingPrice = Number(product.buyingPrice) || 0
                const sellingPrice = Number(product.sellingPrice) || 0
                const currentStock = Number(product.currentStock) || 0
                const profitPerUnit: number = sellingPrice - buyingPrice
                const totalStockProfit: number = profitPerUnit * currentStock
                const status = getStatusBadge(currentStock)
                const stockColor = getStockColor(currentStock)
                return (
                  <Card key={product.id} className="border border-border/40 p-4 min-h-[120px]">
                    <div className="flex items-start gap-3">
                      <div className="w-12 h-12 rounded border border-border/40 bg-card/50 flex items-center justify-center overflow-hidden shrink-0">
                        {product.image ? (
                          <Image
                            src={product.image || "/placeholder.svg"}
                            alt={product.name}
                            width={48}
                            height={48}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[10px] text-muted-foreground">
                            No Image
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-semibold text-foreground">{product.name}</p>
                          {Array.isArray((product as any).tags) && (product as any).tags.length > 0 && (
                            <div className="mt-1 flex flex-wrap gap-1">
                              {(product as any).tags.map((t: string) => (
                                <button key={t} className={`px-2 py-0.5 text-[10px] rounded bg-card border`} onClick={() => setActiveTag(activeTag === t ? null : t)}>{t}</button>
                              ))}
                            </div>
                          )}
                          {currentStock === 0 ? (
                            <button className="px-2 py-1 bg-red-600 text-white text-xs font-semibold rounded">
                              Order Now
                            </button>
                          ) : (
                            <Badge variant={status.variant} className="shrink-0">{status.label}</Badge>
                          )}
                        </div>
                        <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                          <div className="space-y-1">
                            <p className="text-muted-foreground">Buying/Unit</p>
                            <p className="text-foreground font-medium">₹{buyingPrice.toFixed(2)}</p>
                          </div>
                          <div className="space-y-1">
                            <p className="text-muted-foreground">Selling/Unit</p>
                            <p className="text-foreground font-semibold">₹{sellingPrice.toFixed(2)}</p>
                          </div>
                          <div className="space-y-1">
                            <p className="text-muted-foreground">Loose/Unit</p>
                            <p className="text-foreground">{product.looseAmountPerUnit != null ? product.looseAmountPerUnit.toFixed(2) : '-'}</p>
                          </div>
                          <div className="space-y-1">
                            <p className="text-muted-foreground">Stock</p>
                            <span className={`inline-flex justify-center px-2 py-0.5 rounded text-xs font-semibold ${stockColor}`}>{currentStock}</span>
                          </div>
                          <div className="space-y-1 col-span-2">
                            <p className="text-muted-foreground">Profit/Unit</p>
                            <p className="text-green-400 font-semibold">₹{profitPerUnit.toFixed(2)}</p>
                          </div>
                          <div className="space-y-1 col-span-2">
                            <p className="text-muted-foreground">Total Stock Profit</p>
                            <p className="text-green-400 font-bold">₹{totalStockProfit.toFixed(2)}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </Card>
                )
              })}
            </div>
          </>
        )}
      </Card>

      {filtered.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="border border-border/40 p-4">
            <p className="text-sm text-muted-foreground">Total Products</p>
            <p className="text-2xl font-bold text-foreground mt-1">{filtered.length}</p>
          </Card>
          <Card className="border border-border/40 p-4">
            <p className="text-sm text-muted-foreground">Total Stock Value</p>
            <p className="text-2xl font-bold text-foreground mt-1">
              ₹
              {filtered
                .reduce(
                  (sum, p) => sum + Number(p.buyingPrice) * Number(p.currentStock),
                  0
                )
                .toFixed(2)}
            </p>
          </Card>
          <Card className="border border-border/40 p-4">
            <p className="text-sm text-muted-foreground">Total Potential Profit</p>
            <p className="text-2xl font-bold text-green-400 mt-1">
              ₹
              {filtered
                .reduce(
                  (sum, p) =>
                    sum +
                    (Number(p.sellingPrice) - Number(p.buyingPrice)) *
                      Number(p.currentStock),
                  0
                )
                .toFixed(2)}
            </p>
          </Card>
        </div>
      )}
    </div>
  )
}
