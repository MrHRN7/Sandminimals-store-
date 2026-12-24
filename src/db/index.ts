import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool, type PoolConfig } from 'pg';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: Pool | undefined;
}

function shouldUseSsl(connectionString?: string, host?: string): boolean {
  const flag = process.env['SQL_SSL']?.trim().toLowerCase();
  if (flag === 'true' || flag === '1' || flag === 'require') return true;
  if (flag === 'false' || flag === '0' || flag === 'disable') return false;

  const target = connectionString || host || '';
  if (!target) return false;
  if (target.includes('sslmode=disable')) return false;
  if (target.includes('sslmode=require')) return true;
  if (target.includes('localhost') || target.includes('127.0.0.1')) return false;
  return Boolean(process.env['VERCEL']);
}

function buildPoolConfig(): PoolConfig {
  const connectionString =
    process.env['DATABASE_URL']?.trim() ||
    process.env['POSTGRES_URL']?.trim() ||
    undefined;

  const maxConnections = process.env['VERCEL'] ? 3 : 10;

  if (connectionString) {
    return {
      connectionString,
      ssl: shouldUseSsl(connectionString) ? { rejectUnauthorized: false } : false,
      max: maxConnections,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 15000,
    };
  }

  const host = process.env['SQL_HOST'];
  const port = process.env['SQL_PORT'] ? Number(process.env['SQL_PORT']) : undefined;

  return {
    host,
    ...(port && Number.isFinite(port) ? { port } : {}),
    user: process.env['SQL_USER'],
    password: process.env['SQL_PASSWORD'],
    database: process.env['SQL_DB_NAME'],
    ssl: shouldUseSsl(undefined, host) ? { rejectUnauthorized: false } : false,
    max: maxConnections,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 15000,
  };
}

export const createPool = () => {
  if (!global._postgresPool) {
    global._postgresPool = new Pool(buildPoolConfig());

    global._postgresPool.on('error', (err) => {
      console.error('Unexpected error on idle SQL pool client:', err);
    });
  }
  return global._postgresPool;
};

const pool = createPool();
export const db = drizzle(pool, { schema });
