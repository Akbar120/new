"use client"

import { useState } from "react"
import { LayoutDashboard, Package, ShoppingCart, TrendingUp, Menu, X, Settings, LogOut, Receipt } from "lucide-react"
import Image from "next/image"

interface SidebarProps {
  currentMenu: string
  onMenuChange: (menu: any) => void
}

export default function Sidebar({ currentMenu, onMenuChange }: SidebarProps) {
  const [isOpen, setIsOpen] = useState(false)

  const menuItems = [
    { id: "products", label: "Products", icon: Package },
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "sales", label: "Record Sale", icon: ShoppingCart },
    { id: "salesManagement", label: "Sales Management", icon: TrendingUp },
    { id: "analytics", label: "Analytics", icon: TrendingUp },
    { id: "billingHistory", label: "Billing History", icon: Receipt },
  ]

  return (
    <>
      <button
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Toggle menu"
        aria-expanded={isOpen}
        aria-controls="app-sidebar"
        className="lg:hidden fixed left-2 z-50 p-3 rounded-lg bg-primary text-primary-foreground shadow-md"
        style={{ top: 'calc(env(safe-area-inset-top, 0px) + 0.5rem)' }}
      >
        {isOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      <div
        id="app-sidebar"
        className={`fixed lg:relative w-64 h-screen bg-sidebar border-r border-sidebar-border transition-transform duration-300 z-40 overflow-y-auto flex flex-col ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        } lg:translate-x-0`}
      >
        <div className="p-6 border-b border-sidebar-border">
          <div className="flex flex-col items-center gap-1">
            <Image
              src="/logo.png"
              alt="Al-Barkat Enterprises Logo"
              width={96}
              height={96}
              className="object-contain rounded p-1  shadow-sm"
              priority
            />
            <div className="text-center">
              <h1 className="text-lg font-bold text-sidebar-primary">Al-Barkat Enterprises</h1>
              <p className="text-sm font-medium text-sidebar-foreground">InventoryHub</p>
              <p className="text-xs text-sidebar-foreground/60">Management System</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-2 px-4 py-6">
          {menuItems.map((item) => {
            const Icon = item.icon
            const isActive = currentMenu === item.id
            return (
              <button
                key={item.id}
                onClick={() => {
                  onMenuChange(item.id)
                  setIsOpen(false)
                }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors min-h-12 ${
                  isActive
                    ? "bg-sidebar-primary text-sidebar-primary-foreground"
                    : "text-sidebar-foreground hover:bg-sidebar-accent/20"
                }`}
              >
                <Icon size={22} />
                <span className="font-medium">{item.label}</span>
              </button>
            )
          })}
        </nav>

        <div className="p-4 border-t border-sidebar-border space-y-2">
          <button className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sidebar-foreground hover:bg-sidebar-accent/20 transition-colors">
            <Settings size={20} />
            <span className="font-medium text-sm">Settings</span>
          </button>
          <button className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sidebar-foreground hover:bg-sidebar-accent/20 transition-colors">
            <LogOut size={20} />
            <span className="font-medium text-sm">Logout</span>
          </button>
        </div>
      </div>
    </>
  )
}
