import { neon } from "@neondatabase/serverless"

const connString = process.env.NEON_DATABASE_URL
if (!connString) {
  // Avoid leaking secrets; throw generic error if missing
  throw new Error("Database connection string is not configured")
}

const sql = neon(connString)

async function withSqlRetry<T>(cb: () => Promise<T>, attempts = 4, baseDelayMs = 300): Promise<T> {
  let lastErr: any = null
  for (let i = 0; i < attempts; i++) {
    try {
      return await cb()
    } catch (err: any) {
      lastErr = err
      const delay = baseDelayMs * Math.pow(2, i)
      await new Promise((r) => setTimeout(r, delay))
    }
  }
  throw lastErr
}

export { sql, withSqlRetry }
