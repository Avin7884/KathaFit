import { live, type Order } from './payments';

function database() {
  const { DatabaseSync } = process.getBuiltinModule('node:sqlite') as typeof import('node:sqlite');
  const db = new DatabaseSync(live ? 'orders-live.sqlite' : 'orders-test.sqlite');
  db.exec(`PRAGMA busy_timeout=3000;
    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY, owner TEXT NOT NULL, wallet TEXT NOT NULL, item TEXT NOT NULL,
      price INTEGER NOT NULL, pidx TEXT UNIQUE, receipt TEXT, created TEXT DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(wallet, receipt)
    )`);
  return db;
}

export function save(owner: string, order: Order) {
  const db = database();
  try {
    db.prepare('INSERT INTO orders (owner,id,wallet,item,price,pidx) VALUES (?,?,?,?,?,?)')
      .run(owner, order.id, order.wallet, order.item, order.price, order.pidx);
  } finally { db.close(); }
}

export function historyFor(owner: string) {
  const db = database();
  try {
    return db.prepare('SELECT * FROM orders WHERE owner=? ORDER BY rowid DESC').all(owner) as Order[];
  } finally { db.close(); }
}

export function confirm(owner: string, id: string, receipt: string) {
  const db = database();
  try {
    db.prepare('UPDATE orders SET receipt=? WHERE owner=? AND id=? AND receipt IS NULL').run(receipt, owner, id);
  } finally { db.close(); }
}
