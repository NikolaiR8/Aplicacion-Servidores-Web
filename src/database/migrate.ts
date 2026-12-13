import { AppDataSource } from './data-source.js';

async function runMigrations(): Promise<void> {
  const command = process.argv[2] ?? 'run';
  await AppDataSource.initialize();
  try {
    if (command === 'show') {
      const hasPending = await AppDataSource.showMigrations();
      console.log(
        hasPending
          ? 'Pending migrations detected.'
          : 'All migrations have been executed.',
      );
    } else if (command === 'revert') {
      await AppDataSource.undoLastMigration();
      console.log('Reverted last migration.');
    } else {
      const executed = await AppDataSource.runMigrations();
      console.log(
        executed.length > 0
          ? `Executed ${executed.length} migration(s): ${executed.map((m) => m.name).join(', ')}`
          : 'No pending migrations.',
      );
    }
  } finally {
    await AppDataSource.destroy();
  }
}

runMigrations().catch((error) => {
  console.error('Migration command failed:', error);
  process.exit(1);
});
