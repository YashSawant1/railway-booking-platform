import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaClient, PaymentStatus, BookingStatus } from '@prisma/client';
import Stripe from 'stripe';

@Injectable()
export class PaymentsService {
  private stripe: Stripe | null = null;
  constructor(private prisma: PrismaClient, private config: ConfigService) {
    const key = this.config.get<string>('STRIPE_SECRET_KEY');
    if (key?.startsWith('sk_test_')) this.stripe = new Stripe(key);
  }

  async createIntent(userId: string, pnr: string) {
    if (!this.stripe) throw new BadRequestException('Configure a Stripe TEST secret key first.');
    const booking = await this.prisma.booking.findFirst({ where: { userId, pnr } });
    if (!booking) throw new NotFoundException('Booking not found.');
    if (booking.status !== BookingStatus.PENDING_PAYMENT || booking.reservationEnds < new Date()) {
      throw new BadRequestException('Booking reservation is no longer active.');
    }
    const intent = await this.stripe.paymentIntents.create({
      amount: booking.totalPaise,
      currency: 'inr',
      automatic_payment_methods: { enabled: true },
      metadata: { bookingId: booking.id, pnr: booking.pnr, userId },
    });
    await this.prisma.payment.upsert({
      where: { bookingId: booking.id },
      create: { bookingId: booking.id, stripePaymentIntentId: intent.id, amountPaise: booking.totalPaise },
      update: { stripePaymentIntentId: intent.id, amountPaise: booking.totalPaise, status: PaymentStatus.CREATED },
    });
    await this.prisma.booking.update({ where: { id: booking.id }, data: { stripePaymentId: intent.id } });
    return { clientSecret: intent.client_secret, paymentIntentId: intent.id };
  }

  async webhook(rawBody: Buffer, signature: string) {
    if (!this.stripe) throw new BadRequestException('Stripe is not configured.');
    const secret = this.config.get<string>('STRIPE_WEBHOOK_SECRET');
    if (!secret) throw new BadRequestException('Stripe webhook secret is not configured.');
    const event = this.stripe.webhooks.constructEvent(rawBody, signature, secret);
    if (event.type === 'payment_intent.succeeded') {
      const intent = event.data.object as Stripe.PaymentIntent;
      const bookingId = intent.metadata.bookingId;
      if (bookingId) {
        await this.prisma.$transaction(async tx => {
          const booking = await tx.booking.findUnique({ where: { id: bookingId } });
          if (!booking || booking.status !== BookingStatus.PENDING_PAYMENT) return;
          await tx.booking.update({ where: { id: booking.id }, data: { status: BookingStatus.CONFIRMED } });
          await tx.seatInventory.update({
            where: { id: booking.inventoryId },
            data: { reservedSeats: { decrement: booking.passengerCount }, bookedSeats: { increment: booking.passengerCount } },
          });
          await tx.payment.update({
            where: { bookingId: booking.id },
            data: { status: PaymentStatus.SUCCEEDED },
          });
        });
      }
    } else if (event.type === 'payment_intent.payment_failed') {
      const intent = event.data.object as Stripe.PaymentIntent;
      const bookingId = intent.metadata.bookingId;
      if (bookingId) {
        await this.prisma.$transaction(async tx => {
          const booking = await tx.booking.findUnique({ where: { id: bookingId } });
          if (!booking || booking.status !== BookingStatus.PENDING_PAYMENT) return;
          await tx.booking.update({ where: { id: booking.id }, data: { status: BookingStatus.PAYMENT_FAILED } });
          await tx.seatInventory.update({
            where: { id: booking.inventoryId },
            data: { reservedSeats: { decrement: booking.passengerCount } },
          });
          await tx.payment.update({ where: { bookingId: booking.id }, data: { status: PaymentStatus.FAILED } });
        });
      }
    }
    return { received: true };
  }
}
