import { PrismaClient } from '@prisma/client';
import { config } from './config.mjs';
import { registrationSchema, hashPassword } from './auth.mjs';

const result = registrationSchema.safeParse({
  name: process.env.ADMIN_NAME || 'KathaFit Admin',
  email: process.env.ADMIN_EMAIL,
  password: process.env.ADMIN_PASSWORD
});
if (!config.databaseUrl || !result.success || result.data.password.length < 12) {
  console.error('Set DATABASE_URL, ADMIN_EMAIL and an ADMIN_PASSWORD of at least 12 characters.');
  process.exit(1);
}
const prisma = new PrismaClient();
try {
  const { name, email, password } = result.data;
  await prisma.user.create({
    data: { name, email, role: 'ADMIN', passwordHash: await hashPassword(password) }
  });
  console.log('Admin created successfully.');
} catch (error) {
  console.error(error?.code === 'P2002' ? 'This email already exists; no account was changed.' : 'Could not create admin.');
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
