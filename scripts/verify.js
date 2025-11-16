async function get(url) {
  const res = await fetch(url)
  return { ok: res.ok, status: res.status, data: res.ok ? await res.json() : await res.text() }
}

async function run() {
  const base = 'http://localhost:3005'
  const endpoints = [
    `${base}/api/products`,
    `${base}/api/sales`,
    `${base}/api/billing`,
    `${base}/api/tags`,
  ]
  const results = []
  for (const url of endpoints) {
    const r = await get(url)
    const info = Array.isArray(r.data) ? `items=${r.data.length}` : typeof r.data
    results.push({ url, ok: r.ok, status: r.status, info })
  }
  console.table(results)

  const products = (await get(`${base}/api/products`)).data
  const hasTags = products.some(p => Array.isArray(p.tags) && p.tags.length > 0)
  console.log('Products with tags:', hasTags ? 'YES' : 'NO')
}

run()