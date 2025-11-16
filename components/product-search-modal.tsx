"use client"

import { useState, useEffect } from "react"
import { Mic, Camera, Search, ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Card, CardContent } from "@/components/ui/card"
import type { Product } from "@/lib/product-context"

interface ProductSearchModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  products: Product[]
  onSelect: (product: Product) => void
}

function getStockBadge(stock: number) {
  if (stock < 10) return { bg: "bg-red-500", text: "Low Stock", label: "🔴" }
  if (stock < 50) return { bg: "bg-yellow-500", text: "Available", label: "🟡" }
  if (stock >= 100) return { bg: "bg-green-500", text: "In Stock", label: "🟢" }
  return { bg: "bg-blue-500", text: "Available", label: "🔵" }
}

export function ProductSearchModal({ open, onOpenChange, products, onSelect }: ProductSearchModalProps) {
  const [searchTerm, setSearchTerm] = useState("")
  const [filteredProducts, setFilteredProducts] = useState<Product[]>(products)
  const [isListening, setIsListening] = useState(false)
  const [cameraActive, setCameraActive] = useState(false)

  useEffect(() => {
    if (searchTerm.trim() === "") {
      setFilteredProducts(products)
    } else {
      const filtered = products.filter((product) => product.name.toLowerCase().includes(searchTerm.toLowerCase()))
      setFilteredProducts(filtered)
    }
  }, [searchTerm, products])

  const handleVoiceSearch = () => {
    if ("webkitSpeechRecognition" in window || "SpeechRecognition" in window) {
      const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition
      const recognition = new SpeechRecognition()

      recognition.onstart = () => setIsListening(true)
      recognition.onend = () => setIsListening(false)

      recognition.onresult = (event: any) => {
        const transcript = Array.from(event.results)
          .map((result: any) => result[0].transcript)
          .join("")
        setSearchTerm(transcript)
      }

      recognition.start()
    }
  }

  const handleCameraCapture = async () => {
    setCameraActive(true)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } })
      const video = document.createElement("video")
      video.srcObject = stream
      video.play()
      setCameraActive(false)
    } catch (error) {
      console.error("Camera access denied:", error)
      setCameraActive(false)
    }
  }

  const handleProductClick = (product: Product) => {
    onSelect(product)
    onOpenChange(false)
    setSearchTerm("")
  }

  const handleBackClick = () => {
    onOpenChange(false)
    setSearchTerm("")
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[95vw] lg:max-w-[1400px] max-h-[90vh] overflow-y-auto bg-background">
        <DialogHeader className="flex flex-row items-center justify-between">
          <DialogTitle className="text-2xl font-bold text-foreground">Select Product</DialogTitle>
          <Button
            onClick={handleBackClick}
            variant="ghost"
            size="icon"
            className="text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <Card className="border border-border/40 bg-card/50">
            <CardContent className="pt-6">
              <div className="space-y-3">
                <div className="flex gap-2">
                  <div className="flex-1 relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={20} />
                    <Input
                      placeholder="Search products by name..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10 bg-input border-border text-foreground"
                      autoFocus
                    />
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
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={handleCameraCapture}
                    disabled={cameraActive}
                    title="Camera/Barcode scan"
                  >
                    <Camera size={20} />
                  </Button>
                </div>
                {isListening && <p className="text-xs text-primary font-medium">Listening... speak the product name</p>}
                <p className="text-xs text-muted-foreground">
                  {filteredProducts.length} product{filteredProducts.length !== 1 ? "s" : ""} found
                </p>
              </div>
            </CardContent>
          </Card>

          {filteredProducts.length === 0 ? (
            <Card className="border border-border/40">
              <CardContent className="pt-12 pb-12 text-center">
                <p className="text-muted-foreground">No products found matching your search.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 max-h-[65vh] overflow-y-auto">
              {filteredProducts.map((product) => {
                const stockBadge = getStockBadge(product.currentStock)
                return (
                  <Card
                    key={product.id}
                    onClick={() => handleProductClick(product)}
                    className={`border ${product.isLooseProduct ? "border-amber-500/50 bg-amber-500/5" : "border-border/40"} hover:bg-card/60 transition-colors overflow-hidden cursor-pointer`}
                  >
                    <CardContent className="pt-0 pb-4">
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
                            <h3 className="text-lg font-semibold text-foreground line-clamp-2">{product.name}</h3>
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
                                  <span className="text-foreground font-semibold">₹{product.looseAmountPerUnit}</span>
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
                              <span className="text-foreground font-semibold">
                                ₹{Number(product.sellingPrice).toFixed(2)}
                              </span>
                            </div>
                          )}
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Stock:</span>
                            <span className={`font-semibold ${stockBadge.bg} text-white px-2 rounded text-xs`}>
                              {product.currentStock} units
                            </span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
