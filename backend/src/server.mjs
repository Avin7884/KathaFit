import { PrismaClient } from '@prisma/client';
import { config, requireConfig } from './config.mjs';
import { createApp } from './app.mjs';

requireConfig();
const prisma = new PrismaClient();
try {
  await prisma.$connect();
  const app = createApp({ prisma, config });
  const server = app.listen(config.port, config.host, () => {
    console.log('KathaFit API listening on http://' + config.host + ':' + config.port);
  });
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    }));
  }
} catch {
  console.error('Cannot connect to PostgreSQL. Check DATABASE_URL and run the Prisma migration.');
  await prisma.$disconnect();
  process.exitCode = 1;
}
