"use client"

import type React from "react"

import { useState, useRef, useEffect } from "react"
import { Mic, Camera, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { Product } from "@/lib/product-context"

interface ProductSearchProps {
  products: Product[]
  onSelect: (product: Product) => void
}

export function ProductSearch({ products, onSelect }: ProductSearchProps) {
  const [searchTerm, setSearchTerm] = useState("")
  const [isListening, setIsListening] = useState(false)
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([])
  const [showResults, setShowResults] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [isCameraOpen, setIsCameraOpen] = useState(false)
  const streamRef = useRef<MediaStream | null>(null)



  const filterProducts = (term: string) => {
    const lowercaseTerm = term.toLowerCase()
    const results = products.filter((p) => p.name.toLowerCase().includes(lowercaseTerm))
    setFilteredProducts(results)
    setShowResults(true)
  }

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setSearchTerm(value)
    filterProducts(value)
  }

  const handleSearchFocus = () => {
    setShowResults(true)
    if (searchTerm === "") {
      setFilteredProducts(products)
    }
  }

  const handleVoiceSearch = () => {
    if (recognitionRef.current) {
      if (isListening) {
        recognitionRef.current.stop()
        setIsListening(false)
      } else {
        recognitionRef.current.start()
        setIsListening(true)
      }
    }
  }

  const handleOpenCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        setIsCameraOpen(true)
      }
    } catch (error) {
      console.error("Camera access denied:", error)
      alert("Unable to access camera. Please check permissions.")
    }
  }

  const handleCapturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const context = canvasRef.current.getContext("2d")
      if (context) {
        context.drawImage(videoRef.current, 0, 0)
        handleCloseCamera()
      }
    }
  }

  const handleCloseCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop())
    }
    setIsCameraOpen(false)
  }

  const handleSelectProduct = (product: Product) => {
    onSelect(product)
    setSearchTerm("")
    setShowResults(false)
    setFilteredProducts([])
  }

  const clearSearch = () => {
    setSearchTerm("")
    setShowResults(false)
    setFilteredProducts([])
  }

  return (
    <div className="space-y-2">
      <Label htmlFor="product-search">Product</Label>

      <div className="flex gap-2">
        <div className="relative flex-1">
          <Input
            id="product-search"
            type="text"
            value={searchTerm}
            onChange={handleSearchChange}
            onFocus={handleSearchFocus}
            placeholder="Search products or use voice..."
            className="pr-8"
          />
          {searchTerm && (
            <button
              onClick={clearSearch}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <Button
          type="button"
          onClick={handleVoiceSearch}
          variant={isListening ? "default" : "outline"}
          size="icon"
          className={isListening ? "bg-red-500 hover:bg-red-600" : ""}
          title="Voice search"
        >
          <Mic className={`h-4 w-4 ${isListening ? "animate-pulse" : ""}`} />
        </Button>

        <Button
          type="button"
          onClick={isCameraOpen ? handleCloseCamera : handleOpenCamera}
          variant={isCameraOpen ? "default" : "outline"}
          size="icon"
          title="Camera scanner"
        >
          <Camera className="h-4 w-4" />
        </Button>
      </div>

      {isCameraOpen && (
        <div className="space-y-2 border rounded-lg p-3 bg-gray-100">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            className="w-full rounded-lg bg-black"
            style={{ maxHeight: "300px", objectFit: "cover" }}
          />
          <canvas ref={canvasRef} className="hidden" width={640} height={480} />
          <div className="flex gap-2">
            <Button onClick={handleCapturePhoto} className="flex-1 bg-blue-500 hover:bg-blue-600">
              Capture
            </Button>
            <Button onClick={handleCloseCamera} variant="outline" className="flex-1 bg-transparent">
              Close
            </Button>
          </div>
        </div>
      )}

      {showResults && filteredProducts.length > 0 && (
        <div className="border rounded-lg bg-slate-900 shadow-lg max-h-48 overflow-y-auto z-50 absolute w-80">
          {filteredProducts.map((product) => (
            <button
              key={product.id}
              onClick={() => handleSelectProduct(product)}
              className="w-full text-left px-4 py-2 hover:bg-slate-800 border-b border-slate-700 last:border-b-0 flex justify-between items-center transition-colors"
            >
              <div>
                <p className="font-medium text-white">{product.name}</p>
                <p className="text-sm text-gray-300">
                  {product.isLooseProduct ? "🔹 Loose Product" : "📦 Regular Product"}
                </p>
              </div>
              <span className="text-xs bg-slate-700 text-white px-2 py-1 rounded">₹{product.sellingPrice}</span>
            </button>
          ))}
        </div>
      )}

      {showResults && filteredProducts.length === 0 && searchTerm && (
        <p className="text-sm text-gray-500 italic">No products found</p>
      )}
    </div>
  )
}
