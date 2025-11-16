"use client";

import { useEffect, useRef, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Edit2, AlertTriangle, ChevronDown } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useProducts } from "@/lib/product-context";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import ServiceStatusBanner from "@/components/service-status-banner";

// ✅ Explicit Product Interface for Strong Type Checking
interface Product {
  id: string;
  name: string;
  buyingPrice: number;
  sellingPrice: number;
  currentStock: number;
  isLooseProduct?: boolean;
  tags?: string[];
}

function getStockColor(stock: number) {
  if (stock < 10)
    return { bg: "bg-red-500/10", text: "text-red-500", label: "Critical" };
  if (stock < 50)
    return { bg: "bg-yellow-500/10", text: "text-yellow-500", label: "Low" };
  if (stock >= 100)
    return { bg: "bg-green-500/10", text: "text-green-500", label: "Good" };
  return { bg: "bg-blue-500/10", text: "text-blue-500", label: "Adequate" };
}

export default function ManageStockPage() {
  const { products, updateStock, getProducts, getTags } = useProducts() as any;
  const { updateProduct, refresh } = useProducts() as any;

  const [openDialog, setOpenDialog] = useState<boolean>(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [newStock, setNewStock] = useState<string>("");
  const [tagsInput, setTagsInput] = useState<string>("");
  const [activeTab, setActiveTab] = useState<"all" | "search">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sort, setSort] = useState<string>(
    () => localStorage.getItem("sort_manage_stock") || "id"
  );
  const [sortOpen, setSortOpen] = useState<boolean>(false);
  const sortRef = useRef<HTMLDivElement | null>(null);
  const [serverProducts, setServerProducts] = useState<Product[]>(products);
  const [loadingProducts, setLoadingProducts] = useState<boolean>(false);
  const [allTags, setAllTags] = useState<{ name: string; count: number }[]>([]);
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const visibleProducts =
    activeTab === "search" && searchQuery.trim()
      ? serverProducts.filter((p) =>
          p.name.toLowerCase().includes(searchQuery.toLowerCase())
        )
      : serverProducts;

  const handleUpdateStock = async () => {
    if (!selectedProduct || !newStock) return;
    console.log(visibleProducts.filter((i) => i == selectedProduct));
    const stockValue =
      Number.parseInt(newStock) +
      visibleProducts.filter((i) => i == selectedProduct)[0]?.currentStock;
    if (isNaN(stockValue)) return;

    updateStock(selectedProduct.id, stockValue);
    if (tagsInput.trim().length > 0) {
      const idNum = Number(selectedProduct.id);
      if (!Number.isNaN(idNum)) {
        updateProduct(idNum, {
          ...selectedProduct,
          currentStock: stockValue,
          tags: tagsInput
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
        });
      }
    }
    setLoadingProducts(true);
    const res = await getProducts({
      sort,
      tag: activeTag || undefined,
      search: activeTab === "search" ? searchQuery || undefined : undefined,
    });
    if (res) {
              setLoadingProducts(true);
      setServerProducts(res);
      setOpenDialog(false);
      setNewStock("");
      setSelectedProduct(null);
      setTagsInput("");
      setLoadingProducts(false)
    }
  };

  const handleOpenEdit = (product: Product) => {
    setSelectedProduct(product);
    setNewStock(product.currentStock.toString());
    setOpenDialog(true);
  };

  useEffect(() => {
    localStorage.setItem("sort_manage_stock", sort);
  }, [sort]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoadingProducts(true);
        const res = await getProducts({
          sort,
          tag: activeTag || undefined,
          search: activeTab === "search" ? searchQuery || undefined : undefined,
        });
        if (mounted) setServerProducts(res);
      } catch {
      } finally {
        setLoadingProducts(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [sort, activeTag, activeTab, searchQuery]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (
        sortOpen &&
        sortRef.current &&
        !sortRef.current.contains(e.target as Node)
      )
        setSortOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [sortOpen]);

  useEffect(() => {
    (async () => {
      try {
        const cloud = await getTags();
        setAllTags(cloud);
      } catch {}
    })();
  }, []);

  return (
    <div className="p-6 lg:p-8 space-y-6 flex-1">
      <div className="flex flex-col gap-3">
        <div>
          <h2 className="text-3xl font-bold text-foreground">Manage Stock</h2>
          <p className="text-muted-foreground mt-1">
            Monitor and update product stock levels
          </p>
        </div>
        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as "all" | "search")}
        >
          <TabsList>
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="search">Search</TabsTrigger>
          </TabsList>
          <TabsContent value="all" />
          <TabsContent value="search">
            <div className="mt-3 max-w-sm">
              <Input
                placeholder="Search products by name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </TabsContent>
        </Tabs>
        <div className="flex items-center gap-2">
          <div className="relative" ref={sortRef}>
            <Button
              id="stock-sort-btn"
              aria-haspopup="menu"
              aria-expanded={sortOpen}
              onClick={() => setSortOpen((o) => !o)}
              onKeyDown={(e) => {
                if (e.key === "Escape") setSortOpen(false);
                if (e.key === "Enter" || e.key === " ") setSortOpen((o) => !o);
              }}
              variant="outline"
              className="gap-1"
            >
              Sort
              <ChevronDown size={16} />
            </Button>
            {sortOpen && (
              <div
                role="menu"
                aria-labelledby="stock-sort-btn"
                className="absolute z-20 mt-1 bg-card border border-border rounded-md shadow-md min-w-40 transition ease-out duration-150 origin-top-right animate-in fade-in zoom-in-95"
              >
                <button
                  className="w-full text-left px-3 py-2 hover:bg-card/50 transition-transform hover:translate-y-[1px]"
                  role="menuitem"
                  onClick={() => {
                    setSort("alpha");
                    setSortOpen(false);
                  }}
                >
                  Name (A-Z)
                </button>
                <button
                  className="w-full text-left px-3 py-2 hover:bg-card/50 transition-transform hover:translate-y-[1px]"
                  role="menuitem"
                  onClick={() => {
                    setSort("alpha_desc");
                    setSortOpen(false);
                  }}
                >
                  Name (Z-A)
                </button>
                <button
                  className="w-full text-left px-3 py-2 hover:bg-card/50 transition-transform hover:translate-y-[1px]"
                  role="menuitem"
                  onClick={() => {
                    setSort("stock_desc");
                    setSortOpen(false);
                  }}
                >
                  Quantity (High→Low)
                </button>
                <button
                  className="w-full text-left px-3 py-2 hover:bg-card/50 transition-transform hover:translate-y-[1px]"
                  role="menuitem"
                  onClick={() => {
                    setSort("stock_asc");
                    setSortOpen(false);
                  }}
                >
                  Quantity (Low→High)
                </button>
                <button
                  className="w-full text-left px-3 py-2 hover:bg-card/50 transition-transform hover:translate-y-[1px]"
                  role="menuitem"
                  onClick={() => {
                    setSort("updated_desc");
                    setSortOpen(false);
                  }}
                >
                  Last Updated (Newest)
                </button>
                <button
                  className="w-full text-left px-3 py-2 hover:bg-card/50 transition-transform hover:translate-y-[1px]"
                  role="menuitem"
                  onClick={() => {
                    setSort("updated_asc");
                    setSortOpen(false);
                  }}
                >
                  Last Updated (Oldest)
                </button>
                <button
                  className="w-full text-left px-3 py-2 hover:bg-card/50 transition-transform hover:translate-y-[1px]"
                  role="menuitem"
                  onClick={() => {
                    setSort("tag");
                    setSortOpen(false);
                  }}
                >
                  Tag-based
                </button>
              </div>
            )}
          </div>
          {loadingProducts && (
            <span className="text-xs text-muted-foreground">Loading…</span>
          )}
          <div className="ml-auto flex flex-wrap gap-2">
            {allTags.map((t) => (
              <button
                key={t.name}
                className={`px-2 py-1 text-xs rounded ${
                  activeTag === t.name
                    ? "bg-primary text-primary-foreground"
                    : "bg-card border"
                }`}
                onClick={() =>
                  setActiveTag(activeTag === t.name ? null : t.name)
                }
              >
                {t.name} <span className="opacity-70">({t.count})</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <ServiceStatusBanner />

      {visibleProducts.length === 0 ? (
        <Card className="border border-border/40">
          <CardContent className="pt-12 pb-12 text-center">
            <p className="text-muted-foreground">No products found.</p>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card className="hidden md:block border border-border/40 overflow-hidden">
            <Table>
              <TableHeader className="bg-card/50">
                <TableRow className="border-border/40 hover:bg-transparent">
                  <TableHead className="text-foreground font-semibold">
                    Product Name
                  </TableHead>
                  <TableHead className="text-foreground font-semibold">
                    Current Stock
                  </TableHead>
                  <TableHead className="text-foreground font-semibold">
                    Status
                  </TableHead>
                  <TableHead className="text-foreground font-semibold">
                    Tags
                  </TableHead>
                  <TableHead className="text-foreground font-semibold">
                    Buy Price
                  </TableHead>
                  <TableHead className="text-foreground font-semibold">
                    Sell Price
                  </TableHead>
                  <TableHead className="text-right text-foreground font-semibold">
                    Action
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibleProducts.map((product) => {
                  const currentStock = Number(product.currentStock) || 0;
                  const buyingPrice = Number(product.buyingPrice) || 0;
                  const sellingPrice = Number(product.sellingPrice) || 0;
                  const stockColor = getStockColor(currentStock);

                  return (
                    <TableRow
                      key={product.id}
                      className="border-border/40 hover:bg-card/50"
                    >
                      <TableCell className="text-foreground font-medium">
                        {product.name}
                      </TableCell>
                      <TableCell className="text-foreground font-semibold">
                        {currentStock} units
                      </TableCell>
                      <TableCell>
                        <div
                          className={`inline-flex items-center gap-2 px-3 py-1 rounded-full ${stockColor.bg}`}
                        >
                          {currentStock < 10 && (
                            <AlertTriangle
                              size={14}
                              className={stockColor.text}
                            />
                          )}
                          <span
                            className={`text-sm font-medium ${stockColor.text}`}
                          >
                            {stockColor.label}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        {Array.isArray(product.tags) &&
                        product.tags.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {product.tags.map((t) => (
                              <button
                                key={t}
                                className="px-2 py-0.5 text-xs rounded bg-card border"
                                onClick={() =>
                                  setActiveTag(activeTag === t ? null : t)
                                }
                              >
                                {t}
                              </button>
                            ))}
                          </div>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        ₹{buyingPrice.toFixed(2)}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        ₹{sellingPrice.toFixed(2)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Dialog
                          open={
                            openDialog && selectedProduct?.id === product.id
                          }
                          onOpenChange={setOpenDialog}
                        >
                          <DialogTrigger asChild>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleOpenEdit(product)}
                              className="gap-1"
                            >
                              <Edit2 size={16} />
                              Update
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="max-w-sm">
                            <DialogHeader>
                              <DialogTitle>
                                Update Stock: {product.name}
                              </DialogTitle>
                            </DialogHeader>
                            <div className="space-y-4">
                              <div>
                                <Label htmlFor="stock">
                                  New Stock Quantity
                                </Label>
                                <Input
                                  id="stock"
                                  type="number"
                                  value={newStock}
                                  onChange={(e) => setNewStock(e.target.value)}
                                  placeholder="0"
                                />
                              </div>
                              <div>
                                <Label htmlFor="tags-edit">
                                  Tags (comma-separated)
                                </Label>
                                <Input
                                  id="tags-edit"
                                  value={tagsInput}
                                  onChange={(e) => setTagsInput(e.target.value)}
                                  placeholder="e.g., Seasonal,Discounted"
                                />
                              </div>
                              <Button
                                onClick={handleUpdateStock}
                                className="w-full"
                              >
                                Update Stock
                              </Button>
                            </div>
                          </DialogContent>
                        </Dialog>
                        {currentStock === 0 && (
                          <Button
                            variant="destructive"
                            size="sm"
                            className="ml-2"
                          >
                            Order Now
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Card>
          <div className="md:hidden space-y-3">
            {visibleProducts.map((product) => {
              const currentStock = Number(product.currentStock) || 0;
              const buyingPrice = Number(product.buyingPrice) || 0;
              const sellingPrice = Number(product.sellingPrice) || 0;
              const stockColor = getStockColor(currentStock);
              return (
                <Card key={product.id} className="border border-border/40 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-foreground truncate">
                        {product.name}
                      </p>
                      <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                        <div className="space-y-1">
                          <p className="text-muted-foreground">Stock</p>
                          <p className="text-foreground font-semibold">
                            {currentStock} units
                          </p>
                        </div>
                        <div className={`space-y-1`}>
                          <p className="text-muted-foreground">Status</p>
                          <div
                            className={`inline-flex items-center gap-1.5 px-2 py-1 rounded ${stockColor.bg}`}
                          >
                            {currentStock < 10 && (
                              <AlertTriangle
                                size={14}
                                className={stockColor.text}
                              />
                            )}
                            <span
                              className={`text-xs font-medium ${stockColor.text}`}
                            >
                              {stockColor.label}
                            </span>
                          </div>
                        </div>
                        <div className="space-y-1">
                          <p className="text-muted-foreground">Buy Price</p>
                          <p className="text-foreground">
                            ₹{buyingPrice.toFixed(2)}
                          </p>
                        </div>
                        <div className="space-y-1">
                          <p className="text-muted-foreground">Sell Price</p>
                          <p className="text-foreground">
                            ₹{sellingPrice.toFixed(2)}
                          </p>
                        </div>
                        <div className="space-y-1 col-span-2">
                          <p className="text-muted-foreground">Tags</p>
                          {Array.isArray(product.tags) &&
                          product.tags.length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {product.tags.map((t) => (
                                <button
                                  key={t}
                                  className="px-2 py-0.5 text-xs rounded bg-card border"
                                  onClick={() =>
                                    setActiveTag(activeTag === t ? null : t)
                                  }
                                >
                                  {t}
                                </button>
                              ))}
                            </div>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col gap-2 shrink-0">
                      <Dialog
                        open={openDialog && selectedProduct?.id === product.id}
                        onOpenChange={setOpenDialog}
                      >
                        <DialogTrigger asChild>
                          <Button
                            onClick={() => handleOpenEdit(product)}
                            className="min-h-12 px-4 py-3 text-sm"
                            variant="outline"
                          >
                            <Edit2 size={18} />
                            <span className="sr-only">Update</span>
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-sm">
                          <DialogHeader>
                            <DialogTitle>
                              Update Stock: {product.name}
                            </DialogTitle>
                          </DialogHeader>
                          <div className="space-y-4">
                            <div>
                              <Label htmlFor="stock-mobile">
                                New Stock Quantity
                              </Label>
                              <Input
                                id="stock-mobile"
                                type="number"
                                value={newStock}
                                onChange={(e) => setNewStock(e.target.value)}
                                placeholder="0"
                              />
                            </div>
                            <Button
                              onClick={handleUpdateStock}
                              className="w-full min-h-12"
                            >
                              Update Stock
                            </Button>
                          </div>
                        </DialogContent>
                      </Dialog>
                      {currentStock === 0 && (
                        <Button variant="destructive" className="min-h-12">
                          Order Now
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
