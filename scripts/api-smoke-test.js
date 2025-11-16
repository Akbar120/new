/* Simple API smoke test for local dev */
const endpoints = [
  { method: 'GET', url: 'http://localhost:3005/api/products' },
  { method: 'GET', url: 'http://localhost:3005/api/sales' },
  { method: 'GET', url: 'http://localhost:3005/api/billing' },
]

async function run() {
  const results = []
  for (const ep of endpoints) {
    try {
      const res = await fetch(ep.url, { method: ep.method })
      const ok = res.ok
      const status = res.status
      let info = ''
      try {
        const body = await res.json()
        info = Array.isArray(body) ? `items=${body.length}` : Object.keys(body).join(',')
      } catch (_) {}
      results.push({ url: ep.url, status, ok, info })
    } catch (err) {
      results.push({ url: ep.url, status: 0, ok: false, error: String(err) })
    }
  }
  console.table(results)
}

run()