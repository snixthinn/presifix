import { initDb, closeDb } from './index.js';
import { runMigrations } from './migrate.js';
import { seedDatabase } from './seed.js';

async function main() {
  await initDb();
  await runMigrations();
  await seedDatabase();
  console.log('Database seeded successfully.');
  await closeDb();
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
