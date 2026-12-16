import { initDb, closeDb } from './index.js';
import { runMigrations } from './migrate.js';

async function main() {
  await initDb();
  await runMigrations();
  console.log('Migrations applied successfully.');
  await closeDb();
}

main().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
