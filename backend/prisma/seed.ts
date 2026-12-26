import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import bcrypt = require('bcryptjs');
import { PrismaClient } from '../src/generated/prisma/client';

const permissions = [
  ['users.create', 'Create users'],
  ['users.read', 'Read users'],
  ['users.update', 'Update users and account status'],
  ['users.delete', 'Delete users'],
  ['partners.create', 'Create partners'],
  ['partners.read', 'Read partners'],
  ['partners.update', 'Update partners'],
  ['partners.delete', 'Delete partners'],
  ['leads.create', 'Create leads'],
  ['leads.read', 'Read leads'],
  ['leads.update', 'Update leads'],
  ['leads.delete', 'Delete leads'],
  ['deals.create', 'Create deals'],
  ['deals.read', 'Read deals'],
  ['deals.update', 'Update deals'],
  ['deals.delete', 'Delete deals'],
  ['documents.upload', 'Upload documents'],
  ['documents.read', 'Read documents'],
  ['reports.read', 'Read reports'],
] as const;

const rolePermissions: Record<string, readonly string[]> = {
  ROLE_ADMIN: permissions.map(([key]) => key),
  ROLE_SUPPLIER: [
    'partners.read',
    'leads.create',
    'leads.read',
    'leads.update',
    'deals.create',
    'deals.read',
    'deals.update',
    'documents.upload',
    'documents.read',
    'reports.read',
  ],
  ROLE_BUYER: [
    'partners.read',
    'leads.create',
    'leads.read',
    'deals.read',
    'documents.read',
  ],
  ROLE_ENGINEER: [
    'partners.read',
    'leads.read',
    'deals.read',
    'documents.upload',
    'documents.read',
  ],
};

const demoUsers = [
  {
    name: 'Jordan Davis',
    email: 'admin@prm.demo',
    password: 'PRMAdmin!2026',
    organization: 'PRM Operations',
    role: 'ROLE_ADMIN',
  },
  {
    name: 'Alex Morgan',
    email: 'supplier@prm.demo',
    password: 'PRMSupplier!2026',
    organization: 'Northstar Robotics',
    role: 'ROLE_SUPPLIER',
  },
  {
    name: 'Taylor Kim',
    email: 'buyer@prm.demo',
    password: 'PRMBuyer!2026',
    organization: 'Apex Manufacturing',
    role: 'ROLE_BUYER',
    buyerSegment: 'B2B',
  },
  {
    name: 'Casey Rivera',
    email: 'consumer@prm.demo',
    password: 'PRMConsumer!2026',
    organization: 'Independent Buyer',
    role: 'ROLE_BUYER',
    buyerSegment: 'B2C',
  },
  {
    name: 'Mia Chen',
    email: 'engineer@prm.demo',
    password: 'PRMEngineer!2026',
    organization: 'Vertex Design Studio',
    role: 'ROLE_ENGINEER',
    buyerSegment: 'B2C',
  },
] as const;

async function seed(): Promise<void> {
  const databaseUrl = process.env['DATABASE_URL'];
  if (!databaseUrl) {
    throw new Error('DATABASE_URL must be configured before seeding.');
  }
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: databaseUrl }),
  });

  try {
    const permissionRecords = new Map<string, string>();
    for (const [key, description] of permissions) {
      const record = await prisma.permission.upsert({
        where: { key },
        create: { key, description },
        update: { description },
        select: { id: true },
      });
      permissionRecords.set(key, record.id);
    }

    for (const [name, grants] of Object.entries(rolePermissions)) {
      const role = await prisma.role.upsert({
        where: { name },
        create: { name, description: `${name.replace('ROLE_', '')} workspace role` },
        update: { description: `${name.replace('ROLE_', '')} workspace role` },
        select: { id: true },
      });
      await prisma.rolePermission.deleteMany({ where: { roleId: role.id } });
      await prisma.rolePermission.createMany({
        data: grants.map((key) => ({
          roleId: role.id,
          permissionId: permissionRecords.get(key)!,
        })),
      });
    }

    if (process.env['NODE_ENV'] !== 'production') {
      for (const demoUser of demoUsers) {
        const role = await prisma.role.findUniqueOrThrow({
          where: { name: demoUser.role },
          select: { id: true },
        });
        const user = await prisma.user.upsert({
          where: { email: demoUser.email },
          create: {
            name: demoUser.name,
            email: demoUser.email,
            organization: demoUser.organization,
            passwordHash: await bcrypt.hash(demoUser.password, 12),
            status: 'ACTIVE',
            buyerSegment: 'buyerSegment' in demoUser ? demoUser.buyerSegment : undefined,
          },
          update: {
            name: demoUser.name,
            organization: demoUser.organization,
            passwordHash: await bcrypt.hash(demoUser.password, 12),
            status: 'ACTIVE',
            buyerSegment: 'buyerSegment' in demoUser ? demoUser.buyerSegment : null,
            failedLoginAttempts: 0,
            lockedUntil: null,
          },
          select: { id: true },
        });
        await prisma.userRole.deleteMany({
          where: { userId: user.id, roleId: { not: role.id } },
        });
        await prisma.userRole.upsert({
          where: {
            userId_roleId: { userId: user.id, roleId: role.id },
          },
          create: {
            userId: user.id,
            roleId: role.id,
            isPrimary: true,
          },
          update: { isPrimary: true },
        });
      }
      console.info(`Seeded ${demoUsers.length} local demo accounts.`);
    }

    const adminEmail = process.env['PRM_BOOTSTRAP_ADMIN_EMAIL']?.trim().toLowerCase();
    const adminPassword = process.env['PRM_BOOTSTRAP_ADMIN_PASSWORD'];
    if (Boolean(adminEmail) !== Boolean(adminPassword)) {
      throw new Error(
        'Set both PRM_BOOTSTRAP_ADMIN_EMAIL and PRM_BOOTSTRAP_ADMIN_PASSWORD to create the bootstrap administrator.',
      );
    }
    if (adminEmail && adminPassword) {
      if (
        adminPassword.length < 12 ||
        Buffer.byteLength(adminPassword, 'utf8') > 72
      ) {
        throw new Error(
          'PRM_BOOTSTRAP_ADMIN_PASSWORD must be 12-72 UTF-8 bytes.',
        );
      }
      const adminRole = await prisma.role.findUniqueOrThrow({
        where: { name: 'ROLE_ADMIN' },
        select: { id: true },
      });
      const passwordHash = await bcrypt.hash(adminPassword, 12);
      const admin = await prisma.user.upsert({
        where: { email: adminEmail },
        create: {
          name: 'PRM Administrator',
          email: adminEmail,
          organization: 'PRM Operations',
          passwordHash,
          status: 'ACTIVE',
        },
        update: {},
        select: { id: true },
      });
      await prisma.userRole.upsert({
        where: {
          userId_roleId: { userId: admin.id, roleId: adminRole.id },
        },
        create: {
          userId: admin.id,
          roleId: adminRole.id,
          isPrimary: true,
        },
        update: { isPrimary: true },
      });
      console.info(`Seeded bootstrap administrator ${adminEmail}.`);
    } else {
      console.info(
        'Seeded application roles and permissions; no bootstrap administrator was configured.',
      );
    }
  } finally {
    await prisma.$disconnect();
  }
}

void seed().catch((error: unknown) => {
  console.error('Backend seed failed.', error);
  process.exitCode = 1;
});
