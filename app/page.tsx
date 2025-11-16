"use client"

import { useState } from "react"
import Dashboard from "@/components/dashboard/dashboard"
import ProductCatalogPage from "@/components/pages/product-catalog-page"
import ProductListPage from "@/components/pages/product-list-page"
import LooseProductListPage from "@/components/pages/loose-product-list-page"
import ManageProductPage from "@/components/pages/manage-product-page"
import ManageStockPage from "@/components/pages/manage-stock-page"
import SalesPage from "@/components/pages/sales-page"
import SalesManagementPage from "@/components/pages/sales-management-page"
import AnalyticsPage from "@/components/pages/analytics-page"
import BillingHistoryPage from "@/components/pages/billing-history-page"
import Sidebar from "@/components/layout/sidebar"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"

type MenuOption = "dashboard" | "products" | "sales" | "salesManagement" | "analytics" | "billingHistory"
type ProductSubMenu = "catalog" | "list" | "looseList" | "manage" | "stock"

export default function Home() {
  const [currentMenu, setCurrentMenu] = useState<MenuOption>("products")
  const [productSubMenu, setProductSubMenu] = useState<ProductSubMenu>("catalog")

  const renderContent = () => {
    switch (currentMenu) {
      case "dashboard":
        return <Dashboard />
      case "products":
        switch (productSubMenu) {
          case "manage":
            return <ManageProductPage />
          case "stock":
            return <ManageStockPage />
          case "catalog":
            return <ProductCatalogPage />
          case "list":
            return <ProductListPage />
          case "looseList":
            return <LooseProductListPage />
          default:
            return <ProductCatalogPage />
        }
      case "sales":
        return <SalesPage />
      case "salesManagement":
        return <SalesManagementPage />
      case "analytics":
        return <AnalyticsPage />
      case "billingHistory":
        return <BillingHistoryPage />
      default:
        return <Dashboard />
    }
  }

  return (
    <div className="flex min-h-[100dvh] bg-background">
      <Sidebar currentMenu={currentMenu} onMenuChange={setCurrentMenu} />
      <main className="flex-1 overflow-auto flex flex-col">
        {currentMenu === "products" && (
          <div className="sticky top-0 z-30 bg-card/60 backdrop-blur supports-[backdrop-filter]:bg-card/40 border-b border-border overflow-hidden" style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}>
            <div className="px-4 pt-2 pb-2 min-h-12 flex flex-col items-center justify-center">
              <h1 className="text-center text-3xl lg:text-4xl font-bold bg-gradient-to-r from-blue-500 via-teal-500 to-green-500 bg-clip-text text-transparent [text-shadow:_1px_1px_2px_rgba(0,0,0,0.1)]">All Products</h1>
              <p className="text-center text-sm lg:text-base text-muted-foreground">Information</p>
            </div>
            <div className="px-4 pb-3">
              <Tabs value={productSubMenu} onValueChange={(v) => setProductSubMenu(v as ProductSubMenu)}>
                <TabsList>
                  <TabsTrigger value="catalog">Product Catalog</TabsTrigger>
                  <TabsTrigger value="list">Product List</TabsTrigger>
                  <TabsTrigger value="looseList">Loose Product List</TabsTrigger>
                  <TabsTrigger value="manage">Manage Product</TabsTrigger>
                  <TabsTrigger value="stock">Manage Stock</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
          </div>
        )}
        {renderContent()}
      </main>
    </div>
  )
}
