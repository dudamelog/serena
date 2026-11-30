import 'dotenv/config';
import mysql from 'mysql2/promise';

const databaseUrlValue = process.env.DATABASE_URL;

if (!databaseUrlValue) {
  throw new Error('DATABASE_URL is not set. Copy server/.env.example to server/.env and configure it.');
}

const databaseUrl = new URL(databaseUrlValue);

if (databaseUrl.protocol !== 'mysql:') {
  throw new Error(`DATABASE_URL must use the mysql protocol, received ${databaseUrl.protocol}`);
}

const databaseName = decodeURIComponent(databaseUrl.pathname.slice(1));

if (!databaseName || databaseName.includes('/')) {
  throw new Error('DATABASE_URL must include exactly one database name.');
}

const connection = await mysql.createConnection({
  host: databaseUrl.hostname,
  port: databaseUrl.port ? Number(databaseUrl.port) : 3306,
  user: decodeURIComponent(databaseUrl.username),
  password: decodeURIComponent(databaseUrl.password),
  allowPublicKeyRetrieval: ['localhost', '127.0.0.1', '::1'].includes(databaseUrl.hostname),
});

try {
  const escapedDatabaseName = databaseName.replaceAll('`', '``');
  await connection.query(
    `CREATE DATABASE IF NOT EXISTS \`${escapedDatabaseName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
  );
  console.log(`Database ${databaseName} is ready.`);
} finally {
  await connection.end();
}
