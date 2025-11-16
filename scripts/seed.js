const products = [
  { name: 'Milk Packet', buyingPrice: 20, sellingPrice: 25, currentStock: 100, isLooseProduct: false, tags: ['Dairy','Organic'] },
  { name: 'Brown Bread', buyingPrice: 30, sellingPrice: 40, currentStock: 50, isLooseProduct: false, tags: ['Bakery','Wholegrain'] },
  { name: 'Rice (Loose)', buyingPrice: 500, sellingPrice: 500, currentStock: 1, isLooseProduct: true, looseAmountPerUnit: 1, unitsInPacket: 25, tags: ['Grains','Loose'] },
]

async function post(url, body) {
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  if (!res.ok) throw new Error(`POST ${url} failed: ${res.status}`)
  return res.json()
}

async function run() {
  const base = 'http://localhost:3005'
  const results = []
  for (const p of products) {
    try {
      const created = await post(`${base}/api/products`, p)
      results.push({ name: created.name, id: created.id, tags: created.tags })
    } catch (err) {
      results.push({ name: p.name, error: String(err) })
    }
  }
  console.table(results)
}

run()