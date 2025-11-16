"use client"

import { useState, useEffect, useRef } from "react"
import { Card } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Input } from "@/components/ui/input"
import { useProducts } from "@/lib/product-context"
import { ChevronDown } from "lucide-react"
import ServiceStatusBanner from "@/components/service-status-banner"
import Image from "next/image"

export default function LooseProductListPage() {
  const { products, getProducts, getPendingLooseRevenue } = useProducts() as any
  const [searchTerm, setSearchTerm] = useState("")
  const [sort, setSort] = useState<string>("id")
  const [activeTag, setActiveTag] = useState<string | null>(null)
  const [serverProducts, setServerProducts] = useState(products)
  const [sortOpen, setSortOpen] = useState<boolean>(false)
  const sortRef = useRef<HTMLDivElement | null>(null)

  const looseProducts = products.filter(
    (p) =>
      p.isLooseProduct &&
      p.looseAmountPerUnit &&
      p.looseAmountPerUnit > 0 &&
      p.name.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  useEffect(() => {
    (async () => {
      try {
        const res = await getProducts({ sort, tag: activeTag || undefined, search: searchTerm || undefined })
        setServerProducts(res.filter((p: any) => p.isLooseProduct))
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
        <h2 className="text-3xl font-bold text-foreground">Loose Product List</h2>
        <p className="text-muted-foreground mt-1">Complete loose inventory details with revenue and profit analysis</p>
      </div>

      <ServiceStatusBanner />

      <Card className="border border-border/40">
        <div className="p-4 border-b border-border/40">
          <div className="flex items-center gap-2">
            <Input
              placeholder="Search loose products..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="max-w-md"
            />
            <div className="relative ml-auto" ref={sortRef}>
              <button
                id="loose-sort-btn"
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
                  aria-labelledby="loose-sort-btn"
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
          <div className="p-8 text-center text-muted-foreground">
            No loose products found. Add loose amount per unit to products to see them here.
          </div>
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <Table>
              <TableHeader className="bg-card/50">
                <TableRow className="border-border/40 hover:bg-transparent">
                  <TableHead className="text-foreground font-semibold">Sr. No</TableHead>
                  <TableHead className="text-foreground font-semibold">Image</TableHead>
                  <TableHead className="text-foreground font-semibold">Product Name</TableHead>
                  <TableHead className="text-right text-foreground font-semibold">Loose Amount/Unit</TableHead>
                  <TableHead className="text-right text-foreground font-semibold">Units in a Packet</TableHead>
                  <TableHead className="text-right text-foreground font-semibold">Packet Price</TableHead>
                  <TableHead className="text-right text-foreground font-semibold">Total Revenue</TableHead>
                  <TableHead className="text-right text-foreground font-semibold">Total Profit</TableHead>
                  <TableHead className="text-foreground font-semibold">Tags</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {serverProducts.map((product: any, index: number) => {
                  const totalRevenue = Number(getPendingLooseRevenue(product.id) || 0)

                  const packetPrice = product.buyingPrice
                  const totalProfit = totalRevenue - packetPrice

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
                      <TableCell className="text-right text-foreground font-semibold">
                        ₹{Number(product.looseAmountPerUnit || 0).toFixed(2)}
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground">
                        {product.unitsInPacket || 0} units
                      </TableCell>
                      <TableCell className="text-right text-orange-400 font-semibold">
                        ₹{Number(packetPrice).toFixed(2)}
                      </TableCell>
                      <TableCell className="text-right text-blue-400 font-semibold">
                        ₹{Number(totalRevenue).toFixed(2)}
                      </TableCell>
                      <TableCell className="text-right text-green-400 font-bold">₹{Number(totalProfit).toFixed(2)}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {Array.isArray(product.tags) && product.tags.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {product.tags.map((t: string) => (
                              <button key={t} className={`px-2 py-0.5 text-xs rounded bg-card border`} onClick={() => setActiveTag(activeTag === t ? null : t)}>{t}</button>
                            ))}
                          </div>
                        ) : (
                          <span>-</span>
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
              </Table>
            </div>
            <div className="md:hidden space-y-3">
              {serverProducts.map((product: any, index: number) => {
                const totalRevenue = Number(getPendingLooseRevenue(product.id) || 0)
                const packetPrice = product.buyingPrice
                const totalProfit = totalRevenue - packetPrice
                return (
                  <Card key={product.id} className="border border-border/40 p-4">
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
                          <p className="text-sm font-semibold text-foreground truncate">{product.name}</p>
                        </div>
                        {Array.isArray(product.tags) && product.tags.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1">
                            {product.tags.map((t: string) => (
                              <button key={t} className={`px-2 py-0.5 text-[10px] rounded bg-card border`} onClick={() => setActiveTag(activeTag === t ? null : t)}>{t}</button>
                            ))}
                          </div>
                        )}
                        <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                          <div className="space-y-1">
                            <p className="text-muted-foreground">Loose/Unit</p>
                            <p className="text-foreground font-semibold">₹{Number(product.looseAmountPerUnit || 0).toFixed(2)}</p>
                          </div>
                          <div className="space-y-1">
                            <p className="text-muted-foreground">Units/Packet</p>
                            <p className="text-foreground">{Number(product.unitsInPacket || 0)} units</p>
                          </div>
                          <div className="space-y-1">
                            <p className="text-muted-foreground">Packet Price</p>
                            <p className="text-orange-400 font-semibold">₹{Number(packetPrice).toFixed(2)}</p>
                          </div>
                          <div className="space-y-1">
                            <p className="text-muted-foreground">Total Revenue</p>
                            <p className="text-blue-400 font-semibold">₹{Number(totalRevenue).toFixed(2)}</p>
                          </div>
                          <div className="space-y-1 col-span-2">
                            <p className="text-muted-foreground">Total Profit</p>
                            <p className="text-green-400 font-bold">₹{Number(totalProfit).toFixed(2)}</p>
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

      {looseProducts.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="border border-border/40 p-4">
            <p className="text-sm text-muted-foreground">Total Loose Products</p>
            <p className="text-2xl font-bold text-foreground mt-1">{looseProducts.length}</p>
          </Card>
          <Card className="border border-border/40 p-4">
            <p className="text-sm text-muted-foreground">Total Loose Stock</p>
            <p className="text-2xl font-bold text-foreground mt-1">
              {looseProducts.reduce((sum, p) => sum + p.currentStock * (p.looseAmountPerUnit || 0), 0).toLocaleString()}{" "}
              units
            </p>
          </Card>
          <Card className="border border-border/40 p-4">
            <p className="text-sm text-muted-foreground">Total Potential Profit</p>
            <p className="text-2xl font-bold text-green-400 mt-1">
              ₹
              {looseProducts
                .reduce((sum, p) => {
                  const totalRevenue = (p.looseAmountPerUnit || 0) * (p.unitsInPacket || 0)
                  const packetPrice = p.buyingPrice
                  return sum + (totalRevenue - packetPrice)
                }, 0)
                .toFixed(2)}
            </p>
          </Card>
        </div>
      )}
    </div>
  )
}
