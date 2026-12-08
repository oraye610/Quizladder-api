// Loads .env once and fails fast when a required key is missing.
require('dotenv').config({ quiet: true });

const nodeEnv = process.env.NODE_ENV || 'development';
const DB_REQUIRED = [
  'DB_HOST',
  'DB_PORT',
  'DB_NAME',
  'DB_USER',
  'DB_PASSWORD',
];
const REQUIRED = [
  'HUB_API_KEY',
  'JWT_SECRET',
  'CORS_ORIGINS',
];
const databaseUrl = nodeEnv === 'test'
  ? process.env.TEST_DATABASE_URL
  : process.env.DATABASE_URL;
const missing = [
  ...REQUIRED.filter((key) => !process.env[key]),
  ...(databaseUrl ? [] : DB_REQUIRED.filter((key) => !process.env[key])),
];

if (
  nodeEnv === 'test' &&
  process.env.DATABASE_URL &&
  !process.env.TEST_DATABASE_URL &&
  DB_REQUIRED.some((key) => !process.env[key])
) {
  throw new Error(
    'NODE_ENV=test will not use DATABASE_URL. Set TEST_DATABASE_URL or configure all DB_* keys to use the isolated DB_NAME_test database.'
  );
}

if (missing.length > 0) {
  throw new Error(
    `Missing required .env keys: ${missing.join(', ')}. ` +
      'Copy .env.example to .env and fill in your own values.'
  );
}

function databaseNameFromUrl(url) {
  if (!url) return undefined;
  return decodeURIComponent(new URL(url).pathname.replace(/^\/+/, ''));
}

const databaseName = databaseUrl
  ? databaseNameFromUrl(databaseUrl)
  : nodeEnv === 'test' && !process.env.DB_NAME.endsWith('_test')
    ? `${process.env.DB_NAME}_test`
    : process.env.DB_NAME;

if (databaseUrl && !databaseName) {
  throw new Error('The configured PostgreSQL URL must include a database name.');
}

if (
  nodeEnv === 'test' &&
  process.env.TEST_DATABASE_URL &&
  (!databaseName || !databaseName.endsWith('_test'))
) {
  throw new Error('TEST_DATABASE_URL must point to a database whose name ends in _test.');
}

module.exports = {
  nodeEnv,
  port: Number(process.env.PORT) || 3001,
  hubApiKey: process.env.HUB_API_KEY,
  corsOrigins: process.env.CORS_ORIGINS,
  bcryptRounds: 10,
  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN || '1h',
  },
  db: {
    url: databaseUrl,
    ssl: process.env.DB_SSL === 'true',
    host: process.env.DB_HOST,
    port: process.env.DB_PORT ? Number(process.env.DB_PORT) : undefined,
    name: databaseName,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
  },
};
