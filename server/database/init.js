const fs = require('fs');
const path = require('path');
const { getDb } = require('../config/database');

function initializeDatabase() {
  const db = getDb();
  const schemaPath = path.join(__dirname, 'schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');
  db.exec(schemaSql);
  return db;
}

if (require.main === module) {
  initializeDatabase();
  console.log('SQLite database schema initialized successfully.');
}

module.exports = { initializeDatabase };
