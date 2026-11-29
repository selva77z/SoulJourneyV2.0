import { createRequire } from 'module';
import type Database from 'better-sqlite3';
import { drizzle, type BetterSQLite3Database } from 'drizzle-orm/better-sqlite3';
import * as schema from "@shared/schema-sqlite";

// SQLite for local development. Opened lazily on first use, so environments
// that use another data layer (Netlify Blobs, Firestore) never touch local.db.
let sqlite: Database.Database | undefined;
let instance: BetterSQLite3Database<typeof schema> | undefined;

function getDb() {
  if (!instance) {
    // Loaded on demand so serverless bundles never need the native module.
    const require = createRequire(import.meta.url);
    const BetterSqlite3 = require('better-sqlite3') as typeof Database;
    sqlite = new BetterSqlite3('local.db');
    instance = drizzle(sqlite, { schema });
  }
  return instance;
}

export const db = new Proxy({} as BetterSQLite3Database<typeof schema>, {
  get(_target, prop) {
    const real = getDb() as any;
    const value = real[prop];
    return typeof value === 'function' ? value.bind(real) : value;
  },
});

// For compatibility with the existing app structure
export const pool = {
  end: () => sqlite?.close()
};
