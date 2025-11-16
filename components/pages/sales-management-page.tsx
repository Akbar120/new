"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Download, Calendar } from "lucide-react"
import { Calendar as DateCalendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { useProducts } from "@/lib/product-context"
import Image from "next/image"
import { useRouter } from "next/navigation"

interface SaleRecord {
  id: string
  productName: string
  quantity: number
  salePrice: number
  costPrice: number
  saleDate: string
}

export default function SalesManagementPage() {
  const router = useRouter()
  const { getSalesByMonth, products } = useProducts()

  const [selectedMonth, setSelectedMonth] = useState<string>(new Date().toISOString().slice(0, 7))
  const [filteredSales, setFilteredSales] = useState<SaleRecord[]>([])
  const [dateRange, setDateRange] = useState<{ from?: Date; to?: Date }>({})

  // Fetch sales data whenever month changes
  useEffect(() => {
    const fetchSales = async () => {
      try {
        const sales = await getSalesByMonth(selectedMonth)
        setFilteredSales(sales)
      } catch (err) {
        console.error("Error fetching sales:", err)
        setFilteredSales([])
      }
    }

    fetchSales()
  }, [selectedMonth, getSalesByMonth])

  const inRange = (d: Date) => {
    if (!dateRange.from && !dateRange.to) return true
    const ts = d.getTime()
    const fromTs = dateRange.from ? new Date(dateRange.from).setHours(0,0,0,0) : -Infinity
    const toTs = dateRange.to ? new Date(dateRange.to).setHours(23,59,59,999) : Infinity
    return ts >= fromTs && ts <= toTs
  }
  const displayedSales = filteredSales.filter(s => inRange(new Date(s.saleDate)))
  const getUnitPrice = (productName: string):number => {
    const p = products.find((pr) => pr.name === productName)
    return Number(p?.buyingPrice || 0)
  }
  const totalSalesProfit = displayedSales.reduce((sum, sale) => {
    const unit = getUnitPrice(sale.productName)
    const perUnitProfit =  Number(sale.salePrice || 0)-unit 
    return sum + perUnitProfit * Number(sale.quantity || 0)
  }, 0)
  const totalRevenue = displayedSales.reduce((sum, sale) => {
    const unit = getUnitPrice(sale.productName)
    const perUnitProfit =  Number(sale.salePrice || 0)
    return sum + perUnitProfit * Number(sale.quantity || 0)
  }, 0)

  const getProductImage = (productName: string) => {
    const product = products.find((p) => p.name === productName)
    return product?.image || null
  }

  const downloadPDF = () => {
    alert("PDF download feature coming soon")
  }

  return (
   <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div className="text-center sm:text-left">
        <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Sales Management</h1>
        <p className="text-sm sm:text-base text-muted-foreground mt-1 sm:mt-2">
          Track and manage all sales transactions
        </p>
      </div>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="flex items-center gap-2">
          <Calendar size={18} className="text-primary hidden sm:block" />
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="w-full sm:w-auto px-3 py-2 text-sm bg-input border border-border text-foreground rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
        <Button
          onClick={downloadPDF}
          disabled={filteredSales.length === 0}
          className="flex items-center justify-center gap-2 h-10 px-4 text-sm font-medium"
        >
          <Download size={16} />
          <span className="hidden sm:inline">Download PDF</span>
          <span className="sm:hidden">PDF</span>
        </Button>
      </div>

      {/* Summary Stats */}
      <Card>
        <CardContent className="pt-5 sm:pt-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="text-center sm:text-left">
              <p className="text-xs sm:text-sm text-muted-foreground">Total Sales</p>
              <p className="text-xl sm:text-2xl font-bold text-foreground">{filteredSales.length}</p>
            </div>
            <div className="text-center sm:text-left">
              <p className="text-xs sm:text-sm text-muted-foreground">Total Qty Sold</p>
              <p className="text-xl sm:text-2xl font-bold text-foreground">
                {filteredSales.reduce((sum, sale) => sum + sale.quantity, 0)}
              </p>
            </div>
            <div className="text-center sm:text-left">
              <p className="text-xs sm:text-sm text-muted-foreground">Total Revenue</p>
              <p className="text-xl sm:text-2xl font-bold text-foreground">
                ₹
                {(
                  filteredSales.reduce((sum, sale) => sum + sale.salePrice * sale.quantity, 0)
                ).toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </p>
            </div>
            <div className="text-center sm:text-left">
              <p className="text-xs sm:text-sm text-muted-foreground">Total Profit</p>
              <p className="text-xl sm:text-2xl font-bold text-green-500">
                ₹{totalSalesProfit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Sales Table */}
      <Card className="overflow-hidden">
        <CardHeader className="border-b border-border pb-3 sm:pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <CardTitle className="text-lg sm:text-xl">Sales List - {selectedMonth}</CardTitle>
            <div className="flex items-center gap-2">
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-9 px-3 text-xs sm:text-sm whitespace-nowrap overflow-hidden"
                  >
                    {dateRange.from
                      ? new Date(dateRange.from).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })
                      : "Start"}{" "}
                    -{" "}
                    {dateRange.to
                      ? new Date(dateRange.to).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })
                      : "End"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="end">
                  <DateCalendar
                    mode="range"
                    selected={dateRange as any}
                    onSelect={(r: any) => setDateRange(r || {})}
                    className="rounded-md border"
                  />
                </PopoverContent>
              </Popover>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setDateRange({})}
                className="h-9 px-3 text-xs"
              >
                Clear
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {filteredSales.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground text-sm">
              No sales recorded for this month
            </div>
          ) : (
            <div className="overflow-x-auto">
              <div className="max-h-96 overflow-y-auto">
                <table className="w-full min-w-[640px] table-auto">
                  <thead>
                    <tr className="border-b border-border sticky top-0 bg-card z-10">
                      <th className="text-left py-3 px-3 sm:px-4 text-xs sm:text-sm font-semibold text-foreground w-8">
                        Sr.
                      </th>
                      <th className="text-left py-3 px-3 sm:px-4 text-xs sm:text-sm font-semibold text-foreground w-12">
                        Img
                      </th>
                      <th className="text-left py-3 px-3 sm:px-4 text-xs sm:text-sm font-semibold text-foreground">
                        Date
                      </th>
                      <th className="text-left py-3 px-3 sm:px-4 text-xs sm:text-sm font-semibold text-foreground">
                        Product
                      </th>
                      <th className="text-left py-3 px-3 sm:px-4 text-xs sm:text-sm font-semibold text-foreground">
                        Qty
                      </th>
                      <th className="hidden md:table-cell text-left py-3 px-3 sm:px-4 text-xs sm:text-sm font-semibold text-foreground">
                        Unit Price
                      </th>
                      <th className="hidden lg:table-cell text-left py-3 px-3 sm:px-4 text-xs sm:text-sm font-semibold text-foreground">
                        Sold Price
                      </th>
                      <th className="hidden xl:table-cell text-left py-3 px-3 sm:px-4 text-xs sm:text-sm font-semibold text-foreground">
                        Profit/Unit
                      </th>
                      <th className="hidden xl:table-cell text-left py-3 px-3 sm:px-4 text-xs sm:text-sm font-semibold text-foreground">
                        Revenue
                      </th>
                      <th className="text-left py-3 px-3 sm:px-4 text-xs sm:text-sm font-semibold text-foreground">
                        Profit
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {displayedSales.map((sale, index) => {
                      const unitPrice = getUnitPrice(sale.productName);
                      const profitPerUnit = Number(sale.salePrice || 0) - unitPrice;
                      const totalProfit = profitPerUnit * Number(sale.quantity || 0);

                      return (
                        <tr
                          key={sale.id}
                          className="border-b border-border hover:bg-muted/50 cursor-pointer transition-colors"
                          onClick={() => router.push("/products?tab=list")}
                        >
                          <td className="py-3 px-3 sm:px-4 text-xs sm:text-sm text-foreground">
                            {index + 1}
                          </td>
                          <td className="py-3 px-3 sm:px-4">
                            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded border border-border/40 bg-card/50 overflow-hidden">
                              {getProductImage(sale.productName) ? (
                                <Image
                                  src={getProductImage(sale.productName)!}
                                  alt={sale.productName}
                                  width={40}
                                  height={40}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-[10px] text-muted-foreground">
                                  No Img
                                </div>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-3 sm:px-4 text-xs sm:text-sm text-foreground whitespace-nowrap">
                            {new Date(sale.saleDate).toLocaleDateString("en-IN", {
                              day: "2-digit",
                              month: "short",
                            })}
                          </td>
                          <td className="py-3 px-3 sm:px-4 text-xs sm:text-sm text-foreground font-medium max-w-[100px] truncate">
                            {sale.productName}
                          </td>
                          <td className="py-3 px-3 sm:px-4 text-xs sm:text-sm text-foreground font-medium">
                            {sale.quantity}
                          </td>
                          <td className="hidden md:table-cell py-3 px-3 sm:px-4 text-xs sm:text-sm text-foreground">
                            ₹{unitPrice.toLocaleString()}
                          </td>
                          <td className="hidden lg:table-cell py-3 px-3 sm:px-4 text-xs sm:text-sm text-foreground">
                            ₹{(sale.salePrice).toLocaleString()}
                          </td>
                          <td className="hidden xl:table-cell py-3 px-3 sm:px-4 text-xs sm:text-sm text-foreground font-medium">
                            ₹{profitPerUnit.toLocaleString()}
                          </td>
                          <td className="hidden xl:table-cell py-3 px-3 sm:px-4 text-xs sm:text-sm text-foreground font-medium">
                            ₹{(sale.salePrice * sale.quantity).toLocaleString()}
                          </td>
                          <td className="py-3 px-3 sm:px-4 text-xs sm:text-sm text-green-500 font-bold">
                            ₹{totalProfit.toLocaleString()}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>

  )
}
