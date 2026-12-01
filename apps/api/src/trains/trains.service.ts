import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class TrainsService {
  constructor(private prisma: PrismaClient) {}

  async stations(q = '') {
    return this.prisma.station.findMany({
      where: q ? { OR: [{ name: { contains: q, mode: 'insensitive' } }, { code: { contains: q, mode: 'insensitive' } }, { city: { contains: q, mode: 'insensitive' } }] } : {},
      orderBy: { name: 'asc' }, take: 30,
    });
  }

  async search(from: string, to: string, date: string) {
    const journeyDate = new Date(`${date}T00:00:00.000Z`);
    if (!from || !to || from === to || Number.isNaN(journeyDate.getTime())) {
      throw new BadRequestException('Valid source, destination and journey date are required.');
    }
    const dayCodes = ['SUN','MON','TUE','WED','THU','FRI','SAT'];
    const runDay = dayCodes[journeyDate.getUTCDay()];
    const routes = await this.prisma.trainRoute.findMany({
      where: { source: { code: from.toUpperCase() }, destination: { code: to.toUpperCase() }, train: { active: true, runsOn: { has: runDay } } },
      include: {
        train: { include: { classes: { include: { inventory: { where: { journeyDate } } } } } },
        source: true, destination: true,
      },
    });
    return routes.map(route => ({
      train: route.train,
      source: route.source,
      destination: route.destination,
      classes: route.train.classes.map(c => {
        const inv = c.inventory[0];
        return {
          id: c.id, code: c.code, name: c.name, farePaise: c.farePaise,
          available: inv ? Math.max(0, inv.totalSeats - inv.bookedSeats - inv.reservedSeats) : c.capacity,
          inventoryId: inv?.id ?? null,
        };
      }),
    }));
  }

  async createTrain(userRole: string, input: any) {
    if (userRole !== 'ADMIN') throw new BadRequestException('Admin role required.');
    const source = await this.prisma.station.findUnique({ where: { code: input.sourceCode } });
    const destination = await this.prisma.station.findUnique({ where: { code: input.destinationCode } });
    if (!source || !destination) throw new NotFoundException('Source or destination station not found.');
    return this.prisma.train.create({
      data: {
        number: input.number, name: input.name, runsOn: input.runsOn,
        route: {
          create: {
            sourceId: source.id, destinationId: destination.id, distanceKm: input.distanceKm,
            stops: { create: [
              { stationId: source.id, sequence: 1, departure: input.departure ?? '06:00' },
              { stationId: destination.id, sequence: 2, arrival: input.arrival ?? '12:00' },
            ] },
          },
        },
        classes: {
          create: (input.classes ?? [{ code: 'SL', name: 'Sleeper', farePaise: 50000, capacity: 72 }]).map((c: any) => ({
            code: c.code, name: c.name, farePaise: c.farePaise, capacity: c.capacity,
          })),
        },
      },
      include: { route: { include: { source: true, destination: true } }, classes: true },
    });
  }

  async deactivateTrain(userRole: string, id: string) {
    if (userRole !== 'ADMIN') throw new BadRequestException('Admin role required.');
    return this.prisma.train.update({ where: { id }, data: { active: false } });
  }

  async listTrains() {
    return this.prisma.train.findMany({
      where: { active: true },
      include: { route: { include: { source: true, destination: true, stops: { include: { station: true }, orderBy: { sequence: 'asc' } } } }, classes: true },
      orderBy: { number: 'asc' },
    });
  }
}
