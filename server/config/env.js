const path = require('path');
const crypto = require('crypto');
const dotenv = require('dotenv');

// Load .env from server directory or project root
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const port = Number(process.env.PORT) || 5000;
const nodeEnv = process.env.NODE_ENV || 'development';
const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
const jwtExpiresIn = process.env.JWT_EXPIRES_IN || '7d';

// Generate an ephemeral secret only for local dev if JWT_SECRET is not provided.
let jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) {
  if (nodeEnv === 'production') {
    throw new Error('JWT_SECRET environment variable must be set in production.');
  }
  jwtSecret = 'dev_only_local_secret_' + crypto.createHash('sha256').update(__dirname).digest('hex').slice(0, 32);
  console.warn('[config] JWT_SECRET not set in .env — using deterministic local development secret.');
}

const rawDbPath = process.env.DB_PATH || './database/career_roadmap.db';
const dbPath = path.isAbsolute(rawDbPath)
  ? rawDbPath
  : path.resolve(__dirname, '..', rawDbPath);

module.exports = {
  port,
  nodeEnv,
  clientUrl,
  jwtSecret,
  jwtExpiresIn,
  dbPath,
};
