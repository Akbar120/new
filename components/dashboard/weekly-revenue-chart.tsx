"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts"
import { useProducts } from "@/lib/product-context"

export default function WeeklyRevenueChart() {
  const { sales } = useProducts()

  const getWeeklyData = () => {
    const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
    const weekData = days.map((day) => ({
      name: day,
      sellingSpeed: 0, // Green - quantity sold
      profitMargin: 0, // Blue - profit per item
    }))

    const today = new Date()
    const weekStart = new Date(today.setDate(today.getDate() - today.getDay() + 1))

    sales.forEach((sale) => {
      const saleDate = new Date(sale.saleDate)
      if (saleDate >= weekStart && saleDate < new Date(weekStart.getTime() + 7 * 24 * 60 * 60 * 1000)) {
        const dayIndex = saleDate.getDay() || 6
        const profit = sale.salePrice - sale.costPrice
        weekData[dayIndex - 1].sellingSpeed += sale.quantity
        weekData[dayIndex - 1].profitMargin += profit
      }
    })

    return weekData
  }

  const chartData = getWeeklyData()

  return (
    <Card className="border border-border bg-card">
      <CardHeader>
        <CardTitle className="text-foreground">Weekly Revenue & Selling Performance</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={350}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis stroke="var(--muted-foreground)" />
            <YAxis stroke="var(--muted-foreground)" />
            <Tooltip
              contentStyle={{
                backgroundColor: "var(--card)",
                border: "1px solid var(--border)",
                borderRadius: "8px",
              }}
              formatter={(value) => value.toFixed(0)}
            />
            <Legend />
            <Bar dataKey="sellingSpeed" fill="#10b981" name="Total Products Sold (Qty)" />
            <Bar dataKey="profitMargin" fill="#3b82f6" name="Profit Generated (₹)" />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}
