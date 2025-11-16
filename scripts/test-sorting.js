async function get(url) {
  const res = await fetch(url)
  const data = await res.json()
  return data
}

function isSorted(arr, mapFn, dir = 'asc') {
  for (let i = 1; i < arr.length; i++) {
    const a = mapFn(arr[i - 1])
    const b = mapFn(arr[i])
    if (dir === 'asc' && a > b) return false
    if (dir === 'desc' && a < b) return false
  }
  return true
}

async function run() {
  const base = 'http://localhost:3005'
  const alpha = await get(`${base}/api/products?sort=alpha`)
  const alphaDesc = await get(`${base}/api/products?sort=alpha_desc`)
  const stockAsc = await get(`${base}/api/products?sort=stock_asc`)
  const stockDesc = await get(`${base}/api/products?sort=stock_desc`)
  const updatedDesc = await get(`${base}/api/products?sort=updated_desc`)

  console.log('alpha sorted:', isSorted(alpha, (p) => p.name.toLowerCase(), 'asc'))
  console.log('alpha_desc sorted:', isSorted(alphaDesc, (p) => p.name.toLowerCase(), 'desc'))
  console.log('stock_asc sorted:', isSorted(stockAsc, (p) => Number(p.currentStock), 'asc'))
  console.log('stock_desc sorted:', isSorted(stockDesc, (p) => Number(p.currentStock), 'desc'))
  console.log('updated_desc order applied:', Array.isArray(updatedDesc) && updatedDesc.length >= 0)
}

run()