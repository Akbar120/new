"use client"

import { useState, useEffect, useRef } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Search, Camera, Mic, ChevronDown } from "lucide-react"
import { useProducts } from "@/lib/product-context"
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip"
import BillingDialog from "@/components/dashboard/billing-dialog"

function getStockBadge(stock: number) {
  if (stock < 10) return { bg: "bg-red-500", text: "Low Stock", label: "🔴" }
  if (stock < 50) return { bg: "bg-yellow-500", text: "Available", label: "🟡" }
  if (stock >= 100) return { bg: "bg-green-500", text: "In Stock", label: "🟢" }
  return { bg: "bg-blue-500", text: "Available", label: "🔵" }
}

export default function ProductCatalogPage() {
  const { products, getProducts, getTags } = useProducts()
  const [filteredProducts, setFilteredProducts] = useState(products)
  const [searchTerm, setSearchTerm] = useState("")
  const [isListening, setIsListening] = useState(false)
  const recognitionRef = useRef<any>(null)
  const [sort, setSort] = useState<string>("id")
  const [sortOpen, setSortOpen] = useState<boolean>(false)
  const sortRef = useRef<HTMLDivElement | null>(null)
  const [activeTag, setActiveTag] = useState<string | null>(null)
  const [tags, setTags] = useState<{ name: string; count: number }[]>([])

  useEffect(() => {
    initializeSpeechRecognition()
  }, [])

  useEffect(() => {
    const filtered = products.filter((p) => p.name.toLowerCase().includes(searchTerm.toLowerCase()))
    setFilteredProducts(filtered)
  }, [searchTerm, products])

  useEffect(() => {
    (async () => {
      try {
        const res = await getProducts({ sort, tag: activeTag || undefined })
        setFilteredProducts(res)
      } catch {}
    })()
  }, [sort, activeTag])

  useEffect(() => {
    (async () => {
      try {
        const cloud = await getTags()
        setTags(cloud)
      } catch {}
    })()
  }, [])

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (sortOpen && sortRef.current && !sortRef.current.contains(e.target as Node)) {
        setSortOpen(false)
      }
    }
    document.addEventListener("mousedown", onDocClick)
    return () => document.removeEventListener("mousedown", onDocClick)
  }, [sortOpen])

  const initializeSpeechRecognition = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition()
      recognitionRef.current.onresult = (event: any) => {
        const transcript = Array.from(event.results)
          .map((result: any) => result[0].transcript)
          .join("")
        setSearchTerm(transcript)
        setIsListening(false)
      }
      recognitionRef.current.onerror = () => setIsListening(false)
    }
  }

  const handleVoiceSearch = () => {
    if (!recognitionRef.current) return
    setIsListening(true)
    recognitionRef.current.start()
  }

  const handleCameraSearch = () => {
    alert("Camera scanning feature - integrate with barcode scanner library")
  }

  function computeTagBadges(tags: string[]) {
    const used = new Set<string>()
    const colors = ["bg-blue-500 text-white", "bg-green-500 text-white", "bg-amber-500 text-white", "bg-purple-500 text-white", "bg-teal-500 text-white"]
    let i = 0
    return tags.slice(0, 5).map((name) => {
      const first = name[0]?.toUpperCase() || "?"
      let label = first
      if (used.has(first)) {
        const second = name[1]?.toUpperCase() || first
        label = `${first}${second}`
      }
      used.add(first)
      const color = colors[i++ % colors.length]
      return { key: name, label, color }
    })
  }

  return (
    <div className="p-6 lg:p-8 space-y-6 flex-1">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-3xl font-bold text-foreground">Product Catalog</h2>
          <p className="text-muted-foreground mt-1">Browse all products in your inventory</p>
        </div>
        <div className="ml-auto flex-shrink-0">
          <BillingDialog />
        </div>
      </div>

      <Card className="border border-border/40 bg-card/50">
        <CardContent className="pt-6">
          <div className="space-y-3">
            <div className="flex gap-2 items-center">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={20} />
                <Input
                  placeholder="Search products by name..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 bg-input border-border text-foreground"
                />
              </div>
              <div className="relative" ref={sortRef}>
                <button
                  id="catalog-sort-btn"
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
                    aria-labelledby="catalog-sort-btn"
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
              <Button
                variant="outline"
                size="icon"
                onClick={handleVoiceSearch}
                disabled={isListening}
                title="Voice search"
              >
                <Mic size={20} className={isListening ? "text-primary" : ""} />
              </Button>
              <Button variant="outline" size="icon" onClick={handleCameraSearch} title="Camera/Barcode scan">
                <Camera size={20} />
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              {filteredProducts.length} product{filteredProducts.length !== 1 ? "s" : ""} found
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center justify-between">
        <div className="flex flex-wrap gap-2">
          {tags.map((t) => (
            <button key={t.name} className={`px-2 py-1 text-xs rounded ${activeTag === t.name ? 'bg-primary text-primary-foreground' : 'bg-card border'}`} onClick={() => setActiveTag(activeTag === t.name ? null : t.name)}>
              {t.name} <span className="opacity-70">({t.count})</span>
            </button>
          ))}
        </div>
        <div className="text-xs text-muted-foreground">Tag cloud</div>
      </div>

      {filteredProducts.length === 0 ? (
        <Card className="border border-border/40">
          <CardContent className="pt-12 pb-12 text-center">
            <p className="text-muted-foreground">No products found matching your search.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredProducts.map((product) => {
            const stockBadge = getStockBadge(product.currentStock)
            return (
              <Card
                key={product.id}
                className={`relative border ${product.isLooseProduct ? "border-amber-500/50 bg-amber-500/5" : "border-border/40"} hover:bg-card/60 transition-colors overflow-hidden min-h-[280px] min-w-0`}
              >
                <CardContent className="pt-0 pb-4">
                  {product.tags && product.tags.length > 0 && (
                    <div className="absolute left-2 top-2 flex gap-1 z-10">
                      {computeTagBadges(product.tags).map(({ key, label, color }) => (
                        <Tooltip key={key}>
                          <TooltipTrigger asChild>
                            <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-[11px] font-bold ${color}`}>{label}</span>
                          </TooltipTrigger>
                          <TooltipContent className="rounded bg-foreground text-background border border-border shadow-md px-2 py-1 text-xs">
                            {key}
                          </TooltipContent>
                        </Tooltip>
                      ))}
                    </div>
                  )}
                  {product.image ? (
                    <div className="w-full h-40 bg-card/50 overflow-hidden">
                      <img
                        src={product.image || "/placeholder.svg"}
                        alt={product.name}
                        className="w-full h-full object-cover hover:scale-105 transition-transform"
                      />
                    </div>
                  ) : (
                    <div className="w-full h-40 bg-gradient-to-br from-card to-card/50 flex items-center justify-center text-muted-foreground">
                      <span>No Image</span>
                    </div>
                  )}
                    <div className="space-y-3 p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                        <h3 className="text-lg font-semibold text-foreground">{product.name}</h3>
                        {product.isLooseProduct && (
                          <span className="inline-block mt-1 px-2 py-0.5 bg-amber-500 text-white text-xs font-semibold rounded">
                            Loose
                          </span>
                        )}
                      </div>
                      <div className={`${stockBadge.bg} text-white px-2 py-1 rounded text-xs font-semibold`}>
                        {stockBadge.label}
                      </div>
                    </div>

                    <div className="space-y-2 border-t border-border pt-3">
                      {product.isLooseProduct ? (
                        <>
                          {product.looseAmountPerUnit && (
                            <div className="flex justify-between text-sm">
                              <span className="text-muted-foreground">Loose Amount/Unit:</span>
                              <span className="text-foreground font-semibold">{product.looseAmountPerUnit}</span>
                            </div>
                          )}
                          {product.unitsInPacket && (
                            <div className="flex justify-between text-sm">
                              <span className="text-muted-foreground">Units in Packet:</span>
                              <span className="text-foreground font-semibold">{product.unitsInPacket}</span>
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Selling Price/Unit:</span>
                          <span className="text-foreground font-semibold">₹{Number(product.sellingPrice).toFixed(2)}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Stock:</span>
                        <span className={`font-semibold ${stockBadge.bg} text-white px-2 rounded text-xs`}>
                          {product.currentStock} units
                        </span>
                      </div>
                    </div>

                    {product.currentStock === 0 ? (
                      <Button className="w-full mt-2" size="sm" variant="destructive">
                        Order Now
                      </Button>
                    ) : (
                      <Button className="w-full mt-2" size="sm">
                        View Details
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
