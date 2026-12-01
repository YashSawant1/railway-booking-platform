import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

async function main() {
  const stations = [
    { code: 'CSMT', name: 'Chhatrapati Shivaji Maharaj Terminus', city: 'Mumbai', state: 'Maharashtra' },
    { code: 'PUNE', name: 'Pune Junction', city: 'Pune', state: 'Maharashtra' },
    { code: 'SUR', name: 'Solapur', city: 'Solapur', state: 'Maharashtra' },
    { code: 'NGP', name: 'Nagpur Junction', city: 'Nagpur', state: 'Maharashtra' },
    { code: 'BCT', name: 'Mumbai Central', city: 'Mumbai', state: 'Maharashtra' }
  ];
  for (const s of stations) await prisma.station.upsert({ where: { code: s.code }, update: s, create: s });

  const email = process.env.ADMIN_EMAIL ?? 'admin@example.com';
  const mobile = process.env.ADMIN_MOBILE ?? '+919999999999';
  const password = process.env.ADMIN_PASSWORD ?? 'ChangeMe123!';
  await prisma.user.upsert({
    where: { email },
    update: { role: 'ADMIN' },
    create: {
      fullName: 'Platform Administrator', email, mobile,
      passwordHash: await argon2.hash(password),
      role: 'ADMIN', emailVerified: true, mobileVerified: true
    }
  });

  const exists = await prisma.train.findUnique({ where: { number: '11007' } });
  if (!exists) {
    const source = await prisma.station.findUniqueOrThrow({ where: { code: 'CSMT' } });
    const destination = await prisma.station.findUniqueOrThrow({ where: { code: 'PUNE' } });
    await prisma.train.create({
      data: {
        number: '11007', name: 'Deccan Express', runsOn: ['MON','TUE','WED','THU','FRI','SAT','SUN'],
        route: { create: {
          sourceId: source.id, destinationId: destination.id, distanceKm: 192,
          stops: { create: [
            { stationId: source.id, sequence: 1, departure: '07:00' },
            { stationId: destination.id, sequence: 2, arrival: '10:25' }
          ]}
        }},
        classes: { create: [
          { code: 'CC', name: 'AC Chair Car', farePaise: 66500, capacity: 78 },
          { code: '2S', name: 'Second Sitting', farePaise: 13500, capacity: 120 }
        ]}
      }
    });
  }
  console.log('Seed complete. Admin:', email);
}

main().finally(() => prisma.$disconnect());
