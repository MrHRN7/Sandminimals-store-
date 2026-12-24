import { defineConfig } from 'drizzle-kit';
import * as dotenv from 'dotenv';

dotenv.config();

const connectionString =
  process.env['DATABASE_URL']?.trim() ||
  process.env['POSTGRES_URL']?.trim() ||
  undefined;

function resolveDbCredentials() {
  if (connectionString) {
    const disableSsl =
      process.env['SQL_SSL']?.trim().toLowerCase() === 'false' ||
      connectionString.includes('sslmode=disable') ||
      connectionString.includes('localhost') ||
      connectionString.includes('127.0.0.1');

    return {
      url: connectionString,
      ssl: disableSsl ? false : ('require' as const),
    };
  }

  const sqlHost = process.env['SQL_HOST'];
  const sqlDbName = process.env['SQL_DB_NAME'];
  const user = process.env['SQL_ADMIN_USER'] || process.env['SQL_USER'];
  const password = process.env['SQL_ADMIN_PASSWORD'] || process.env['SQL_PASSWORD'];

  if (!sqlHost) throw new Error('DATABASE_URL or SQL_HOST must be set in environment variables.');
  if (!sqlDbName) throw new Error('DATABASE_URL or SQL_DB_NAME must be set in environment variables.');
  if (!user) throw new Error('DATABASE_URL or SQL_ADMIN_USER must be set in environment variables.');
  if (!password) throw new Error('DATABASE_URL or SQL_ADMIN_PASSWORD must be set in environment variables.');

  const port = process.env['SQL_PORT'] ? Number(process.env['SQL_PORT']) : undefined;
  const useSsl = process.env['SQL_SSL']?.trim().toLowerCase() === 'true';

  return {
    host: sqlHost,
    ...(port && Number.isFinite(port) ? { port } : {}),
    user,
    password,
    database: sqlDbName,
    ssl: useSsl ? ('require' as const) : false,
  };
}

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  schemaFilter: ['public'],
  dbCredentials: resolveDbCredentials(),
  verbose: true,
});
