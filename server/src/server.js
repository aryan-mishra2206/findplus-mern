import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';

async function start() {
  await connectDB();
  const app = createApp();
  const server = app.listen(env.port, () => console.log(`[server] Find+Doctor API running on http://localhost:${env.port} (${env.nodeEnv})`));

  const shutdown = (sig) => {
    console.log(`\n[server] ${sig} received, shutting down...`);
    server.close(() => process.exit(0));
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start().catch(() => process.exit(1));
