const app = require('./app');
const { port, dbPath } = require('./config/env');
const { closeDb } = require('./config/database');

const server = app.listen(port, () => {
  console.log('==============================================================');
  console.log('  AI-Based Career Roadmap Generator — Backend API');
  console.log(`  Server URL   : http://localhost:${port}`);
  console.log(`  Health Check : http://localhost:${port}/api/health`);
  console.log(`  SQLite DB    : ${dbPath}`);
  console.log('==============================================================');
});

function gracefulShutdown(signal) {
  console.log(`\nReceived ${signal}. Closing server and SQLite database...`);
  server.close(() => {
    closeDb();
    process.exit(0);
  });
}

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
