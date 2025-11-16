"use client"

import type React from "react"

import { useState, useRef, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Plus, Edit2, Trash2, Check, Upload, X, Search, Loader2 } from "lucide-react"
import { useProducts, type Product } from "@/lib/product-context"
import { ChevronDown } from "lucide-react"
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip"
import ServiceStatusBanner from "@/components/service-status-banner"
import { uploadToCloudinary } from "@/lib/cloudinary"
import { toast } from "sonner"

export default function ManageProductPage() {
  const { products, addProduct, updateProduct, deleteProduct, getProducts, getTags } = useProducts() as any
  const [filteredProducts, setFilteredProducts] = useState<Product[]>(products)
  const [serverProducts, setServerProducts] = useState<Product[]>(products)
  const [openDialog, setOpenDialog] = useState(false)
  const [openLooseDialog, setOpenLooseDialog] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [sort, setSort] = useState<string>(() => localStorage.getItem("sort_manage_products") || "id")
  const [sortOpen, setSortOpen] = useState<boolean>(false)
  const sortRef = useRef<HTMLDivElement | null>(null)

  const [formData, setFormData] = useState({
    name: "",
    buyingPrice: "",
    sellingPrice: "",
    currentStock: "",
    description: "",
    looseAmountPerUnit: "",
    unitsInPacket: "",
  })
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [existingImage, setExistingImage] = useState<string | null>(null)
  const [existingPublicId, setExistingPublicId] = useState<string | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [uploadingImage, setUploadingImage] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [tagsInput, setTagsInput] = useState<string>("")
  const [allTags, setAllTags] = useState<{ name: string; count: number }[]>([])
  const [showTagSuggest, setShowTagSuggest] = useState<boolean>(false)

  useEffect(() => {
    const filtered = products.filter(
      (p) =>
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.description?.toLowerCase().includes(searchQuery.toLowerCase()),
    )
    setFilteredProducts(filtered)
  }, [searchQuery, products])

  useEffect(() => { localStorage.setItem("sort_manage_products", sort) }, [sort])

  useEffect(() => {
    let mounted = true
    ;(async () => {
      try {
        const res = await getProducts({ sort, search: searchQuery || undefined })
        if (mounted) setServerProducts(res)
      } catch {}
    })()
    return () => { mounted = false }
  }, [sort, searchQuery])

  useEffect(() => {
    (async () => { try { const cloud = await getTags(); setAllTags(cloud) } catch {} })()
  }, [])

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => { if (sortOpen && sortRef.current && !sortRef.current.contains(e.target as Node)) setSortOpen(false) }
    document.addEventListener("mousedown", onDocClick)
    return () => document.removeEventListener("mousedown", onDocClick)
  }, [sortOpen])

  function computeTagBadges(tags: string[]) {
    const used = new Set<string>()
    const colors = [
      "bg-blue-500 text-white",
      "bg-green-500 text-white",
      "bg-amber-500 text-white",
      "bg-purple-500 text-white",
      "bg-teal-500 text-white",
    ]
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

  // Helper function to extract public ID from Cloudinary URL
  const extractPublicId = (url: string): string | null => {
    try {
      const match = url.match(/\/v\d+\/(.+)\.(jpg|jpeg|png|gif|webp)$/i)
      return match ? match[1] : null
    } catch {
      return null
    }
  }

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file')
      return
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image size should be less than 5MB')
      return
    }

    // Store the file for later upload
    setSelectedFile(file)

    // Create preview
    const reader = new FileReader()
    reader.onloadend = () => {
      setImagePreview(reader.result as string)
    }
    reader.readAsDataURL(file)
  }

  const handleRemoveImage = () => {
    setSelectedFile(null)
    setExistingImage(null)
    setExistingPublicId(null)
    setImagePreview(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      setUploadingImage(true)
      
      let imageUrl = existingImage
      let publicId = existingPublicId

      // Upload new image to Cloudinary only if a new file was selected
      if (selectedFile) {
        toast.info('Uploading image...')
        imageUrl = await uploadToCloudinary(selectedFile)
        publicId = extractPublicId(imageUrl)
        toast.success('Image uploaded successfully')
      }

      const isLooseProduct = openLooseDialog

      const productData = {
        name: formData.name,
        buyingPrice: Number.parseFloat(formData.buyingPrice),
        sellingPrice: isLooseProduct
          ? Number.parseFloat(formData.buyingPrice)
          : Number.parseFloat(formData.sellingPrice),
        currentStock: isLooseProduct ? 1 : Number.parseInt(formData.currentStock),
        description: formData.description,
        image: imageUrl,
        cloudinaryPublicId: publicId,
        looseAmountPerUnit: formData.looseAmountPerUnit ? Number.parseInt(formData.looseAmountPerUnit) : undefined,
        isLooseProduct: isLooseProduct,
        unitsInPacket: formData.unitsInPacket ? Number.parseInt(formData.unitsInPacket) : undefined,
        tags: tagsInput.split(',').map((t) => t.trim()).filter(Boolean),
      }

      if (editingId) {
        await updateProduct(editingId, productData)
      } else {
        await addProduct(productData)
      }

      // Reset form
      setFormData({
        name: "",
        buyingPrice: "",
        sellingPrice: "",
        currentStock: "",
        description: "",
        looseAmountPerUnit: "",
        unitsInPacket: "",
      })
      setSelectedFile(null)
      setExistingImage(null)
      setExistingPublicId(null)
      setImagePreview(null)
      setTagsInput("")
      setEditingId(null)

      if (isLooseProduct) {
        setOpenLooseDialog(false)
      } else {
        setOpenDialog(false)
      }
    } catch (error) {
      console.error("Failed to save product:", error)
      toast.error("Failed to save product. Please try again.")
    } finally {
      setUploadingImage(false)
    }
  }

  const handleEdit = (product: Product) => {
    setFormData({
      name: product.name,
      buyingPrice: product.buyingPrice.toString(),
      sellingPrice: product.sellingPrice.toString(),
      currentStock: product.currentStock.toString(),
      description: product.description || "",
      looseAmountPerUnit: product.looseAmountPerUnit?.toString() || "",
      unitsInPacket: product.unitsInPacket?.toString() || "",
    })
    setExistingImage(product.image || null)
    setExistingPublicId(product.cloudinaryPublicId || null)
    setImagePreview(product.image || null)
    setSelectedFile(null)
    setTagsInput(product.tags?.join(', ') || "")
    setEditingId(product.id)
    if (product.isLooseProduct) {
      setOpenLooseDialog(true)
    } else {
      setOpenDialog(true)
    }
  }

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this product?")) {
      deleteProduct(id)
    }
  }

  const handleCloseDialog = () => {
    setFormData({
      name: "",
      buyingPrice: "",
      sellingPrice: "",
      currentStock: "",
      description: "",
      looseAmountPerUnit: "",
      unitsInPacket: "",
    })
    setSelectedFile(null)
    setExistingImage(null)
    setExistingPublicId(null)
    setImagePreview(null)
    setTagsInput("")
    setEditingId(null)
    setOpenDialog(false)
  }

  const handleCloseLooseDialog = () => {
    setFormData({
      name: "",
      buyingPrice: "",
      sellingPrice: "",
      currentStock: "",
      description: "",
      looseAmountPerUnit: "",
      unitsInPacket: "",
    })
    setSelectedFile(null)
    setExistingImage(null)
    setExistingPublicId(null)
    setImagePreview(null)
    setTagsInput("")
    setEditingId(null)
    setOpenLooseDialog(false)
  }

  // Image upload component
  const ImageUploadSection = () => (
    <div>
      <Label>Product Image</Label>
      <div className="space-y-3">
        {imagePreview ? (
          <div className="relative w-full h-48 bg-card/50 rounded-lg overflow-hidden border border-border">
            <img
              src={imagePreview}
              alt="Preview"
              className="w-full h-full object-cover"
            />
            <button
              type="button"
              onClick={handleRemoveImage}
              className="absolute top-2 right-2 p-1.5 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors shadow-lg"
            >
              <X size={16} />
            </button>
            {selectedFile && (
              <div className="absolute bottom-2 left-2 bg-blue-500 text-white text-xs px-2 py-1 rounded">
                New image selected • Will upload on save
              </div>
            )}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full h-48 border-2 border-dashed border-border rounded-lg hover:border-primary hover:bg-primary/5 transition-colors flex flex-col items-center justify-center gap-3 text-muted-foreground hover:text-foreground"
          >
            <Upload size={32} />
            <div className="text-center">
              <span className="text-sm font-medium">Click to select image</span>
              <p className="text-xs text-muted-foreground/70 mt-1">PNG, JPG up to 5MB</p>
              <p className="text-xs text-blue-500 mt-1">Image will upload when you submit</p>
            </div>
          </button>
        )}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleImageSelect}
          className="hidden"
        />
      </div>
    </div>
  )

  return (
    <div className="p-6 lg:p-8 space-y-6 flex-1">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-foreground">Manage Products</h2>
          <p className="text-muted-foreground mt-1">Add, edit, or remove products from your inventory</p>
        </div>
        <div className="flex flex-col gap-4 sm:flex-row sm:gap-2">
          <Dialog
            open={openDialog}
            onOpenChange={(open) => {
              if (!open) handleCloseDialog()
              else setOpenDialog(open)
            }}
          >
            <DialogTrigger asChild>
              <Button className="gap-2 min-h-12 px-4 py-3">
                <Plus size={18} />
                Add Product
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md max-h-[85vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{editingId ? "Edit Product" : "Add New Product"}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <ImageUploadSection />
                
                <div>
                  <Label htmlFor="name">Product Name</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Enter product name"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="buyingPrice">Buying Price/Unit</Label>
                    <Input
                      id="buyingPrice"
                      type="number"
                      step="0.01"
                      value={formData.buyingPrice}
                      onChange={(e) => setFormData({ ...formData, buyingPrice: e.target.value })}
                      placeholder="₹"
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="sellingPrice">Selling Price/Unit</Label>
                    <Input
                      id="sellingPrice"
                      type="number"
                      step="0.01"
                      value={formData.sellingPrice}
                      onChange={(e) => setFormData({ ...formData, sellingPrice: e.target.value })}
                      placeholder="₹"
                      required
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="stock">Stock Quantity</Label>
                  <Input
                    id="stock"
                    type="number"
                    value={formData.currentStock}
                    onChange={(e) => setFormData({ ...formData, currentStock: e.target.value })}
                    placeholder="0"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="looseAmount">Loose Amount/Unit (Optional)</Label>
                  <Input
                    id="looseAmount"
                    type="number"
                    value={formData.looseAmountPerUnit}
                    onChange={(e) => setFormData({ ...formData, looseAmountPerUnit: e.target.value })}
                    placeholder="Enter loose quantity per unit"
                  />
                </div>
                <div>
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Product description (optional)"
                  />
                </div>
                <div className="relative">
                  <Label htmlFor="tags">Tags (comma-separated)</Label>
                  <Input
                    id="tags"
                    value={tagsInput}
                    onFocus={() => setShowTagSuggest(true)}
                    onBlur={() => setTimeout(() => setShowTagSuggest(false), 150)}
                    onChange={(e) => setTagsInput(e.target.value)}
                    placeholder="e.g., Dairy,Organic,Imported"
                  />
                  {showTagSuggest && allTags.length > 0 && (
                    <div className="absolute z-20 mt-1 bg-card border border-border rounded-md shadow-md w-full max-h-40 overflow-auto">
                      {allTags.filter((t:any) => t.name.toLowerCase().includes(tagsInput.toLowerCase())).map((t:any) => (
                        <button key={t.name} className="w-full text-left px-3 py-2 text-sm hover:bg-primary/10 transition-colors" onMouseDown={(e) => { e.preventDefault(); const parts = tagsInput.split(',').map((s:string)=>s.trim()).filter(Boolean); if (!parts.includes(t.name)) parts.push(t.name); setTagsInput(parts.join(', ')) }}>
                          {t.name} <span className="opacity-60">({t.count})</span>
                        </button>
                      ))}
                      {allTags.filter((t:any) => t.name.toLowerCase().includes(tagsInput.toLowerCase())).length === 0 && (
                        <div className="px-3 py-2 text-xs text-muted-foreground">Press Enter to add "{tagsInput}"</div>
                      )}
                    </div>
                  )}
                </div>
                <Button type="submit" className="w-full gap-2" disabled={uploadingImage}>
                  {uploadingImage ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      Saving Product...
                    </>
                  ) : (
                    <>
                      <Check size={18} />
                      {editingId ? "Update Product" : "Add Product"}
                    </>
                  )}
                </Button>
              </form>
            </DialogContent>
          </Dialog>

          <Dialog
            open={openLooseDialog}
            onOpenChange={(open) => {
              if (!open) handleCloseLooseDialog()
              else setOpenLooseDialog(open)
            }}
          >
            <DialogTrigger asChild>
              <Button variant="outline" className="gap-2 bg-transparent min-h-12 px-4 py-3">
                <Plus size={18} />
                Add Loose Product
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md max-h-[85vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{editingId ? "Edit Loose Product" : "Add Loose Product"}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <ImageUploadSection />
                
                <div>
                  <Label htmlFor="name-loose">Product Name</Label>
                  <Input
                    id="name-loose"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Enter product name"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="loose-buyingPrice">Packet Price</Label>
                  <Input
                    id="loose-buyingPrice"
                    type="number"
                    step="0.01"
                    value={formData.buyingPrice}
                    onChange={(e) => setFormData({ ...formData, buyingPrice: e.target.value })}
                    placeholder="₹"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="loose-looseAmount">Loose Amount/Unit</Label>
                  <Input
                    id="loose-looseAmount"
                    type="number"
                    value={formData.looseAmountPerUnit}
                    onChange={(e) => setFormData({ ...formData, looseAmountPerUnit: e.target.value })}
                    placeholder="Enter loose quantity per unit"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="loose-unitsInPacket">Units in Packet</Label>
                  <Input
                    id="loose-unitsInPacket"
                    type="number"
                    value={formData.unitsInPacket}
                    onChange={(e) => setFormData({ ...formData, unitsInPacket: e.target.value })}
                    placeholder="Enter units in packet"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="description-loose">Description</Label>
                  <Textarea
                    id="description-loose"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Product description (optional)"
                  />
                </div>
                <div className="relative">
                  <Label htmlFor="tags-loose">Tags (comma-separated)</Label>
                  <Input
                    id="tags-loose"
                    value={tagsInput}
                    onFocus={() => setShowTagSuggest(true)}
                    onBlur={() => setTimeout(() => setShowTagSuggest(false), 150)}
                    onChange={(e) => setTagsInput(e.target.value)}
                    placeholder="e.g., Loose,Perishables"
                  />
                  {showTagSuggest && allTags.length > 0 && (
                    <div className="absolute z-20 mt-1 bg-card border border-border rounded-md shadow-md w-full max-h-40 overflow-auto">
                      {allTags.filter((t:any) => t.name.toLowerCase().includes(tagsInput.toLowerCase())).map((t:any) => (
                        <button key={t.name} className="w-full text-left px-3 py-2 text-sm hover:bg-primary/10 transition-colors" onMouseDown={(e) => { e.preventDefault(); const parts = tagsInput.split(',').map((s:string)=>s.trim()).filter(Boolean); if (!parts.includes(t.name)) parts.push(t.name); setTagsInput(parts.join(', ')) }}>
                          {t.name} <span className="opacity-60">({t.count})</span>
                        </button>
                      ))}
                      {allTags.filter((t:any) => t.name.toLowerCase().includes(tagsInput.toLowerCase())).length === 0 && (
                        <div className="px-3 py-2 text-xs text-muted-foreground">Press Enter to add "{tagsInput}"</div>
                      )}
                    </div>
                  )}
                </div>
                <Button type="submit" className="w-full gap-2" disabled={uploadingImage}>
                  {uploadingImage ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      Saving Product...
                    </>
                  ) : (
                    <>
                      <Check size={18} />
                      {editingId ? "Update Product" : "Add Loose Product"}
                    </>
                  )}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <ServiceStatusBanner />

      <Card className="border border-border/40">
        <CardContent className="pt-6">
          <div className="relative" ref={sortRef}>
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" size={20} />
            <Input
              placeholder="Search products by name or description..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 pr-28"
            />
            <div className="absolute right-2 top-1/2 -translate-y-1/2">
              <Button
                id="manage-sort-btn"
                aria-haspopup="menu"
                aria-expanded={sortOpen}
                onClick={() => setSortOpen((o) => !o)}
                onKeyDown={(e) => { if (e.key === "Escape") setSortOpen(false); if (e.key === "Enter" || e.key === " ") setSortOpen((o) => !o) }}
                variant="outline"
                className="gap-1 h-9 px-3"
              >
                Sort
                <ChevronDown size={16} />
              </Button>
              {sortOpen && (
                <div role="menu" aria-labelledby="manage-sort-btn" className="absolute right-0 z-20 mt-1 bg-card border border-border rounded-md shadow-md min-w-40 transition ease-out duration-150 origin-top-right animate-in fade-in zoom-in-95">
                  <button className="w-full text-left px-3 py-2 hover:bg-card/50 transition-transform" role="menuitem" onClick={() => { setSort("alpha"); setSortOpen(false) }}>Name (A-Z)</button>
                  <button className="w-full text-left px-3 py-2 hover:bg-card/50 transition-transform" role="menuitem" onClick={() => { setSort("alpha_desc"); setSortOpen(false) }}>Name (Z-A)</button>
                  <button className="w-full text-left px-3 py-2 hover:bg-card/50 transition-transform" role="menuitem" onClick={() => { setSort("stock_desc"); setSortOpen(false) }}>Quantity (High→Low)</button>
                  <button className="w-full text-left px-3 py-2 hover:bg-card/50 transition-transform" role="menuitem" onClick={() => { setSort("stock_asc"); setSortOpen(false) }}>Quantity (Low→High)</button>
                  <button className="w-full text-left px-3 py-2 hover:bg-card/50 transition-transform" role="menuitem" onClick={() => { setSort("price_desc"); setSortOpen(false) }}>Price (High→Low)</button>
                  <button className="w-full text-left px-3 py-2 hover:bg-card/50 transition-transform" role="menuitem" onClick={() => { setSort("price_asc"); setSortOpen(false) }}>Price (Low→High)</button>
                  <button className="w-full text-left px-3 py-2 hover:bg-card/50 transition-transform" role="menuitem" onClick={() => { setSort("updated_desc"); setSortOpen(false) }}>Last Updated (Newest)</button>
                  <button className="w-full text-left px-3 py-2 hover:bg-card/50 transition-transform" role="menuitem" onClick={() => { setSort("updated_asc"); setSortOpen(false) }}>Last Updated (Oldest)</button>
                  <button className="w-full text-left px-3 py-2 hover:bg-card/50 transition-transform" role="menuitem" onClick={() => { setSort("tag"); setSortOpen(false) }}>Tag-based</button>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {filteredProducts.length === 0 ? (
        <Card className="border border-border/40">
          <CardContent className="pt-12 pb-12 text-center">
            <p className="text-muted-foreground">
              {searchQuery
                ? "No products match your search."
                : "No products yet. Create your first product to get started."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {filteredProducts.map((product) => {
            const packetPrice = product.isLooseProduct ? product.buyingPrice : 0
            const totalRevenue =
              product.isLooseProduct
                ? (product.looseAmountPerUnit || 0) * (product.unitsInPacket || 0)
                : 0
            const totalProfit = product.isLooseProduct ? totalRevenue - packetPrice : 0

            return (
              <Card key={product.id} className="relative border border-border/40 hover:bg-card/60 transition-colors">
                <CardContent className="pt-6">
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
                  <div className="flex items-center justify-between gap-4">
                    {product.image && (
                      <div className="w-24 h-24 rounded-lg overflow-hidden flex-shrink-0 border border-border/40">
                        <img
                          src={product.image}
                          alt={product.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                     <div className="flex-1">
                       <h3 className="text-lg font-semibold text-foreground">{product.name}</h3>
                       {product.description && (
                         <p className="text-sm text-muted-foreground mt-1">{product.description}</p>
                       )}
                      {product.isLooseProduct && (
                        <span className="inline-block mt-2 px-2 py-1 bg-amber-500/20 text-amber-500 text-xs font-semibold rounded">
                          Loose Product
                        </span>
                      )}
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4 text-sm">
                        {product.isLooseProduct ? (
                          <>
                            <div>
                              <p className="text-muted-foreground text-xs">Packet Price</p>
                              <p className="text-foreground font-semibold">₹{Number(packetPrice).toFixed(2)}</p>
                            </div>
                            <div>
                              <p className="text-muted-foreground text-xs">Loose Amount/Unit</p>
                              <p className="text-foreground font-semibold">{product.looseAmountPerUnit || 0}</p>
                            </div>
                            <div>
                              <p className="text-muted-foreground text-xs">Units in Packet</p>
                              <p className="text-foreground font-semibold">{product.unitsInPacket || 0}</p>
                            </div>
                            <div>
                              <p className="text-muted-foreground text-xs">Total Profit</p>
                              <p className="text-green-400 font-semibold">₹{totalProfit.toFixed(2)}</p>
                            </div>
                          </>
                        ) : (
                          <>
                            <div>
                              <p className="text-muted-foreground text-xs">Buying Price/Unit</p>
                              <p className="text-foreground font-semibold">₹{Number(product.buyingPrice).toFixed(2)}</p>
                            </div>
                            <div>
                              <p className="text-muted-foreground text-xs">Selling Price/Unit</p>
                              <p className="text-foreground font-semibold">₹{Number(product.sellingPrice).toFixed(2)}</p>
                            </div>
                            <div>
                              <p className="text-muted-foreground text-xs">Stock</p>
                              <p className="text-foreground font-semibold">{Number(product.currentStock)} units</p>
                            </div>
                            <div>
                              <p className="text-muted-foreground text-xs">Profit/Unit</p>
                              <p className="text-green-400 font-semibold">
                                ₹{Number(product.sellingPrice - product.buyingPrice).toFixed(2)}
                              </p>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                     <div className="flex gap-2">
                       <Button variant="outline" onClick={() => handleEdit(product)} className="gap-2 min-h-12 px-4 py-3">
                         <Edit2 size={18} />
                         <span className="sr-only">Edit</span>
                       </Button>
                       <Button
                         variant="outline"
                         className="text-red-500 hover:text-red-600 hover:bg-red-500/10 bg-transparent min-h-12 px-4 py-3"
                         onClick={() => handleDelete(product.id)}
                       >
                         <Trash2 size={18} />
                         <span className="sr-only">Delete</span>
                       </Button>
                     </div>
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