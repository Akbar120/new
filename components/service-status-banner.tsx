"use client"

import { Button } from "@/components/ui/button"
import { AlertTriangle, RefreshCw } from "lucide-react"
import { useProducts } from "@/lib/product-context"

export default function ServiceStatusBanner() {
  const { serviceStatus, loading, error, refresh } = useProducts()

  const showBanner = !!error || !serviceStatus.available

  if (!showBanner) return null

  return (
    <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <AlertTriangle className="text-red-500" size={18} />
          <div>
            <p className="text-sm font-semibold text-red-600">Service Unavailable</p>
            <p className="text-xs text-red-600/80">
              {error || serviceStatus.message || "Some features may be limited. Please try again later."}
            </p>
          </div>
        </div>
        <Button onClick={refresh} variant="outline" className="gap-2" disabled={loading}>
          <RefreshCw size={16} />
          Retry
        </Button>
      </div>
      {serviceStatus.lastChecked && (
        <p className="mt-2 text-[11px] text-muted-foreground">Last checked: {new Date(serviceStatus.lastChecked).toLocaleString()}</p>
      )}
    </div>
  )
}