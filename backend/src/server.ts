import { createApp } from './app.js';
import { env } from './config/env.js';
import { getDbMode, initDb } from './db/index.js';
import { runMigrations } from './db/migrate.js';
import { seedDatabase } from './db/seed.js';

const app = createApp();

async function bootstrap() {
  await initDb();
  await runMigrations();
  await seedDatabase();

  app.listen(env.port, () => {
    console.log(
      `[PresiFix API] Listening on http://localhost:${env.port} (db=${getDbMode()})`
    );
  });
}

if (!process.env.VERCEL) {
  bootstrap().catch((err) => {
    console.error('Failed to start FacilityFlow API:', err);
    process.exit(1);
  });
}

export default app;
