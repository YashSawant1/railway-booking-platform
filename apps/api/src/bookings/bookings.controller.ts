import { Body, Controller, Get, Post, Param, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { AccessTokenGuard } from '../common/auth.guard';
import { BookingsService } from './bookings.service';

@Controller('bookings')
@UseGuards(AccessTokenGuard)
export class BookingsController {
  constructor(private readonly bookings: BookingsService) {}
  @Post()
  create(@Req() req: Request, @Body() body: any) {
    return this.bookings.create((req as any).user.sub, body);
  }
  @Get('mine')
  mine(@Req() req: Request) { return this.bookings.mine((req as any).user.sub); }
  @Post(':pnr/cancel')
  cancel(@Req() req: Request, @Param('pnr') pnr: string) {
    return this.bookings.cancel((req as any).user.sub, pnr);
  }
}
