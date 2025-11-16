# API Reference

## Products
- `GET /api/products` — List products
- `POST /api/products` — Create product
- `GET /api/products/:id` — Get product
- `PUT /api/products/:id` — Update product
- `DELETE /api/products/:id` — Delete product

## Sales
- `GET /api/sales` — List sales; supports `month` query (`YYYY-MM`)
- `POST /api/sales` — Create sale

## Billing
- `GET /api/billing` — List billing records; supports `date` query (`YYYY-MM-DD`)
- `POST /api/billing` — Create billing record and items

## Error Handling
- 404: Not Found for invalid product IDs
- 500: Server errors with JSON `{ error: string }`
- Client uses retries for 5xx and network errors with backoff and user notifications

## Auth
- Endpoints are currently unauthenticated in local dev; production should add authentication middleware.