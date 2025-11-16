"use client"

import { useProducts } from "@/lib/product-context"
import Image from "next/image"
import { Package, DollarSign, TrendingUp, ShoppingCart, Percent, Zap } from "lucide-react"
import MetricCard from "./metric-card"
import BillingDialog from "./billing-dialog"
import dynamic from "next/dynamic"
const DynamicWeeklyRevenueChart = dynamic(() => import("./weekly-revenue-chart"), { ssr: false })
const DynamicStockAlerts = dynamic(() => import("./stock-alerts"), { ssr: false })

const Dashboard = () => {
  const { products = [], sales = [], loading } = useProducts()

  const totalQuantitySold = sales.reduce((sum, sale) => sum + sale.quantity, 0)
  const totalRevenue = sales.reduce((sum, sale) => sum + sale.quantity * sale.salePrice, 0)
  const totalCost = sales.reduce((sum, sale) => sum + sale.quantity * sale.costPrice, 0)
  const totalProfit = totalRevenue - totalCost
  const profitPercentage = totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0
  const lowStockCount = products.filter((p) => p.currentStock < 50).length
  const totalStockValue = products.reduce((sum, product) => {
    return sum + product.currentStock * product.buyingPrice
  }, 0)

  const formatK = (n: number) => {
    const k = n / 1000
    if (k >= 10) return Math.round(k).toLocaleString() + "k"
    return k.toFixed(1) + "k"
  }

  if (loading) {
    return (
      <div className="flex-1 overflow-auto flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground">Loading dashboard data...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-auto">
      <div className="p-6 lg:p-8 space-y-8">
        <div className="text-center flex flex-col items-center gap-4">
          <Image
            src="/logo.png"
            alt="Al-Barkat Enterprises Logo"
            width={120}
            height={120}
            className="object-contain w-24 h-24 opacity-100"
            priority
            onError={(e) => {
              const img = e.currentTarget as HTMLImageElement
              img.src = "/placeholder-logo.png"
            }}
          />
          <div>
            <h1 className="text-3xl lg:text-5xl font-bold bg-gradient-to-r from-blue-500 via-teal-500 to-green-500 bg-clip-text text-transparent [text-shadow:_1px_1px_2px_rgba(0,0,0,0.1)] drop-shadow-md">
              Al-Barkat Enterprises
            </h1>
            <h2 className="text-2xl lg:text-4xl font-bold bg-gradient-to-r from-blue-500 via-teal-500 to-green-500 bg-clip-text text-transparent [text-shadow:_1px_1px_2px_rgba(0,0,0,0.1)] drop-shadow-md mt-2">
              InventoryHub Management System
            </h2>
            <p className="text-muted-foreground mt-2 text-sm lg:text-base">
              Powerful Inventory Management for Modern Business
            </p>
          </div>
        </div>

        <div className="flex justify-center">
          <BillingDialog />
        </div>

        {/* Metric Cards Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2 md:gap-4">
          <div>
            <MetricCard
              title="Total Products Sold"
              value={formatK(totalQuantitySold)}
              icon={Package}
              trend={12.3}
              trendLabel="This month"
              color="blue"
            />
          </div>
          <div>
            <MetricCard
              title="Total Revenue Generated"
              value={`₹${formatK(totalRevenue)}`}
              icon={DollarSign}
              trend={12.1}
              trendLabel="Total revenue"
              color="blue"
            />
          </div>
          <div>
            <MetricCard
              title="Total Profit"
              value={`₹${formatK(totalProfit)}`}
              icon={TrendingUp}
              trend={totalProfit > 0 ? 5.2 : -3.7}
              trendLabel="Net profit"
              color={totalProfit > 0 ? "green" : "red"}
            />
          </div>
          <div>
            <MetricCard
              title="Low Stock Alerts"
              value={lowStockCount.toString()}
              icon={ShoppingCart}
              trend={lowStockCount > 0 ? -2.1 : 0}
              trendLabel="Items below 50 units"
              color={lowStockCount > 0 ? "orange" : "green"}
            />
          </div>
          <div>
            <MetricCard
              title="Profit Percentage"
              value={`${profitPercentage.toFixed(1)}%`}
              icon={Percent}
              trend={profitPercentage > 20 ? 2.5 : -1.2}
              trendLabel="Profit margin"
              color={profitPercentage > 20 ? "green" : profitPercentage > 10 ? "blue" : "orange"}
            />
          </div>
          <div>
            <MetricCard
              title="Total Stock Value"
              value={`₹${formatK(totalStockValue)}`}
              icon={Zap}
              trend={3.5}
              trendLabel="Inventory value"
              color="purple"
            />
        </div>
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="lg:col-span-2">
            <DynamicWeeklyRevenueChart />
          </div>
          <DynamicStockAlerts />
        </div>
      </div>
    </div>
  )
}

export default Dashboard
