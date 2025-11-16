"use client"

import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { AlertCircle } from "lucide-react"
import { useProducts } from "@/lib/product-context"

export default function StockAlerts() {
  const router = useRouter()
  const { products } = useProducts()

  const alerts = products
    .filter((p) => p.currentStock < 10)
    .sort((a, b) => a.currentStock - b.currentStock)
    .slice(0, 5)

  return (
    <Card className="border border-border bg-card">
      <CardHeader>
        <CardTitle className="text-foreground flex items-center gap-2">
          <AlertCircle size={20} className="text-red-500" />
          Low Stock Alerts
        </CardTitle>
      </CardHeader>
      <CardContent>
        {alerts.length === 0 ? (
          <p className="text-muted-foreground text-sm">All products have sufficient stock.</p>
        ) : (
          <div className="space-y-3">
            {alerts.map((alert) => (
              <div
                key={alert.id}
                className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 cursor-pointer hover:bg-red-500/20 transition-colors"
                onClick={() => router.push("/products?tab=stock")}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-medium text-foreground text-sm">{alert.name}</p>
                    <p className="text-xs text-muted-foreground">Current Stock: {alert.currentStock} units</p>
                  </div>
                  <span className="text-xs px-2 py-1 rounded bg-red-500/20 text-red-500 font-semibold">Critical</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
