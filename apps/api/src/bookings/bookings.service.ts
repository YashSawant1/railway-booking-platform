import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaClient, BookingStatus } from '@prisma/client';
import { randomInt } from 'crypto';
import Stripe from 'stripe';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class BookingsService {
  constructor(private prisma: PrismaClient, private config: ConfigService) {
    // Reservation expiration cleanup: release inventory for pending bookings after the hold window.
    const timer = setInterval(() => this.expireReservations().catch(err => console.error('Reservation expiry cleanup:', err)), 30_000);
    timer.unref?.();
  }

  async expireReservations() {
    const now = new Date();
    const stale = await this.prisma.booking.findMany({ where: { status: BookingStatus.PENDING_PAYMENT, reservationEnds: { lt: now } }, take: 100 });
    for (const booking of stale) {
      await this.prisma.$transaction(async tx => {
        const locked = await tx.booking.updateMany({ where: { id: booking.id, status: BookingStatus.PENDING_PAYMENT }, data: { status: BookingStatus.EXPIRED } });
        if (locked.count) await tx.seatInventory.update({ where: { id: booking.inventoryId }, data: { reservedSeats: { decrement: booking.passengerCount } } });
      });
    }
    return { expiredCount: stale.length };
  }

  async create(userId: string, input: { trainClassId: string; journeyDate: string; passengers: { fullName: string; age: number; gender: string }[] }) {
    if (!input.passengers?.length || input.passengers.length > 6) throw new BadRequestException('Book between 1 and 6 passengers.');
    if (input.passengers.some(p => !p.fullName?.trim() || !Number.isInteger(p.age) || p.age < 1 || p.age > 120 || !['Male','Female','Other'].includes(p.gender))) throw new BadRequestException('Each passenger needs a name, age from 1–120, and valid gender.');
    const date = new Date(`${input.journeyDate}T00:00:00.000Z`);
    if (Number.isNaN(date.getTime()) || date < new Date(new Date().toISOString().slice(0, 10))) {
      throw new BadRequestException('Journey date must be today or later.');
    }

    return this.prisma.$transaction(async tx => {
      const cls = await tx.trainClass.findUnique({ where: { id: input.trainClassId }, include: { train: true } });
      if (!cls || !cls.train.active) throw new NotFoundException('Train class not found or train inactive.');
      if (!cls.train.runsOn.includes(['SUN','MON','TUE','WED','THU','FRI','SAT'][date.getUTCDay()])) throw new BadRequestException('This train does not run on the selected date.');
      let inventory = await tx.seatInventory.findUnique({
        where: { trainClassId_journeyDate: { trainClassId: cls.id, journeyDate: date } },
      });
      if (!inventory) {
        inventory = await tx.seatInventory.create({
          data: { trainClassId: cls.id, journeyDate: date, totalSeats: cls.capacity },
        });
      }
      const updated = await tx.seatInventory.updateMany({
        where: {
          id: inventory.id,
          totalSeats: { gte: inventory.bookedSeats + inventory.reservedSeats + input.passengers.length },
        },
        data: { reservedSeats: { increment: input.passengers.length } },
      });
      if (updated.count !== 1) throw new BadRequestException('Not enough seats available.');

      const pnr = `${randomInt(1000000000, 9999999999)}`;
      const booking = await tx.booking.create({
        data: {
          pnr, userId, inventoryId: inventory.id,
          passengerCount: input.passengers.length,
          totalPaise: cls.farePaise * input.passengers.length,
          reservationEnds: new Date(Date.now() + 15 * 60_000),
          passengers: { create: input.passengers },
        },
        include: { passengers: true },
      });
      return booking;
    }, { isolationLevel: 'Serializable' });
  }

  async mine(userId: string) {
    return this.prisma.booking.findMany({
      where: { userId },
      include: { passengers: true, payment: true, inventory: { include: { trainClass: { include: { train: { include: { route: { include: { source: true, destination: true } } } } } } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async cancel(userId: string, pnr: string) {
    const booking = await this.prisma.booking.findFirst({ where: { userId, pnr }, include: { payment: true } });
    if (!booking) throw new NotFoundException('Booking not found.');
    if (![BookingStatus.CONFIRMED, BookingStatus.PENDING_PAYMENT].includes(booking.status)) {
      throw new BadRequestException('This booking cannot be cancelled.');
    }
    if (booking.status === BookingStatus.CONFIRMED && booking.payment?.status === 'SUCCEEDED') {
      const stripeKey = this.config.get<string>('STRIPE_SECRET_KEY');
      if (stripeKey?.startsWith('sk_test_') && booking.payment.stripePaymentIntentId) {
        const stripe = new Stripe(stripeKey);
        await stripe.refunds.create({ payment_intent: booking.payment.stripePaymentIntentId, reason: 'requested_by_customer' });
        await this.prisma.payment.update({ where: { bookingId: booking.id }, data: { status: 'REFUNDED' } });
      }
    }
    await this.prisma.$transaction(async tx => {
      const updated = await tx.booking.updateMany({ where: { id: booking.id, status: booking.status }, data: { status: BookingStatus.CANCELLED } });
      if (updated.count) await tx.seatInventory.update({
        where: { id: booking.inventoryId },
        data: booking.status === BookingStatus.CONFIRMED
          ? { bookedSeats: { decrement: booking.passengerCount } }
          : { reservedSeats: { decrement: booking.passengerCount } },
      });
    });
    return { message: 'Booking cancelled. Refund was requested automatically when an eligible paid Stripe test payment was found.' };
  }
}