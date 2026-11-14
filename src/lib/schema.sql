-- admins
CREATE TABLE IF NOT EXISTS admins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- clients
CREATE TABLE IF NOT EXISTS clients (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  phone TEXT,
  address TEXT,
  credit_limit_cents INTEGER NOT NULL CHECK (credit_limit_cents >= 0),
  public_token TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- purchases
CREATE TABLE IF NOT EXISTS purchases (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  client_id INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  description TEXT DEFAULT 'Compra',
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
  purchased_on TEXT NOT NULL,       -- YYYY-MM-DD
  due_on TEXT NOT NULL,             -- YYYY-MM-DD
  limit_override INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- payments
CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  client_id INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
  paid_on TEXT NOT NULL,            -- YYYY-MM-DD
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- payment_allocations
CREATE TABLE IF NOT EXISTS payment_allocations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  payment_id INTEGER NOT NULL REFERENCES payments(id) ON DELETE CASCADE,
  purchase_id INTEGER NOT NULL REFERENCES purchases(id) ON DELETE CASCADE,
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
  UNIQUE (payment_id, purchase_id)
);

CREATE INDEX IF NOT EXISTS idx_purchases_client_id_purchased_on ON purchases(client_id, purchased_on);
CREATE INDEX IF NOT EXISTS idx_purchases_client_id_due_on ON purchases(client_id, due_on);
CREATE INDEX IF NOT EXISTS idx_payments_client_id_paid_on ON payments(client_id, paid_on);
CREATE INDEX IF NOT EXISTS idx_payment_allocations_purchase_id ON payment_allocations(purchase_id);
