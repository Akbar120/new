"use client"

import type React from "react"

import { useState, useRef, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useProducts } from "@/lib/product-context"
import { Mic, X } from "lucide-react"

export default function SalesPage() {
  const { products, addSale } = useProducts()
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedProductId, setSelectedProductId] = useState<string>("")
  const [quantity, setQuantity] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState("")
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const recognitionRef = useRef<any>(null)

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || (window as any).webkitSpeechRecognition
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition()
      recognitionRef.current.continuous = false
      recognitionRef.current.interimResults = false

      recognitionRef.current.onresult = (event: any) => {
        const transcript = Array.from(event.results)
          .map((result: any) => result[0].transcript)
          .join("")
        setSearchQuery(transcript.toLowerCase())
        setShowSuggestions(true)
      }

      recognitionRef.current.onerror = (event: any) => {
        console.error("[v0] Voice recognition error:", event.error)
      }

      recognitionRef.current.onend = () => {
        setIsListening(false)
      }
    }
  }, [])

  const handleVoiceSearch = () => {
    if (!recognitionRef.current) {
      setMessage("Voice search not supported in your browser")
      return
    }

    if (isListening) {
      recognitionRef.current.stop()
      setIsListening(false)
    } else {
      recognitionRef.current.start()
      setIsListening(true)
    }
  }

  const filteredProducts = products.filter((p) => p.name.toLowerCase().includes(searchQuery.toLowerCase()))

  const product = products.find((p) => p.id.toString() === selectedProductId)
  const total = product ? Number.parseInt(quantity || "0") * product.sellingPrice : 0

  const handleSelectProduct = (productId: number) => {
    setSelectedProductId(productId.toString())
    setSearchQuery(products.find((p) => p.id === productId)?.name || "")
    setShowSuggestions(false)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!selectedProductId || !quantity) {
      setMessage("Please select a product and quantity")
      return
    }

    if (!product) {
      setMessage("Product not found")
      return
    }

    const qty = Number.parseInt(quantity)
    if (qty > product.currentStock) {
      setMessage(`Only ${product.currentStock} items available in stock`)
      return
    }

    try {
      setSubmitting(true)
      setMessage("")

      addSale({
        productId: product.id,
        productName: product.name,
        quantity: qty,
        salePrice: product.sellingPrice,
        costPrice: product.buyingPrice,
        saleDate: new Date().toISOString(),
      })

      setMessage("Sale recorded successfully!")
      setSelectedProductId("")
      setSearchQuery("")
      setQuantity("")

      setTimeout(() => setMessage(""), 3000)
    } catch (error) {
      console.error("Failed to record sale:", error)
      setMessage("Failed to record sale. Please try again.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="p-6 lg:p-8 space-y-6 max-w-2xl">
      <div className="text-center lg:text-left">
        <h1 className="text-3xl font-bold text-foreground">Record Sale</h1>
        <p className="text-muted-foreground mt-2">Record a new sale transaction</p>
      </div>

      <Card className="border border-border bg-card">
        <CardContent className="pt-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="relative">
              <Label className="text-foreground">Search Product</Label>
              <div className="flex gap-2 mt-2">
                <div className="flex-1 relative">
                  <Input
                    type="text"
                    placeholder="Search by product name..."
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value)
                      setShowSuggestions(true)
                    }}
                    onFocus={() => setShowSuggestions(true)}
                    className="bg-input border-border text-foreground"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery("")
                        setSelectedProductId("")
                        setShowSuggestions(false)
                      }}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <Button
                  type="button"
                  onClick={handleVoiceSearch}
                  className={`${isListening ? "bg-red-500 hover:bg-red-600" : "bg-blue-500 hover:bg-blue-600"} text-white`}
                >
                  <Mic className="w-4 h-4" />
                </Button>
              </div>

              {/* Product suggestions dropdown */}
              {showSuggestions && filteredProducts.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-card border border-border rounded-lg shadow-lg z-50 max-h-64 overflow-y-auto">
                  {filteredProducts.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleSelectProduct(p.id)}
                      className="w-full text-left px-4 py-3 hover:bg-accent border-b border-border last:border-b-0 transition-colors flex items-center gap-3"
                    >
                      <div className="w-12 h-12 bg-muted rounded-md flex items-center justify-center flex-shrink-0 overflow-hidden">
                        {p.image ? (
                          <img
                            src={p.image || "/placeholder.svg"}
                            alt={p.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-xs text-muted-foreground">No Image</span>
                        )}
                      </div>
                      <div className="flex-1">
                        <div className="font-medium text-foreground">{p.name}</div>
                        <div className="text-sm text-muted-foreground">
                          Stock: {p.currentStock} | Price: ₹{p.sellingPrice}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {showSuggestions && searchQuery && filteredProducts.length === 0 && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-card border border-border rounded-lg shadow-lg z-50 p-4 text-center text-muted-foreground">
                  No products found
                </div>
              )}
            </div>

            {product && (
              <div className="p-4 rounded-lg bg-blue-500/10 border border-blue-500/30">
                <p className="text-sm text-muted-foreground">Available Stock: {product.currentStock}</p>
                <p className="text-lg font-semibold text-foreground">Unit Price: ₹{product.sellingPrice}</p>
              </div>
            )}

            <div>
              <Label className="text-foreground">Quantity</Label>
              <Input
                type="number"
                placeholder="0"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="mt-2 bg-input border-border text-foreground"
                max={product?.currentStock}
                required
              />
            </div>

            {total > 0 && (
              <div className="p-4 rounded-lg bg-green-500/10 border border-green-500/30">
                <div className="flex justify-between items-center">
                  <span className="text-foreground font-medium">Total Amount:</span>
                  <span className="text-2xl font-bold text-green-500">₹{total.toLocaleString()}</span>
                </div>
              </div>
            )}

            {message && (
              <div
                className={`p-3 rounded-lg ${message.includes("success") ? "bg-green-500/10 text-green-600 border border-green-500/30" : "bg-red-500/10 text-red-600 border border-red-500/30"}`}
              >
                {message}
              </div>
            )}

            <Button
              type="submit"
              disabled={submitting}
              className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
            >
              {submitting ? "Recording..." : "Record Sale"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
