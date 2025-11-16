"use client"

import { useRouter } from "next/navigation"
import { useState, useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts"
import { useProducts } from "@/lib/product-context"

export default function AnalyticsPage() {
  const router = useRouter()
  const { products, sales } = useProducts()
  const [selectedMonthOffset, setSelectedMonthOffset] = useState(0)
  const [activeTab, setActiveTab] = useState<"sold" | "profitable">("sold")

  // Get current date and calculate month year strings for last 6 months
  const getCurrentMonthYear = (offset: number) => {
    const date = new Date()
    date.setMonth(date.getMonth() + offset)
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, "0")
    return `${year}-${month}`
  }

  // Generate last 6 months
  const last6Months = useMemo(() => {
    const months = []
    for (let i = 5; i >= 0; i--) {
      months.push(getCurrentMonthYear(-i))
    }
    return months
  }, [])

  // Get top sold products for selected month
  const getTopProductsForMonth = (monthYear: string) => {
    const monthSales = sales.filter((sale) => {
      const saleDate = new Date(sale.saleDate)
      const [year, month] = monthYear.split("-")
      return saleDate.getFullYear() === Number.parseInt(year) && saleDate.getMonth() === Number.parseInt(month) - 1
    })

    const productSales: Record<number, { quantity: number; revenue: number; productName: string }> = {}

    monthSales.forEach((sale) => {
      if (!productSales[sale.productId]) {
        productSales[sale.productId] = { quantity: 0, revenue: 0, productName: sale.productName }
      }
      productSales[sale.productId].quantity += sale.quantity
      productSales[sale.productId].revenue += sale.quantity * sale.salePrice
    })

    return Object.entries(productSales)
      .map(([productId, data]) => ({
        productId: Number.parseInt(productId),
        quantity: data.quantity,
        revenue: data.revenue,
        productName: data.productName,
      }))
      .sort((a, b) => b.quantity - a.quantity)
  }

  const getTopProfitableProductsForMonth = (monthYear: string) => {
    const monthSales = sales.filter((sale) => {
      const saleDate = new Date(sale.saleDate)
      const [year, month] = monthYear.split("-")
      return saleDate.getFullYear() === Number.parseInt(year) && saleDate.getMonth() === Number.parseInt(month) - 1
    })

    const productProfits: Record<
      number,
      { quantity: number; profit: number; revenue: number; productName: string; costPrice: number }
    > = {}

    monthSales.forEach((sale) => {
      if (!productProfits[sale.productId]) {
        productProfits[sale.productId] = {
          quantity: 0,
          profit: 0,
          revenue: 0,
          productName: sale.productName,
          costPrice: sale.costPrice,
        }
      }
      productProfits[sale.productId].quantity += sale.quantity
      productProfits[sale.productId].revenue += sale.quantity * sale.salePrice
      productProfits[sale.productId].profit += (sale.salePrice - sale.costPrice) * sale.quantity
    })

    return Object.entries(productProfits)
      .map(([productId, data]) => ({
        productId: Number.parseInt(productId),
        quantity: data.quantity,
        profit: data.profit,
        revenue: data.revenue,
        productName: data.productName,
        costPrice: data.costPrice,
      }))
      .sort((a, b) => b.profit - a.profit)
  }

  // Get profit data for last 6 months
  const getProfitDataForLast6Months = () => {
    return last6Months.map((monthYear) => {
      const monthSales = sales.filter((sale) => {
        const saleDate = new Date(sale.saleDate)
        const [year, month] = monthYear.split("-")
        return saleDate.getFullYear() === Number.parseInt(year) && saleDate.getMonth() === Number.parseInt(month) - 1
      })

      const totalRevenue = monthSales.reduce((sum, sale) => sum + sale.quantity * sale.salePrice, 0)
      const totalCost = monthSales.reduce((sum, sale) => sum + sale.quantity * sale.costPrice, 0)
      const profit = totalRevenue - totalCost

      return {
        month: new Date(monthYear + "-01").toLocaleDateString("en-US", { month: "short", year: "2-digit" }),
        profit,
        revenue: totalRevenue,
      }
    })
  }

  const topProductsCurrentMonth = useMemo(
    () => getTopProductsForMonth(getCurrentMonthYear(selectedMonthOffset)),
    [sales, selectedMonthOffset, last6Months],
  )

  const topProfitableProductsCurrentMonth = useMemo(
    () => getTopProfitableProductsForMonth(getCurrentMonthYear(selectedMonthOffset)),
    [sales, selectedMonthOffset, last6Months],
  )

  const profitData = useMemo(() => getProfitDataForLast6Months(), [sales, last6Months])

  const topProductCurrentMonth = topProductsCurrentMonth[0]
  const topProductImage = topProductCurrentMonth
    ? products.find((p) => p.id === topProductCurrentMonth.productId)?.image
    : null

  const monthYearDisplay = new Date(getCurrentMonthYear(selectedMonthOffset) + "-01").toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  })

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 lg:space-y-8">
      {/* Header */}
      <div className="text-center sm:text-left">
        <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Analytics & Reports</h1>
        <p className="text-sm sm:text-base text-muted-foreground mt-1 sm:mt-2">View detailed analytics and trends</p>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        {/* Revenue Trend */}
        <Card className="h-full">
          <CardHeader className="pb-2 sm:pb-3">
            <CardTitle className="text-lg sm:text-xl">Revenue Trend</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280} className="sm:h-72 lg:h-80">
              <LineChart data={profitData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="month" stroke="var(--muted-foreground)" tick={{ fontSize: 12 }} />
                <YAxis stroke="var(--muted-foreground)" tick={{ fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--card)",
                    border: "1px solid var(--border)",
                    borderRadius: "8px",
                    fontSize: "14px",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "14px" }} />
                <Line type="monotone" dataKey="revenue" stroke="#3b82f6" strokeWidth={2} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Profit Comparison */}
        <Card className="h-full">
          <CardHeader className="pb-2 sm:pb-3">
            <CardTitle className="text-lg sm:text-xl">Profit Comparison (Last 6 Months)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 sm:space-y-4">
            {topProductImage && (
              <div className="flex justify-center">
                <img
                  src={topProductImage || "/placeholder.svg"}
                  alt={topProductCurrentMonth?.productName}
                  className="h-16 w-16 sm:h-20 sm:w-20 rounded-lg object-cover border border-border shadow-sm"
                />
              </div>
            )}
            {topProductCurrentMonth && (
              <div className="text-center p-2 sm:p-3 bg-muted rounded-lg text-xs sm:text-sm">
                <p className="text-muted-foreground">Top Product - {monthYearDisplay}</p>
                <p className="font-semibold text-foreground">{topProductCurrentMonth.productName}</p>
                <p className="text-foreground">Qty Sold: {topProductCurrentMonth.quantity}</p>
              </div>
            )}
            <ResponsiveContainer width="100%" height={220} className="sm:h-64 lg:h-72">
              <BarChart data={profitData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="month" stroke="var(--muted-foreground)" tick={{ fontSize: 12 }} />
                <YAxis stroke="var(--muted-foreground)" tick={{ fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--card)",
                    border: "1px solid var(--border)",
                    borderRadius: "8px",
                    fontSize: "14px",
                  }}
                />
                <Bar dataKey="profit" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Top Products Card */}
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3">
          <div className="flex flex-wrap gap-2 justify-center sm:justify-start">
            <button
              onClick={() => setActiveTab("sold")}
              className={`px-3 py-1.5 sm:px-4 sm:py-2 text-sm sm:text-base font-medium rounded-md transition-all ${
                activeTab === "sold"
                  ? "bg-muted text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Top Sold Products
            </button>
            <button
              onClick={() => setActiveTab("profitable")}
              className={`px-3 py-1.5 sm:px-4 sm:py-2 text-sm sm:text-base font-medium rounded-md transition-all ${
                activeTab === "profitable"
                  ? "bg-muted text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Top Profitable Products
            </button>
          </div>
          <select
            value={selectedMonthOffset}
            onChange={(e) => setSelectedMonthOffset(Number.parseInt(e.target.value))}
            className="w-full sm:w-auto text-sm px-3 py-1.5 border border-border rounded-md bg-background text-foreground"
          >
            {[-5, -4, -3, -2, -1, 0].map((offset) => {
              const date = new Date();
              date.setMonth(date.getMonth() + offset);
              const label = date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
              return (
                <option key={offset} value={offset}>
                  {label}
                </option>
              );
            })}
          </select>
        </CardHeader>

        <CardContent className="px-4 sm:px-6">
          <div className="space-y-3 sm:space-y-4">
            {activeTab === "sold" ? (
              topProductsCurrentMonth.length > 0 ? (
                topProductsCurrentMonth.map((product, index) => {
                  const productData = products.find((p) => p.id === product.productId);
                  return (
                    <div
                      key={product.productId}
                      className="flex items-center gap-3 p-3 bg-muted rounded-lg text-xs sm:text-sm"
                    >
                      <div className="flex-shrink-0 w-10 h-10 sm:w-12 sm:h-12 bg-card rounded-lg border border-border flex items-center justify-center overflow-hidden">
                        {productData?.image ? (
                          <img
                            src={productData.image || "/placeholder.svg"}
                            alt={product.productName}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-xs text-muted-foreground">No Image</span>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-1 mb-1">
                          <div className="truncate">
                            <p className="font-semibold text-foreground">#{index + 1}</p>
                            <p className="truncate text-foreground">{product.productName}</p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-foreground">{product.quantity} units</p>
                            <p className="text-muted-foreground">₹{product.revenue.toLocaleString()}</p>
                          </div>
                        </div>
                        <div className="w-full bg-background rounded-full h-1.5">
                          <div
                            className="bg-gradient-to-r from-blue-500 to-cyan-500 h-1.5 rounded-full transition-all"
                            style={{
                              width: `${
                                (product.quantity / (topProductsCurrentMonth[0]?.quantity || 1)) * 100
                              }%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <p className="text-center text-muted-foreground py-8 text-sm">No sales data for this month</p>
              )
            ) : topProfitableProductsCurrentMonth.length > 0 ? (
              topProfitableProductsCurrentMonth.map((product, index) => {
                const productData = products.find((p) => p.id === product.productId);
                return (
                  <div
                    key={product.productId}
                    className="flex items-center gap-3 p-3 bg-muted rounded-lg text-xs sm:text-sm"
                  >
                    <div className="flex-shrink-0 w-10 h-10 sm:w-12 sm:h-12 bg-card rounded-lg border border-border flex items-center justify-center overflow-hidden">
                      {productData?.image ? (
                        <img
                          src={productData.image || "/placeholder.svg"}
                          alt={product.productName}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-xs text-muted-foreground">No Image</span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-1 mb-1">
                        <div className="truncate">
                          <p className="font-semibold text-foreground">#{index + 1}</p>
                          <p className="truncate text-foreground">{product.productName}</p>
                          {productData?.isLooseProduct && (
                            <p className="text-xs text-blue-500">Loose Product</p>
                          )}
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-foreground">₹{product.profit.toLocaleString()}</p>
                          <p className="text-muted-foreground">from {product.quantity} units</p>
                        </div>
                      </div>
                      <div className="w-full bg-background rounded-full h-1.5">
                        <div
                          className="bg-gradient-to-r from-green-500 to-emerald-500 h-1.5 rounded-full transition-all"
                          style={{
                            width: `${
                              (product.profit / (topProfitableProductsCurrentMonth[0]?.profit || 1)) * 100
                            }%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-center text-muted-foreground py-8 text-sm">No sales data for this month</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
