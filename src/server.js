// Entry point: load config, then start listening.
const env = require('./config/env');
const app = require('./app');
const gameplayTimeoutWorker = require('./services/gameplay-timeout-worker');

// Express 5 hands a start-up failure (for example, port already in use)
// to this callback as "error", so we must check it before claiming success.
const server = app.listen(env.port, (error) => {
  if (error) {
    console.error(`Could not start the API: ${error.message}`);
    process.exit(1);
  }
  gameplayTimeoutWorker.start();
  console.log(`API listening on http://localhost:${env.port}/api/v1`);
});

function shutdown() {
  gameplayTimeoutWorker.stop();
  server.close();
}

process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
