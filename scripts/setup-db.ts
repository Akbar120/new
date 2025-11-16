import dotenv from 'dotenv'
dotenv.config({ path: '.env.local' })
import { neon } from "@neondatabase/serverless"

const sql = neon(process.env.NEON_DATABASE_URL!)

async function setupDatabase() {
  try {
    console.log("Starting database setup...")

    // Create tables
    await sql`
      CREATE TABLE IF NOT EXISTS products (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        buying_price DECIMAL(10, 2) NOT NULL,
        selling_price DECIMAL(10, 2) NOT NULL,
        current_stock INT NOT NULL DEFAULT 0,
        description TEXT,
        image TEXT,
        loose_amount_per_unit INT,
        is_loose_product BOOLEAN DEFAULT false,
        units_in_packet INT DEFAULT 100,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `
    console.log("✓ Products table created")

    await sql`
      CREATE TABLE IF NOT EXISTS sales (
        id SERIAL PRIMARY KEY,
        product_id INT NOT NULL REFERENCES products(id),
        product_name VARCHAR(255) NOT NULL,
        quantity INT NOT NULL,
        sale_price DECIMAL(10, 2) NOT NULL,
        cost_price DECIMAL(10, 2) NOT NULL,
        sale_date DATE NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `
    console.log("✓ Sales table created")

    await sql`
      CREATE TABLE IF NOT EXISTS billing_records (
        id SERIAL PRIMARY KEY,
        bill_number VARCHAR(255) NOT NULL UNIQUE,
        date DATE NOT NULL,
        total_amount DECIMAL(10, 2) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `
    console.log("✓ Billing records table created")

    await sql`
      CREATE TABLE IF NOT EXISTS billing_items (
        id SERIAL PRIMARY KEY,
        billing_record_id INT NOT NULL REFERENCES billing_records(id) ON DELETE CASCADE,
        product_id INT NOT NULL REFERENCES products(id),
        product_name VARCHAR(255) NOT NULL,
        quantity INT NOT NULL,
        loose_quantity INT DEFAULT 0,
        amount_per_unit DECIMAL(10, 2) NOT NULL,
        total_amount DECIMAL(10, 2) NOT NULL,
        is_loose_product BOOLEAN DEFAULT false,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `
    console.log("✓ Billing items table created")

    // Create indexes (run separately; Neon disallows multiple statements per query)
    await sql`CREATE INDEX IF NOT EXISTS idx_sales_product_id ON sales(product_id)`
    await sql`CREATE INDEX IF NOT EXISTS idx_sales_sale_date ON sales(sale_date)`
    await sql`CREATE INDEX IF NOT EXISTS idx_billing_items_billing_record_id ON billing_items(billing_record_id)`
    await sql`CREATE INDEX IF NOT EXISTS idx_billing_records_date ON billing_records(date)`
    console.log("✓ Indexes created")

    // Insert initial products data
    await sql`
      INSERT INTO products (name, buying_price, selling_price, current_stock, loose_amount_per_unit, is_loose_product, units_in_packet) VALUES
      ('Concord M (Bandle)', 395, 474.0, 47, 50, true, 100),
      ('Concord L (Bandle)', 395, 474.0, 27, 60, true, 100),
      ('Extra Care Pad Standard', 140, 168.0, 33, 10, false, 100),
      ('Drona Bag', 420, 504.0, 28, 50, false, 100),
      ('Mi Garbage L (Bag)', 900, 1080.0, 7, 30, false, 100),
      ('Chamki Panni 20 kg', 60, 72.0, 5, 1, false, 100),
      ('Clear Container 150 ml (Box)', 1000, 1200.0, 4, 100, false, 100),
      ('Clear Container 100 ml (Pkt)', 180, 216.0, 28, 50, false, 100),
      ('Zip Lock Pouch 10*14', 250, 300.0, 14, 100, false, 100),
      ('Zip Lock Pouch 8*12', 130, 156.0, 28, 100, false, 100),
      ('Zip Lock Pouch 7*10', 110, 132.0, 15, 100, false, 100),
      ('Silver Pouch 8*10', 150, 180.0, 12, 100, false, 100),
      ('Silver Pouch 7*9', 68, 81.6, 17, 100, false, 100),
      ('Tuffa Spoon Strong', 45, 54.0, 59, 100, false, 100),
      ('Bullet Spoon Standard', 39, 46.8, 65, 100, false, 100),
      ('Auto (Shipping)', 400, 400, 1, 1, false, 100)
      ON CONFLICT DO NOTHING
    `
    console.log("✓ Initial products inserted")

    console.log("Database setup completed successfully!")
  } catch (error) {
    console.error("Database setup failed:", error)
    process.exit(1)
  }
}

setupDatabase()
