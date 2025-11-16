// Mock API client - replace with real API calls

export const productAPI = {
  getAll: async () => {
    return [
      { id: 1, name: "Concord M (Bandle)", buyingPrice: 395, sellingPrice: 474.0, currentStock: 6 },
      { id: 2, name: "Concord L (Bandle)", buyingPrice: 395, sellingPrice: 474.0, currentStock: 12 },
      { id: 3, name: "Extra Care Pad Standard", buyingPrice: 140, sellingPrice: 168.0, currentStock: 10 },
      { id: 4, name: "Drona Bag", buyingPrice: 420, sellingPrice: 504.0, currentStock: 6 },
      { id: 5, name: "Mi Garbage L (Bag)", buyingPrice: 900, sellingPrice: 1080.0, currentStock: 1 },
      { id: 6, name: "Chamki Panni 20 kg", buyingPrice: 60, sellingPrice: 72.0, currentStock: 20 },
      { id: 7, name: "Clear Container 150 ml (Box)", buyingPrice: 1000, sellingPrice: 1200.0, currentStock: 1 },
      { id: 8, name: "Clear Container 100 ml (Pkt)", buyingPrice: 180, sellingPrice: 216.0, currentStock: 8 },
      { id: 9, name: "Zip Lock Pouch 10*14", buyingPrice: 250, sellingPrice: 300.0, currentStock: 3 },
      { id: 10, name: "Zip Lock Pouch 8*12", buyingPrice: 130, sellingPrice: 156.0, currentStock: 10 },
      { id: 11, name: "Zip Lock Pouch 7*10", buyingPrice: 110, sellingPrice: 132.0, currentStock: 10 },
      { id: 12, name: "Silver Pouch 8*10", buyingPrice: 150, sellingPrice: 180.0, currentStock: 7 },
      { id: 13, name: "Silver Pouch 7*9", buyingPrice: 68, sellingPrice: 81.6, currentStock: 10 },
      { id: 14, name: "Tuffa Spoon Strong", buyingPrice: 45, sellingPrice: 54.0, currentStock: 29 },
      { id: 15, name: "Bullet Spoon Standard", buyingPrice: 39, sellingPrice: 46.8, currentStock: 20 },
      { id: 16, name: "Auto (Shipping)", buyingPrice: 400, sellingPrice: 400.0, currentStock: 1 },
    ]
  },
  create: async (data: any) => ({ id: Date.now(), ...data }),
  update: async (id: number, data: any) => ({ id, ...data }),
  delete: async (id: number) => ({ success: true }),
}

export const saleAPI = {
  getAll: async () => [],
  create: async (data: any) => ({ id: Date.now(), ...data }),
}
