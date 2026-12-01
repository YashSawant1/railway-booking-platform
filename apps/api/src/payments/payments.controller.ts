import { Body, Controller, Headers, Post, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { AccessTokenGuard } from '../common/auth.guard';
import { PaymentsService } from './payments.service';

@Controller('payments')
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  @Post('intent')
  @UseGuards(AccessTokenGuard)
  createIntent(@Req() req: Request, @Body() body: { pnr: string }) {
    return this.payments.createIntent((req as any).user.sub, body.pnr);
  }

  @Post('webhook')
  webhook(@Req() req: Request, @Headers('stripe-signature') signature: string) {
    return this.payments.webhook((req as any).rawBody ?? Buffer.from(''), signature);
  }
}
